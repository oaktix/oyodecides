import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Result } from '@/types';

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

  if (error) throw error;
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
  if (error) throw error;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, results, replace = false } = body;

    if (action !== 'load') {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    if (!Array.isArray(results) || results.length === 0) {
      return NextResponse.json({ error: 'results array required' }, { status: 400 });
    }

    const existing = await readStoredResults();
    const targetElection = 'elec-oyo-gov-2027';

    let merged: Result[];
    if (replace) {
      // Remove any existing review-res-* results, then add new ones
      const filtered = existing.filter((r) => !r.id.startsWith('review-res-'));
      merged = [...results, ...filtered];
    } else {
      // Replace results for the same polling units
      const puIds = new Set(results.map((r) => r.polling_unit_id));
      const filtered = existing.filter(
        (r) => !(puIds.has(r.polling_unit_id) && r.election_id === targetElection),
      );
      merged = [...results, ...filtered];
    }

    await writeStoredResults(merged);

    const overvotingCount = results.filter((r) => r.has_mathematical_discrepancy).length;
    const cleanCount = results.length - overvotingCount;

    return NextResponse.json({
      loaded: results.length,
      clean: cleanCount,
      overvoting: overvotingCount,
      total: merged.length,
    });
  } catch (err) {
    console.error('[api/review-seed/load] error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const existing = await readStoredResults();
    const filtered = existing.filter((r) => !r.id.startsWith('review-res-'));
    await writeStoredResults(filtered);
    return NextResponse.json({ removed: existing.length - filtered.length, total: filtered.length });
  } catch (err) {
    console.error('[api/review-seed/load] DELETE error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
