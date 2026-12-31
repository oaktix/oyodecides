import { AUTHORITATIVE_PARTIES, normalizePartyAcronym } from '@/data/authoritative-candidates';

export interface PartyVotes {
  party: string;
  votes: number;
}

export interface ParsedSubmission {
  puCode: string | null;
  bvas: number;
  declaredValid: number | null;
  declaredTotal: number | null;
  votes: PartyVotes[];
  rejectedVotes: number;
  /** Lines whose number could not be read, or parties listed twice. Nothing is guessed. */
  problems: string[];
}

/** Reads a whole number such as `1200`, `1,200` or `1 200`. Anything else is null. */
export function readCount(value: unknown): number | null {
  const text = String(value ?? '').trim();
  if (!/^(\d+|\d{1,3}([, ]\d{3})+)$/.test(text)) return null;
  const n = Number(text.replace(/[, ]/g, ''));
  return Number.isSafeInteger(n) ? n : null;
}

const isParty = (code: string) => AUTHORITATIVE_PARTIES.some((p) => p.abbreviation === code);

export function parseSubmissionText(text: string): ParsedSubmission {
  const parsed: ParsedSubmission = {
    puCode: null, bvas: 0, declaredValid: null, declaredTotal: null, votes: [], rejectedVotes: 0, problems: [],
  };

  let hasRejected = false;
  for (const line of text.split('\n')) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    // WhatsApp formatting such as *APC* is not part of the name
    const key = line.slice(0, colon).replace(/[*_~`]/g, '').trim().toUpperCase();
    const value = line.slice(colon + 1).replace(/[*_~`]/g, '').trim();

    if (key === 'PU') {
      parsed.puCode = value || null;
      continue;
    }
    if (!key || key === 'RESULTS' || key === 'RESULT') continue;

    const code = normalizePartyAcronym(key);
    const isField = ['BVAS', 'REJECTED', 'INVALID', 'VALID', 'TOTAL'].includes(key);
    // A line that is neither a field, a party nor a figure is ordinary text
    if (!isField && !isParty(code) && !/\d/.test(value)) continue;

    if (key === 'REJECTED' || key === 'INVALID') hasRejected = true;
    const n = readCount(value);
    if (n === null) {
      parsed.problems.push(`${key}: "${value}" is not a whole number.`);
    } else if (key === 'BVAS') {
      parsed.bvas = n;
    } else if (key === 'REJECTED' || key === 'INVALID') {
      parsed.rejectedVotes = n;
    } else if (key === 'VALID') {
      parsed.declaredValid = n;
    } else if (key === 'TOTAL') {
      parsed.declaredTotal = n;
    } else if (parsed.votes.some((v) => v.party === code)) {
      parsed.problems.push(`${code} is listed more than once.`);
    } else {
      parsed.votes.push({ party: code, votes: n });
    }
  }
  if (!hasRejected) parsed.problems.push('REJECTED is missing. Write 0 if there were none.');
  return parsed;
}

/** Applies the same number and party rules to figures the AI read from an ordinary message. */
export function cleanVotes(votes: Array<{ party?: unknown; votes?: unknown }>): Pick<ParsedSubmission, 'votes' | 'problems'> {
  const lines = [...votes.map((v) => `${String(v.party ?? '')}: ${String(v.votes ?? '')}`), 'REJECTED: 0'].join('\n');
  const { votes: clean, problems } = parseSubmissionText(lines);
  return { votes: clean, problems };
}

/** Compares the parties sent with those contesting the election. */
export function compareParties(votes: PartyVotes[], contesting: string[]): { unknown: string[]; missing: string[] } {
  const sent = new Set(votes.map((v) => v.party));
  return {
    unknown: [...sent].filter((p) => !contesting.includes(p)),
    missing: contesting.filter((p) => !sent.has(p)),
  };
}
