import type { SentinelSnapshot } from "@/data";
import { buildSnapshot } from "@/data";

export interface SentinelApi {
  getSnapshot(): Promise<SentinelSnapshot>;
}

/** Simulated backend latency so loading states are honest and realistic. */
const LATENCY_MS = 420;

export class MockSentinelApi implements SentinelApi {
  private snapshot: SentinelSnapshot | null = null;

  async getSnapshot(): Promise<SentinelSnapshot> {
    await new Promise((r) => setTimeout(r, LATENCY_MS + Math.random() * 260));
    if (!this.snapshot) this.snapshot = buildSnapshot();
    return this.snapshot;
  }
}

/** Swap this instance for a real HTTP-backed implementation later. */
export const sentinelApi: SentinelApi = new MockSentinelApi();
