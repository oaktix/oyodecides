'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { OYO_LGAS, OYO_POLLING_UNITS } from '@/data/oyo-data';
import { figuresOf, isOverVoted, totalVotes, type Figures } from '@/lib/partner/contract';
import { getElectionScope, getElectionTitle, normalizeElectionId } from '@/lib/results/active-election';
import { isApprovedResult } from '@/lib/results/status';
import type { Result } from '@/types';

interface Review {
  id: string;
  election_id: string;
  polling_unit_id: string;
  training: boolean;
  figures: Figures;
  ec8a_url: string | null;
  received_at: string;
}

const CELL: React.CSSProperties = { padding: '6px 10px', textAlign: 'right', borderTop: '1px solid #ECE6DC' };
const NAME: React.CSSProperties = { ...CELL, textAlign: 'left', fontWeight: 700 };

/** Changes the partner's inputters made to results we already hold, beside our own figures. */
export function InputterReviews({ results, onDecided }: { results: Result[]; onDecided: (message: string) => void }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(
    () =>
      fetch('/api/partner/reviews', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error())))
        .then((json) => {
          setReviews(json.reviews);
          setLoadError(false);
        })
        .catch(() => setLoadError(true)),
    [],
  );
  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);

  const decide = async (review: Review, action: 'accept' | 'decline', unit: string) => {
    const question =
      action === 'accept'
        ? `Accept the inputter's figures for ${unit}?\n\nThey replace the current figures and are approved and published.`
        : `Keep our figures for ${unit}?\n\nThe inputter's change is declined and our figures are sent back to the partner.`;
    if (!window.confirm(question)) return;
    setBusy(review.id);
    try {
      const res = await fetch('/api/partner/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: review.id, action }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) window.alert(`Not saved: ${json.error || 'please try again.'}`);
      else onDecided(action === 'accept' ? `Inputter's figures accepted for ${unit}.` : `Our figures kept for ${unit}.`);
    } catch {
      window.alert('Not saved: no connection. Please try again.');
    }
    setBusy(null);
    load();
  };

  if (loadError && reviews.length === 0) {
    return <p role="alert" style={{ fontSize: 13, color: '#B91C1C' }}>Inputter reviews could not be loaded. Trying again shortly.</p>;
  }
  if (reviews.length === 0) return null;

  return (
    <section aria-label="Inputter reviews" style={{ marginBottom: 'var(--space-6)' }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 4px' }}>Inputter Review ({reviews.length})</h2>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px' }}>
        The partner&apos;s inputters changed these results. The current figures stay in place until you decide.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {reviews.map((review) => {
          const pu = OYO_POLLING_UNITS.find((p) => p.id === review.polling_unit_id);
          const lga = OYO_LGAS.find((l) => l.id === pu?.lga_id);
          const unit = pu?.name ?? review.polling_unit_id;
          const scope = getElectionScope(review.election_id);
          const current = results.find(
            (r) =>
              r.polling_unit_id === review.polling_unit_id &&
              normalizeElectionId(r.election_id) === review.election_id &&
              Boolean(r.is_training) === review.training,
          );
          const ours = current && figuresOf(current);
          const theirs = review.figures;
          const rows = [
            { name: 'BVAS', ours: ours?.bvas, theirs: theirs.bvas },
            ...Object.keys(theirs.votes).map((party) => ({ name: party, ours: ours?.votes[party], theirs: theirs.votes[party] })),
            { name: 'Rejected', ours: ours?.rejected, theirs: theirs.rejected },
            { name: 'Total votes cast', ours: ours && totalVotes(ours), theirs: totalVotes(theirs) },
          ];
          const onlyForm = rows.every((row) => row.ours === row.theirs);
          return (
            <article key={review.id} className="card" style={{ padding: 18 }}>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <strong style={{ fontSize: 15 }}>{unit}</strong>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    {pu?.code} • {lga?.name} LGA • {scope && getElectionTitle(scope)}
                    {review.training && ' (training)'} • received {new Date(review.received_at).toLocaleString('en-GB')}
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <span className="badge badge-mustard">INPUTTER REVIEW</span>
                  {isOverVoted(theirs) && <span className="badge badge-critical">MATH ERROR</span>}
                  {current && isApprovedResult(current) && <span className="badge badge-verified">CURRENT FIGURES APPROVED</span>}
                </div>
              </div>

              {onlyForm && <p style={{ margin: '12px 0 0', fontSize: 13, fontWeight: 600 }}>The figures are the same. The inputter sent a Form EC8A photo.</p>}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginTop: 14 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr>
                      <th style={{ ...NAME, borderTop: 'none' }}>Item</th>
                      <th style={{ ...CELL, borderTop: 'none' }}>Current</th>
                      <th style={{ ...CELL, borderTop: 'none' }}>Inputter</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const changed = row.ours !== row.theirs;
                      return (
                        <tr key={row.name} style={{ backgroundColor: changed ? '#FFFBEB' : undefined }}>
                          <td style={NAME}>{row.name}</td>
                          <td className="font-mono" style={CELL}>{row.ours?.toLocaleString() ?? '-'}</td>
                          <td className="font-mono" style={{ ...CELL, fontWeight: changed ? 800 : 400 }}>
                            {row.theirs.toLocaleString()}
                            {changed && <span style={{ fontSize: 11, color: '#92400E' }}> changed</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {[
                  { label: 'Current Form EC8A', url: current?.result_sheet_url },
                  { label: "Inputter's Form EC8A", url: review.ec8a_url },
                ].map((form) => (
                  <div key={form.label}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>{form.label}</div>
                    {form.url ? (
                      <a href={form.url} target="_blank" rel="noreferrer" title="Open full size">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={form.url} alt={`${form.label} for ${unit}`} style={{ width: '100%', maxHeight: 420, objectFit: 'contain', borderRadius: 10, border: '1px solid #ECE6DC' }} />
                      </a>
                    ) : (
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>No photo.</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 flex-wrap" style={{ marginTop: 14 }}>
                <button type="button" className="btn btn-secondary" disabled={busy !== null} onClick={() => decide(review, 'decline', unit)}>
                  Decline and keep ours
                </button>
                <button type="button" className="btn btn-primary" disabled={busy !== null || !current} onClick={() => decide(review, 'accept', unit)}>
                  {busy === review.id ? 'Saving...' : 'Accept and approve'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
