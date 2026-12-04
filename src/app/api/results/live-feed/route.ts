import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Result, ReportStatus } from '@/types';
import {
  getAllResults,
  getLastUpdateTimestamp,
  registerSseClient,
  updateServerResult,
  addIncomingResults,
} from '@/lib/results/server-store';

export const dynamic = 'force-dynamic';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const SETTINGS_KEY = 'live_submitted_results';

async function readStoredResults(): Promise<Result[]> {
  const { data, error } = await supabaseAdmin
    .from('system_settings')
    .select('value')
    .eq('key', SETTINGS_KEY)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return Array.isArray(data?.value) ? (data.value as Result[]) : [];
}

async function writeStoredResults(results: Result[]): Promise<void> {
  const { error } = await supabaseAdmin.from('system_settings').upsert(
    {
      key: SETTINGS_KEY,
      value: results,
      description: 'Live Form EC8A results submitted by Polling Unit Agents',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' },
  );

  if (error) {
    throw error;
  }
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const isStream = url.searchParams.get('stream') === 'true';
  const sinceParam = url.searchParams.get('since');

  // 1. Server-Sent Events (SSE) Real-Time Stream Mode
  if (isStream) {
    let cleanup: (() => void) | null = null;
    let heartbeatTimer: NodeJS.Timeout | null = null;

    const stream = new ReadableStream({
      start(controller) {
        cleanup = registerSseClient(controller);

        // Heartbeat comment ping every 15 seconds to keep connection alive
        heartbeatTimer = setInterval(() => {
          try {
            controller.enqueue(new TextEncoder().encode(': heartbeat\n\n'));
          } catch {
            if (heartbeatTimer) clearInterval(heartbeatTimer);
          }
        }, 15000);
      },
      cancel() {
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        if (cleanup) cleanup();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  }

  // 2. Polling Fallback Mode
  const lastUpdated = getLastUpdateTimestamp();
  if (sinceParam) {
    const sinceTime = parseInt(sinceParam, 10);
    if (!isNaN(sinceTime) && sinceTime >= lastUpdated) {
      return NextResponse.json({
        updated: false,
        timestamp: lastUpdated,
      }, {
        headers: {
          'Cache-Control': 'public, max-age=10, stale-while-revalidate=60',
        },
      });
    }
  }

  const results = getAllResults();
  return NextResponse.json({
    updated: true,
    timestamp: lastUpdated,
    count: results.length,
    results,
  }, {
    headers: {
      'Cache-Control': 'public, max-age=10, stale-while-revalidate=60',
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (body.action === 'UPDATE_RESULT' && body.id && body.updates) {
      const updated = updateServerResult(body.id, body.updates);
      return NextResponse.json({
        success: true,
        updated,
        timestamp: getLastUpdateTimestamp(),
      });
    }

    if (body.action === 'ADD_RESULT' && body.result) {
      addIncomingResults([body.result]);
      return NextResponse.json({
        success: true,
        timestamp: getLastUpdateTimestamp(),
      });
    }

    if (body.action === 'BROADCAST_ALL' && Array.isArray(body.results)) {
      addIncomingResults(body.results);
      return NextResponse.json({
        success: true,
        timestamp: getLastUpdateTimestamp(),
      });
    }

    if (body.action === 'CLARIFICATION_REQUESTED' && body.resultId) {
      let updated = updateServerResult(body.resultId, {
        status: 'CLARIFICATION_REQUIRED',
        has_mathematical_discrepancy: true,
        discrepancy_explanation: body.reason ?? null,
        reviewer_notes: body.notes ?? null,
        clarification_requested_at: body.timestamp,
        clarification_requested_by: body.requestedBy ?? null,
        updated_at: body.timestamp,
      });

      // Fallback: if result not in server-store memory, sync from persistent store
      if (!updated) {
        try {
          const stored = await readStoredResults();
          const idx = stored.findIndex((r) => r.id === body.resultId);
          if (idx !== -1) {
            const patched = {
              ...stored[idx],
              status: 'CLARIFICATION_REQUIRED' as ReportStatus,
              has_mathematical_discrepancy: true,
              discrepancy_explanation: body.reason ?? null,
              reviewer_notes: body.notes ?? null,
              clarification_requested_at: body.timestamp,
              clarification_requested_by: body.requestedBy ?? null,
              updated_at: body.timestamp,
            };
            const next = [...stored];
            next[idx] = patched;
            await writeStoredResults(next);
            addIncomingResults([patched]);
            updated = patched;
          }
        } catch {
          // Silent fallback failure
        }
      }

      return NextResponse.json({
        success: true,
        updated,
        timestamp: getLastUpdateTimestamp(),
      });
    }

    if (body.action === 'CLARIFICATION_ESCALATED' && body.resultId) {
      let updated = updateServerResult(body.resultId, {
        clarification_escalated_at: body.escalatedAt,
        clarification_escalated_to: body.escalatedTo ?? 'supervisor',
        updated_at: body.escalatedAt,
      });

      // Fallback: sync escalation to persistent store
      if (!updated) {
        try {
          const stored = await readStoredResults();
          const idx = stored.findIndex((r) => r.id === body.resultId);
          if (idx !== -1) {
            const patched = {
              ...stored[idx],
              clarification_escalated_at: body.escalatedAt,
              clarification_escalated_to: body.escalatedTo ?? 'supervisor',
              updated_at: body.escalatedAt,
            };
            const next = [...stored];
            next[idx] = patched;
            await writeStoredResults(next);
            addIncomingResults([patched]);
            updated = patched;
          }
        } catch {
          // Silent fallback failure
        }
      }

      return NextResponse.json({
        success: true,
        updated,
        timestamp: getLastUpdateTimestamp(),
      });
    }

    return NextResponse.json({ error: 'Invalid action or payload' }, { status: 400 });
  } catch (err) {
    const details = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: 'Failed to process update', details }, { status: 500 });
  }
}

