import { Queue } from "bullmq";
import IORedis from "ioredis";

export const QUEUE_NAMES = {
  SWEEP: "spg-sweep-queue",
  REFUND: "spg-refund-queue",
  WEBHOOK: "spg-webhook-queue",
} as const;

export function createRedisConnection() {
  return new IORedis({
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT || 6379),
    maxRetriesPerRequest: null,
  });
}

export function createQueues() {
  const connection = createRedisConnection();
  return {
    connection,
    sweepQueue: new Queue(QUEUE_NAMES.SWEEP, { connection }),
    refundQueue: new Queue(QUEUE_NAMES.REFUND, { connection }),
    webhookQueue: new Queue(QUEUE_NAMES.WEBHOOK, { connection }),
  };
}

