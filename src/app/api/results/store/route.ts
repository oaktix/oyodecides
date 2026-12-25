import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Result } from '@/types';
import { getLastBroadcastTimestamp } from '@/lib/results/server-store';
import { normalizeElectionId } from '@/lib/results/active-election';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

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

function cacheHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'Cache-Control': 'public, max-age=15, stale-while-revalidate=300',
    Pragma: 'no-cache',
    Expires: '0',
    ...extra,
  };
}

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const sinceParam = url.searchParams.get('since');
    const sinceTime = sinceParam ? parseInt(sinceParam, 10) : NaN;

    const results = await readStoredResults();

    // Conditional fetch: return only changes since timestamp
    if (!isNaN(sinceTime)) {
      const lastBroadcast = getLastBroadcastTimestamp();
      if (sinceTime >= lastBroadcast) {
        return NextResponse.json(
          { updated: false, timestamp: lastBroadcast, changes: [] },
          { headers: cacheHeaders() },
        );
      }

      const changes = results.filter((r) => {
        const updatedAt = r.updated_at ? new Date(r.updated_at).getTime() : 0;
        const createdAt = r.created_at ? new Date(r.created_at).getTime() : 0;
        return Math.max(updatedAt, createdAt) > sinceTime;
      });

      return NextResponse.json(
        { updated: true, timestamp: lastBroadcast, changes },
        { headers: cacheHeaders() },
      );
    }

    return NextResponse.json(
      { results },
      {
        headers: cacheHeaders(),
      },
    );
  } catch (err) {
    console.error('[api/results/store] GET error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (body?.action === 'update' && body?.id) {
      const existing = await readStoredResults();
      const updated = existing.map((r) =>
        r.id === body.id
          ? { ...r, ...(body.updates || {}), updated_at: new Date().toISOString() }
          : r,
      );
      await writeStoredResults(updated);
      const target = updated.find((r) => r.id === body.id) || null;
      return NextResponse.json({ result: target, total: updated.length }, {
        headers: cacheHeaders(),
      });
    }

    if (body?.action === 'submit' && body?.result) {
      const newResult = body.result as Result;
      const existing = await readStoredResults();
      const targetElection = normalizeElectionId(newResult.election_id);
      const filtered = existing.filter(
        (r) => r.polling_unit_id !== newResult.polling_unit_id || normalizeElectionId(r.election_id) !== targetElection,
      );
      filtered.unshift(newResult);
      await writeStoredResults(filtered);
      return NextResponse.json({ result: newResult, total: filtered.length }, {
        headers: cacheHeaders(),
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('[api/results/store] POST error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
