'use client';

import { useElectionData } from '@/contexts/ElectionDataContext';
import { getElectionMode } from '@/lib/results/active-election';

/** Shown wherever an election's figures appear while it is still in training mode. */
export function TrainingBanner({ electionId }: { electionId: string }) {
  const { modes } = useElectionData();
  if (!modes || getElectionMode(electionId, modes) !== 'training') return null;
  return (
    <div
      role="status"
      style={{
        padding: '10px 20px',
        backgroundColor: '#FFFBEB',
        borderTop: '1px solid #FDE68A',
        borderBottom: '1px solid #FDE68A',
        color: '#92400E',
        fontSize: '13px',
        fontWeight: 600,
        textAlign: 'center',
      }}
    >
      Training mode: any figures shown for this election are practice data, not real results.
    </div>
  );
}
