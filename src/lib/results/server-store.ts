import { Result } from '@/types';

interface ServerStoreState {
  results: Result[];
  lastUpdateTimestamp: number;
  sseControllers: Set<ReadableStreamDefaultController>;
  lastBroadcastTimestamp: number;
}

const globalStore = globalThis as unknown as {
  __OYO_SERVER_STORE__?: ServerStoreState;
};

if (!globalStore.__OYO_SERVER_STORE__) {
  globalStore.__OYO_SERVER_STORE__ = {
    results: [],
    lastUpdateTimestamp: Date.now(),
    sseControllers: new Set(),
    lastBroadcastTimestamp: Date.now(),
  };
} else {
  globalStore.__OYO_SERVER_STORE__.results = [];
}

const store = globalStore.__OYO_SERVER_STORE__!;

export function getAllResults(): Result[] {
  return store.results;
}

export function getLastUpdateTimestamp(): number {
  return store.lastUpdateTimestamp;
}

export function getLastBroadcastTimestamp(): number {
  return store.lastBroadcastTimestamp;
}

export function getChangedResultsSince(since: number): Result[] {
  return store.results.filter((r) => {
    const updatedAt = r.updated_at ? new Date(r.updated_at).getTime() : 0;
    const createdAt = r.created_at ? new Date(r.created_at).getTime() : 0;
    return Math.max(updatedAt, createdAt) > since;
  });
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
  const existingIds = new Set(store.results.map((r) => r.id));
  const toAdd: Result[] = [];

  newResults.forEach((nr) => {
    if (existingIds.has(nr.id)) {
      const idx = store.results.findIndex((r) => r.id === nr.id);
      if (idx !== -1) {
        store.results[idx] = { ...store.results[idx], ...nr, updated_at: new Date().toISOString() };
      }
    } else {
      toAdd.push(nr);
    }
  });

  if (toAdd.length > 0) {
    store.results = [...toAdd, ...store.results];
  }

  broadcastServerEvent('RESULTS_UPDATED', newResults, true);
}

export function updateServerResult(id: string, updates: Partial<Result>): Result | null {
  const index = store.results.findIndex((r) => r.id === id);
  if (index === -1) {
    return null;
  }

  const updated: Result = {
    ...store.results[index],
    ...updates,
    updated_at: new Date().toISOString(),
  };

  store.results[index] = updated;
  broadcastServerEvent('RESULTS_UPDATED', [updated], true);
  return updated;
}

export function registerSseClient(controller: ReadableStreamDefaultController): () => void {
  store.sseControllers.add(controller);

  try {
    const initMessage = `data: ${JSON.stringify({
      type: 'INIT',
      payload: store.results,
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
