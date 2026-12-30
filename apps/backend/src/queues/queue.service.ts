import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { ethers } from "ethers";
import { createQueues } from "./queue.constants";

let sharedRpcProvider: ethers.JsonRpcProvider | null = null;
let sharedRpcUrl = "";

export function getSharedRpcProvider(): ethers.JsonRpcProvider | null {
  const rpcUrl = process.env.SEPOLIA_RPC_URL || "";
  if (!rpcUrl) return null;
  if (!sharedRpcProvider || sharedRpcUrl !== rpcUrl) {
    sharedRpcProvider = new ethers.JsonRpcProvider(rpcUrl);
    sharedRpcUrl = rpcUrl;
  }
  return sharedRpcProvider;
}

@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly connection: IORedis;
  public readonly sweepQueue: Queue;
  public readonly refundQueue: Queue;
  public readonly webhookQueue: Queue;

  constructor() {
    const q = createQueues();
    this.connection = q.connection;
    this.sweepQueue = q.sweepQueue;
    this.refundQueue = q.refundQueue;
    this.webhookQueue = q.webhookQueue;
  }

  async enqueueSweep(sweepTaskId: string, forceSweep = false) {
    return this.sweepQueue.add(
      forceSweep ? "force-sweep" : "execute-sweep",
      { sweepTaskId, forceSweep },
      {
        jobId: forceSweep ? `sweep-force-${sweepTaskId}-${Date.now()}` : `sweep-${sweepTaskId}`,
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  }

  async enqueueRefund(refundId: string) {
    return this.refundQueue.add(
      "execute-refund",
      { refundId },
      {
        jobId: `refund-${refundId}`,
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  }

  async enqueueWebhook(deliveryId: string, delayMs?: number) {
    return this.webhookQueue.add(
      "deliver-webhook",
      { deliveryId },
      {
        jobId: delayMs ? `wh-${deliveryId}-${Date.now()}` : `wh-${deliveryId}`,
        ...(delayMs ? { delay: delayMs } : {}),
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  }

  async onModuleDestroy() {
    await Promise.allSettled([
      this.sweepQueue.close(),
      this.refundQueue.close(),
      this.webhookQueue.close(),
      this.connection.quit(),
    ]);
  }
}

