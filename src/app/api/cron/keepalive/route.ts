import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * GET /api/cron/keepalive
 *
 * Lightweight heartbeat endpoint designed to be pinged every 1–5 minutes
 * (e.g. via cron-job.org, UptimeRobot, or Vercel Cron) to keep both
 * OYO DECIDES and the Numa WhatsApp gateway/worker warm and responsive.
 *
 * Optional env var:
 *   NUMA_WORKER_HEALTH_URL — direct URL of Numa's background worker /health endpoint
 *                            (e.g. if hosted on Render/Railway/Fly.io)
 */
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = req.headers.get('authorization');
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const numaBaseUrl = (process.env.NUMA_BASE_URL || 'https://numaconnect.vercel.app').replace(/\/+$/, '');
  const numaKey = process.env.NUMA_API_KEY?.trim();
  const senderId = process.env.NUMA_SENDER_ID?.trim();
  const workerUrl = process.env.NUMA_WORKER_HEALTH_URL?.trim();

  const checks: Record<string, { ok: boolean; status?: number; ms: number; error?: string }> = {};

  async function ping(name: string, url: string, headers: Record<string, string> = {}) {
    const t0 = Date.now();
    try {
      const res = await fetch(url, { headers, cache: 'no-store' });
      checks[name] = { ok: res.ok, status: res.status, ms: Date.now() - t0 };
    } catch (err) {
      checks[name] = {
        ok: false,
        ms: Date.now() - t0,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  const tasks: Promise<void>[] = [
    ping('numa_api_health', `${numaBaseUrl}/api/v1/health`),
  ];

  if (numaKey && senderId) {
    tasks.push(
      ping('numa_sender_status', `${numaBaseUrl}/api/v1/senders/${senderId}`, {
        Authorization: `Bearer ${numaKey}`,
      }),
    );
  }

  if (workerUrl) {
    tasks.push(ping('numa_worker_health', workerUrl));
  }

  await Promise.all(tasks);

  return NextResponse.json(
    {
      ok: true,
      timestamp: new Date().toISOString(),
      checks,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    },
  );
}
