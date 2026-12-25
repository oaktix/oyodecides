import { NextRequest, NextResponse } from 'next/server';
import { OYO_POLLING_UNITS } from '@/data/oyo-data';
import { formatPhone, phoneKey } from '@/lib/phone';
import { LGA_ELECTION_IDS, getSubmissionWindow, type ElectionModes } from '@/lib/results/active-election';
import { agentAccount, findAccountByPhone, isSuspended } from '@/lib/server/accounts';
import { electionNow, getElectionModes } from '@/lib/server/election-modes';
import { NO_STORE, hasTraining, startSession } from '@/lib/server/session';
import { deleteSettings, getSetting, setSetting } from '@/lib/server/settings-store';
import { logActivity } from '@/lib/server/staff-activity';

const MAX_ATTEMPTS = 5;

interface OtpRecord {
  code: string;
  expiresAt: number;
  attempts: number;
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: NO_STORE });

/** While the LGA elections are being practised, trainees get a unit in one of those LGAs. */
function randomPollingUnit(modes: ElectionModes) {
  const lgaPractice = modes.lga === 'training' && electionNow() < getSubmissionWindow('lga').closesAt;
  const pool = lgaPractice ? OYO_POLLING_UNITS.filter((p) => LGA_ELECTION_IDS[p.lga_id]) : OYO_POLLING_UNITS;
  const lgaIds = [...new Set(pool.map((p) => p.lga_id))];
  const lgaId = lgaIds[Math.floor(Math.random() * lgaIds.length)];
  const units = pool.filter((p) => p.lga_id === lgaId);
  return units[Math.floor(Math.random() * units.length)];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const key = phoneKey(body?.phone);
    const code = String(body?.code || '').trim();
    if (!key || !code) return fail('Please enter both your phone number and the 6-digit OTP.', 400);

    const otpKey = `otp:${key}`;
    const record = await getSetting<OtpRecord>(otpKey);
    if (!record || record.expiresAt < Date.now() || record.attempts >= MAX_ATTEMPTS) {
      return fail('OTP expired or not found. Please request a new WhatsApp OTP.', 401);
    }
    if (record.code !== code) {
      await setSetting(otpKey, { ...record, attempts: record.attempts + 1 });
      return fail('Incorrect OTP code. Please check your WhatsApp message and try again.', 401);
    }
    await deleteSettings([otpKey]);

    const phone = formatPhone(key);
    const [found, modes] = await Promise.all([findAccountByPhone(phone), getElectionModes()]);
    if (found && isSuspended(found)) return fail('This account is suspended. Contact the Super Admin.', 403);

    if (found) {
      if (found.role !== 'FIELD_AGENT') await logActivity(found, 'Signed in');
      return startSession(NextResponse.json({ user: found }, { headers: NO_STORE }), {
        uid: found.id,
        phone,
        role: found.role,
      });
    }
    if (!hasTraining(modes)) {
      return fail('This phone number is not registered. Please contact your LGA Supervisor.', 403);
    }

    const pu = randomPollingUnit(modes);
    const account = agentAccount(`trainee-${key}`, 'Training Agent', phone, pu);
    return startSession(NextResponse.json({ user: account }, { headers: NO_STORE }), {
      uid: account.id,
      phone,
      role: 'FIELD_AGENT',
      traineePuId: pu.id,
    });
  } catch (err) {
    console.error('[api/auth/otp/verify] error:', err);
    return fail('OTP verification failed.', 500);
  }
}
