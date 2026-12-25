import { getLastUpdateTimestamp, registerSseClient } from '@/lib/results/server-store';

export const dynamic = 'force-dynamic';

/** Server-Sent Events stream of result changes. Changes are made through /api/results/store. */
export async function GET() {
  let cleanup: (() => void) | null = null;
  let heartbeat: NodeJS.Timeout | null = null;

  const stop = () => {
    if (heartbeat) clearInterval(heartbeat);
    cleanup?.();
  };

  const stream = new ReadableStream({
    start(controller) {
      cleanup = registerSseClient(controller);
      heartbeat = setInterval(() => {
        try {
          controller.enqueue(new TextEncoder().encode(': heartbeat\n\n'));
        } catch {
          stop();
        }
      }, 15000);
    },
    cancel: stop,
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      'X-Last-Update': String(getLastUpdateTimestamp()),
    },
  });
}
