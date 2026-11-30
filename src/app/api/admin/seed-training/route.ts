/**
 * POST /api/admin/seed-training?key=<EXTERNAL_RESULTS_API_KEY>
 *
 * Seeds the training demo results into Supabase `system_settings → live_submitted_results`.
 * Training results are keyed with the prefix "training-res-*" and are NEVER wiped by
 * the standby-mode sanitizer.
 *
 * DELETE /api/admin/seed-training?key=<EXTERNAL_RESULTS_API_KEY>
 * Removes all training-prefixed results from the store.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { TRAINING_RESULTS } from '@/data/training-results';
import type { Result } from '@/types';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const API_KEY = process.env.EXTERNAL_RESULTS_API_KEY;

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

async function getLiveResults(): Promise<Result[]> {
  const { data } = await supabaseAdmin
    .from('system_settings')
    .select('value')
    .eq('key', 'live_submitted_results')
    .maybeSingle();

  if (data && Array.isArray(data.value)) return data.value as Result[];
  return [];
}

async function saveResults(results: Result[]): Promise<void> {
  await supabaseAdmin.from('system_settings').upsert(
    { key: 'live_submitted_results', value: results },
    { onConflict: 'key' },
  );
}

export async function POST(request: NextRequest) {
  const key = request.nextUrl.searchParams.get('key');
  if (!API_KEY || key !== API_KEY) return unauthorized();

  try {
    const existing = await getLiveResults();

    // Remove any stale training entries, then append fresh ones
    const nonTraining = existing.filter(
      (r) => !r.id.startsWith('training-res-'),
    );
    const merged = [...nonTraining, ...TRAINING_RESULTS];
    await saveResults(merged);

    return NextResponse.json({
      ok: true,
      seeded: TRAINING_RESULTS.length,
      totalResults: merged.length,
      message: `Seeded ${TRAINING_RESULTS.length} training results. Total in store: ${merged.length}.`,
    });
  } catch (err) {
    console.error('[seed-training] POST error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const key = request.nextUrl.searchParams.get('key');
  if (!API_KEY || key !== API_KEY) return unauthorized();

  try {
    const existing = await getLiveResults();
    const cleaned = existing.filter(
      (r) => !r.id.startsWith('training-res-'),
    );
    await saveResults(cleaned);

    return NextResponse.json({
      ok: true,
      removed: existing.length - cleaned.length,
      totalResults: cleaned.length,
    });
  } catch (err) {
    console.error('[seed-training] DELETE error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
