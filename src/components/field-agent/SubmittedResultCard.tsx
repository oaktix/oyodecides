'use client';

import React from 'react';
import { IconLock } from '@/components/common/Icons';
import { MOCK_PARTIES } from '@/data/oyo-data';
import type { Result } from '@/types';

const LABEL: React.CSSProperties = { fontSize: '12px', color: 'var(--text-muted)', display: 'block' };
const BOX: React.CSSProperties = { padding: '10px 12px', background: '#FAF8F2', borderRadius: 10, border: '1px solid #ECE6DC' };

function partyCode(partyId: string): string {
  return MOCK_PARTIES.find((p) => p.id === partyId)?.abbreviation ?? partyId.replace(/^party-/, '').toUpperCase();
}

/** The polling unit's result as it was sent, from the portal or WhatsApp. It cannot be edited. */
export function SubmittedResultCard({
  result,
  agentId,
  waiting = false,
  onPractiseAgain,
}: {
  result: Partial<Result>;
  agentId: string;
  /** Still on this phone, not yet received by the server */
  waiting?: boolean;
  onPractiseAgain?: () => void;
}) {
  const entries = (result.entries ?? []).filter((e) => Number(e.votes) > 0);
  const valid = (result.entries ?? []).reduce((sum, e) => sum + (Number(e.votes) || 0), 0);
  const rejected = Number(result.invalid_votes) || 0;
  const channel = waiting
    ? 'This phone'
    : result.source === 'PARTNER'
      ? 'Partner platform'
    : result.agent_id !== agentId
      ? 'LGA Reviewer'
      : result.source === 'WHATSAPP'
        ? 'WhatsApp'
        : 'Web portal';
  const sentAt = waiting ? result.device_timestamp : result.server_received_at;
  const photos = [
    { label: 'Form EC8A', url: result.result_sheet_url },
    { label: 'Morning selfie', url: result.morning_selfie_url },
    { label: 'Closing selfie', url: result.selfie_url },
  ].filter((p): p is { label: string; url: string } => Boolean(p.url));

  return (
    <div className="card" data-testid="submitted-result" style={{ padding: 0, overflow: 'hidden', maxWidth: 680, width: '100%', margin: '0 auto', background: '#FFFFFF' }}>
      <div style={{ background: waiting ? '#B45309' : '#15803D', color: '#FFFFFF', padding: '20px 24px' }}>
        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
          <IconLock size={18} />
          {waiting ? 'Saved on your phone' : result.is_training ? 'Training result submitted' : 'Result submitted and locked'}
        </h3>
        <p style={{ margin: '6px 0 0', fontSize: '13px' }}>
          {waiting
            ? 'Not sent yet. It will be sent when you are back online. Keep this app open.'
            : result.is_training
              ? 'This was practice. It is not counted.'
              : 'It cannot be changed or sent again. Contact your LGA Supervisor if it is wrong.'}
        </p>
      </div>

      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14, fontSize: '13px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
          <div style={BOX}>
            <span style={LABEL}>{waiting ? 'Saved on' : 'Sent through'}</span>
            <strong>{channel}</strong>
          </div>
          <div style={BOX}>
            <span style={LABEL}>Time</span>
            <strong>
              {sentAt
                ? new Date(sentAt).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                : '-'}
            </strong>
          </div>
          <div style={BOX}>
            <span style={LABEL}>BVAS accredited</span>
            <strong className="font-mono">{result.accredited_voters ?? 0}</strong>
          </div>
          <div style={BOX}>
            <span style={LABEL}>Total votes cast</span>
            <strong className="font-mono">{valid + rejected}</strong>
          </div>
          <div style={{ ...BOX, gridColumn: '1 / -1', overflowWrap: 'anywhere' }}>
            <span style={LABEL}>Reference ID</span>
            <strong className="font-mono" style={{ fontSize: '12px' }}>{result.id}</strong>
          </div>
        </div>

        <table className="table" style={{ fontSize: '13px' }}>
          <tbody>
            {entries.map((e) => (
              <tr key={e.party_id}>
                <td>{partyCode(e.party_id)}</td>
                <td className="font-mono" style={{ textAlign: 'right' }}>{e.votes}</td>
              </tr>
            ))}
            <tr>
              <td>Rejected ballots</td>
              <td className="font-mono" style={{ textAlign: 'right' }}>{rejected}</td>
            </tr>
          </tbody>
        </table>

        {photos.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
            {photos.map(({ label, url }) => (
              <figure key={label} style={{ margin: 0 }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- may be a photo still on the phone */}
                <img src={url} alt={label} style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 10, border: '1px solid #ECE6DC' }} />
                <figcaption style={{ ...LABEL, marginTop: 4 }}>{label}</figcaption>
              </figure>
            ))}
          </div>
        )}
        {!waiting && !result.result_sheet_url && (
          <p style={{ margin: 0, color: '#92400E' }}>No Form EC8A photo was sent with this result. Your Reviewer can add it.</p>
        )}

        {onPractiseAgain && (
          <button type="button" className="btn btn-primary" style={{ justifyContent: 'center' }} onClick={onPractiseAgain}>
            Practise again
          </button>
        )}
      </div>
    </div>
  );
}
