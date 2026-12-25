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
import { TRAINING_RESULTS } from '@/data/training-results';
import { readLegacyResults as getLiveResults, writeLegacyResults as saveResults } from '@/lib/server/results-repo';

const API_KEY = process.env.EXTERNAL_RESULTS_API_KEY;

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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
