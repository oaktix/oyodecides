import type { Result } from '@/types';

/** A reviewer has approved this result. Only approved results are public or count in public totals. */
export function isApprovedResult(r: Pick<Result, 'status' | 'verification_level'>): boolean {
  if (r.status === 'REJECTED' || r.status === 'CLARIFICATION_REQUIRED') return false;
  return r.status === 'PUBLISHED' || r.status === 'APPROVED' || r.verification_level === 'PUBLISHED';
}

/** The partner platform's inputters sent this result, so our agent cannot replace it. */
export const isPartnerResult = (r: Pick<Result, 'source'>): boolean => r.source === 'PARTNER';
