import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Worker } from "bullmq";
import { signHmacSha256, WEBHOOK_RETRY_DELAYS_MS, WebhookStatus } from "@spg/shared";
import { AppModule } from "./app.module";
import { PrismaService } from "./prisma/prisma.service";
import { QUEUE_NAMES, createRedisConnection } from "./queues/queue.constants";
import { QueueService } from "./queues/queue.service";

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const prisma = app.get(PrismaService);
  const queueService = app.get(QueueService);
  const connection = createRedisConnection();

  async function deliverWebhook(deliveryId: string) {
    const delivery = await prisma.webhookDelivery.findUnique({
      where: { id: deliveryId },
      include: { merchant: { include: { config: true } } },
    });
    if (!delivery || !delivery.merchant.config) return;
    if (delivery.status === WebhookStatus.SUCCEEDED) return;

    await prisma.webhookDelivery.update({
      where: { id: delivery.id },
      data: { status: WebhookStatus.SENDING },
    });

    const payloadStr = JSON.stringify(delivery.payloadJson);
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = signHmacSha256(delivery.merchant.config.webhookSecret, payloadStr, timestamp);

    let httpStatus = 0;
    let succeeded = false;
    try {
      const resp = await fetch(delivery.merchant.config.webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-spg-timestamp": timestamp,
          "x-spg-signature": signature,
          "x-spg-event-id": delivery.eventId,
        },
        body: payloadStr,
        signal: AbortSignal.timeout(10_000),
      });
      httpStatus = resp.status;
      succeeded = resp.ok;
    } catch (err: any) {
      console.warn(`[WebhookWorker] Delivery ${delivery.eventId} failed:`, err.message);
    }

    if (succeeded) {
      await prisma.webhookDelivery.update({
        where: { id: delivery.id },
        data: {
          lastHttpStatus: httpStatus,
          status: WebhookStatus.SUCCEEDED,
          nextRetryAt: null,
        },
      });
      console.log(`[WebhookWorker] Delivered ${delivery.eventId} -> HTTP ${httpStatus}`);
      return;
    }

    const nextAttempt = delivery.attemptCount + 1;
    if (nextAttempt <= WEBHOOK_RETRY_DELAYS_MS.length) {
      const delayMs = WEBHOOK_RETRY_DELAYS_MS[nextAttempt - 1];
      const nextRetryAt = new Date(Date.now() + delayMs);
      await prisma.webhookDelivery.update({
        where: { id: delivery.id },
        data: {
          attemptCount: nextAttempt,
          lastHttpStatus: httpStatus || null,
          nextRetryAt,
          status: WebhookStatus.RETRY_SCHEDULED,
        },
      });
      await queueService.enqueueWebhook(delivery.id, delayMs);
      console.log(`[WebhookWorker] Scheduled retry #${nextAttempt} for ${delivery.eventId} in ${delayMs / 1000}s`);
    } else {
      await prisma.webhookDelivery.update({
        where: { id: delivery.id },
        data: {
          lastHttpStatus: httpStatus || null,
          nextRetryAt: null,
          status: WebhookStatus.EXHAUSTED,
        },
      });
      console.warn(`[WebhookWorker] Delivery ${delivery.eventId} EXHAUSTED after 5 retries.`);
    }
  }

  new Worker(
    QUEUE_NAMES.WEBHOOK,
    async (job) => deliverWebhook(job.data.deliveryId),
    { connection }
  );

  // Sync outbox records in PostgreSQL not yet picked up by Redis (CR-02)
  setInterval(async () => {
    try {
      const pending = await prisma.webhookDelivery.findMany({
        where: { status: WebhookStatus.PENDING },
      });
      for (const wh of pending) {
        await queueService.enqueueWebhook(wh.id);
      }
    } catch (err: any) {
      console.error("[WebhookWorker] Outbox sync error:", err.message);
    }
  }, 30_000);

  console.log("[SPG WebhookWorker] Started with 5-step backoff (10s, 30s, 1m, 5m, 15m).");
}

bootstrap();
