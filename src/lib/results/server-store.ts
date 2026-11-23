import { Result } from '@/types';

interface ServerStoreState {
  results: Result[];
  lastUpdateTimestamp: number;
  sseControllers: Set<ReadableStreamDefaultController>;
}

// Attach to globalThis to persist across hot-reloads and API route invocations in Node
const globalStore = globalThis as unknown as {
  __OYO_SERVER_STORE__?: ServerStoreState;
};

if (!globalStore.__OYO_SERVER_STORE__) {
  globalStore.__OYO_SERVER_STORE__ = {
    results: [],
    lastUpdateTimestamp: Date.now(),
    sseControllers: new Set(),
  };
} else {
  // Clear any cached results from previous development hot-reloads
  globalStore.__OYO_SERVER_STORE__.results = [];
}

const store = globalStore.__OYO_SERVER_STORE__!;

export function getAllResults(): Result[] {
  return store.results;
}

export function getLastUpdateTimestamp(): number {
  return store.lastUpdateTimestamp;
}

/**
 * Broadcast an event to all connected Server-Sent Event (SSE) clients
 */
export function broadcastServerEvent(eventType: string, payload: any): void {
  store.lastUpdateTimestamp = Date.now();
  const message = `data: ${JSON.stringify({ type: eventType, payload, timestamp: store.lastUpdateTimestamp })}\n\n`;
  const encoded = new TextEncoder().encode(message);

  const deadControllers: ReadableStreamDefaultController[] = [];

  store.sseControllers.forEach((controller) => {
    try {
      controller.enqueue(encoded);
    } catch (err) {
      deadControllers.push(controller);
    }
  });

  // Clean up disconnected clients
  deadControllers.forEach((c) => store.sseControllers.delete(c));
}

/**
 * Add newly ingested incoming results and broadcast to all live clients
 */
export function addIncomingResults(newResults: Result[]): void {
  const existingIds = new Set(store.results.map((r) => r.id));
  const toAdd: Result[] = [];

  newResults.forEach((nr) => {
    if (existingIds.has(nr.id)) {
      // Update existing item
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

  broadcastServerEvent('RESULTS_UPDATED', store.results);
}

/**
 * Update an existing result (e.g. Reviewer publishes or attaches Form EC8A) and broadcast
 */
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
  broadcastServerEvent('RESULTS_UPDATED', store.results);
  return updated;
}

/**
 * Register an SSE controller for real-time streaming
 */
export function registerSseClient(controller: ReadableStreamDefaultController): () => void {
  store.sseControllers.add(controller);

  // Send initial state immediately
  try {
    const initMessage = `data: ${JSON.stringify({
      type: 'INIT',
      payload: store.results,
      timestamp: store.lastUpdateTimestamp,
    })}\n\n`;
    controller.enqueue(new TextEncoder().encode(initMessage));
  } catch (err) {
    store.sseControllers.delete(controller);
  }

  return () => {
    store.sseControllers.delete(controller);
  };
}

