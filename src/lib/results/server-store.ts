import { Result } from '@/types';
import { redactResult } from '@/lib/server/results-repo';

interface ServerStoreState {
  lastUpdateTimestamp: number;
  sseControllers: Set<ReadableStreamDefaultController>;
  lastBroadcastTimestamp: number;
}

const globalStore = globalThis as unknown as {
  __OYO_SERVER_STORE__?: ServerStoreState;
};

if (!globalStore.__OYO_SERVER_STORE__) {
  globalStore.__OYO_SERVER_STORE__ = {
    lastUpdateTimestamp: Date.now(),
    sseControllers: new Set(),
    lastBroadcastTimestamp: Date.now(),
  };
}

const store = globalStore.__OYO_SERVER_STORE__!;

export function getLastUpdateTimestamp(): number {
  return store.lastUpdateTimestamp;
}

export function broadcastServerEvent(eventType: string, payload: unknown, isDelta = false): void {
  store.lastUpdateTimestamp = Date.now();
  store.lastBroadcastTimestamp = store.lastUpdateTimestamp;

  const message = `data: ${JSON.stringify({ type: eventType, payload, timestamp: store.lastUpdateTimestamp, delta: isDelta })}\n\n`;
  const encoded = new TextEncoder().encode(message);

  const deadControllers: ReadableStreamDefaultController[] = [];

  store.sseControllers.forEach((controller) => {
    try {
      controller.enqueue(encoded);
    } catch {
      deadControllers.push(controller);
    }
  });

  deadControllers.forEach((c) => store.sseControllers.delete(c));
}

export function addIncomingResults(newResults: Result[]): void {
  broadcastServerEvent('RESULTS_UPDATED', newResults.map(redactResult), true);
}

/** Tells every open screen to drop a deleted result. */
export function removeIncomingResult(id: string): void {
  broadcastServerEvent('RESULT_DELETED', { id });
}

export function registerSseClient(controller: ReadableStreamDefaultController): () => void {
  store.sseControllers.add(controller);

  try {
    const initMessage = `data: ${JSON.stringify({
      type: 'INIT',
      payload: [], // clients load the full list from /api/results/store
      timestamp: store.lastUpdateTimestamp,
      delta: false,
    })}\n\n`;
    controller.enqueue(new TextEncoder().encode(initMessage));
  } catch {
    store.sseControllers.delete(controller);
  }

  return () => {
    store.sseControllers.delete(controller);
  };
}
