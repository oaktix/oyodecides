import { NextRequest, NextResponse } from 'next/server';
import { getElectionModes } from '@/lib/server/election-modes';
import { dropTrainingReviews } from '@/lib/server/partner-submissions';
import { deliverSoon } from '@/lib/server/partner-sync';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';
import { deleteSettings, listSettings } from '@/lib/server/settings-store';
import { trainingActivityKeys } from '@/lib/server/staff-activity';
import { recentPhotoLog } from '@/lib/server/whatsapp-photos';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** What happened to the latest photos sent on WhatsApp. */
export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);
    return NextResponse.json({ photos: await recentPhotoLog() }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/training-data] GET error:', err);
    return NextResponse.json({ error: 'Could not load the photo log.' }, { status: 500 });
  }
}

/** Deletes practice results, practice WhatsApp chats, SOS drills and the photo log. Live data stays. */
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);

    const [activity, results, chats, sos, reports, photos] = await Promise.all([
      trainingActivityKeys(),
      listSettings('result:T:'),
      listSettings<{ training?: boolean }>('wa-session:'),
      listSettings<{ drill?: boolean }>('sos:'),
      listSettings<{ drill?: boolean }>('report:'),
      listSettings('photo-log:'),
    ]);
    await deleteSettings([
      ...activity,
      ...results.map((r) => r.key),
      ...chats.filter((r) => r.value.training !== false).map((r) => r.key),
      ...[...sos, ...reports].filter((r) => r.value.drill).map((r) => r.key),
      ...photos.map((r) => r.key),
    ]);
    await dropTrainingReviews();
    deliverSoon(); // tells the partner to drop them too
    return NextResponse.json({ results: results.length }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/training-data] DELETE error:', err);
    return NextResponse.json({ error: 'Training data could not be cleared. Please try again.' }, { status: 500 });
  }
}
