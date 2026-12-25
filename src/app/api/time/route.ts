import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** The server clock, so phones can record how far off their own clock is. */
export function GET() {
  return NextResponse.json({ now: Date.now() }, { headers: { 'Cache-Control': 'no-store' } });
}
