import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getElectionModes } from '@/lib/server/election-modes';
import { denied, getSession, hasRole } from '@/lib/server/session';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
);

const SETTINGS_KEY = 'lga_wheel_allocations';

export const ALLOCATION_LGAS = [
  // Initial 14 (kept — existing allocations preserved)
  'Ibadan North',
  'Ibadan South-West',
  'Ibadan South-East',
  'Ibadan North-East',
  'Ibadan North-West',
  'Egbeda',
  'Akinyele',
  'Iseyin',
  'Oluyole',
  'Saki West',
  'Lagelu',
  'Ido',
  'Ogbomoso North',
  'Ogbomoso South',
  // Remaining 19 LGAs added to the wheel (existing allocations untouched)
  'Ibarapa Central',
  'Ibarapa East',
  'Ibarapa North',
  'Afijio',
  'Atiba',
  'Ogo Oluwa',
  'Ona Ara',
  'Oyo East',
  'Oyo West',
  'Surulere',
  'Atisbo',
  'Irepo',
  'Itesiwaju',
  'Iwajowa',
  'Kajola',
  'Olorunsogo',
  'Oorelope',
  'Oriire',
  'Saki East',
] as const;

export interface LgaAllocation {
  id: string;
  name: string;
  lga: string;
  allocatedAt: string;
}

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

async function readAllocations(): Promise<LgaAllocation[]> {
  const { data, error } = await supabaseAdmin
    .from('system_settings')
    .select('value')
    .eq('key', SETTINGS_KEY)
    .maybeSingle();

  if (error) throw error;
  return Array.isArray(data?.value) ? (data.value as LgaAllocation[]) : [];
}

async function writeAllocations(list: LgaAllocation[]): Promise<void> {
  const { error } = await supabaseAdmin.from('system_settings').upsert(
    {
      key: SETTINGS_KEY,
      value: list,
      description: '14-LGA Roulette Wheel Allocations',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' },
  );
  if (error) throw error;
}

function getRemaining(allocations: LgaAllocation[]): string[] {
  const taken = new Set(allocations.map((a) => a.lga));
  return ALLOCATION_LGAS.filter((lga) => !taken.has(lga));
}

export async function GET() {
  try {
    const allocations = await readAllocations();
    const remaining = getRemaining(allocations);
    return NextResponse.json({ remaining, allocations }, { headers: NO_CACHE_HEADERS });
  } catch (err) {
    console.error('[api/allocation] GET error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body?.name || '').trim();

    if (name.length < 2) {
      return NextResponse.json(
        { error: 'Please enter your full name before spinning.' },
        { status: 400 },
      );
    }

    const allocations = await readAllocations();

    const existingForPerson = allocations.find(
      (a) => a.name.toLowerCase() === name.toLowerCase(),
    );
    if (existingForPerson) {
      return NextResponse.json(
        {
          error: `${existingForPerson.name} has already been allocated ${existingForPerson.lga}.`,
          existingAllocation: existingForPerson,
        },
        { status: 409 },
      );
    }

    const remaining = getRemaining(allocations);
    if (remaining.length === 0) {
      return NextResponse.json(
        {
          error: `All ${ALLOCATION_LGAS.length} Local Governments have already been allocated.`,
        },
        { status: 409 },
      );
    }

    const pickedIndex = Math.floor(Math.random() * remaining.length);
    const pickedLga = remaining[pickedIndex];

    const newAllocation: LgaAllocation = {
      id: `alloc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      lga: pickedLga,
      allocatedAt: new Date().toISOString(),
    };

    const nextAllocations = [newAllocation, ...allocations];
    await writeAllocations(nextAllocations);

    return NextResponse.json(
      {
        allocation: newAllocation,
        remaining: getRemaining(nextAllocations),
        allocations: nextAllocations,
      },
      { headers: NO_CACHE_HEADERS },
    );
  } catch (err) {
    console.error('[api/allocation] POST error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession(request, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);
    await writeAllocations([]);
    return NextResponse.json(
      { ok: true, remaining: [...ALLOCATION_LGAS], allocations: [] },
      { headers: NO_CACHE_HEADERS },
    );
  } catch (err) {
    console.error('[api/allocation] DELETE error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
