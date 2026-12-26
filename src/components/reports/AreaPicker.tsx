'use client';

import React from 'react';
import { OYO_LGAS, OYO_POLLING_UNITS, OYO_WARDS } from '@/data/oyo-data';
import { getLgaIdForElection } from '@/lib/results/active-election';

export interface Area {
  lga: string;
  ward: string;
  pu: string;
}

export const WHOLE_ELECTION: Area = { lga: '', ward: '', pu: '' };

const FIELD: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', minWidth: 0 };
export const SELECT: React.CSSProperties = {
  width: '100%', height: 42, padding: '0 12px', borderRadius: 10, border: '1px solid var(--border-default, #DED8CE)',
  background: '#FFFFFF', color: 'var(--text-primary)', fontSize: '13px',
};

export function Choice({ label, value, onChange, children, disabled }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <label style={FIELD}>
      {label}
      <select style={SELECT} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  );
}

/** Narrows an election down to an LGA, a ward or one polling unit. */
export function AreaPicker({ electionId, area, onChange }: { electionId: string; area: Area; onChange: (area: Area) => void }) {
  const fixedLga = getLgaIdForElection(electionId);
  const lgaId = fixedLga ?? area.lga;
  const wards = OYO_WARDS.filter((w) => w.lga_id === lgaId);
  const units = area.ward ? OYO_POLLING_UNITS.filter((p) => p.ward_id === area.ward).sort((a, b) => (a.code ?? '').localeCompare(b.code ?? '')) : [];

  return (
    <>
      {!fixedLga && (
        <Choice label="LGA" value={area.lga} onChange={(lga) => onChange({ lga, ward: '', pu: '' })}>
          <option value="">All LGAs</option>
          {OYO_LGAS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </Choice>
      )}
      <Choice label="Ward" value={area.ward} disabled={!lgaId} onChange={(ward) => onChange({ ...area, ward, pu: '' })}>
        <option value="">All wards</option>
        {wards.map((w) => <option key={w.id} value={w.id}>{w.code} {w.name}</option>)}
      </Choice>
      <Choice label="Polling unit" value={area.pu} disabled={!area.ward} onChange={(pu) => onChange({ ...area, pu })}>
        <option value="">All polling units</option>
        {units.map((p) => <option key={p.id} value={p.id}>{p.code} {p.name}</option>)}
      </Choice>
    </>
  );
}

/** The ways the chosen area can be split up in a results PDF. */
export function BreakdownChoice({ electionId, area, value, onChange }: { electionId: string; area: Area; value: string; onChange: (value: string) => void }) {
  const oneLga = Boolean(getLgaIdForElection(electionId) ?? area.lga);
  return (
    <Choice label="Show" value={value} disabled={Boolean(area.pu)} onChange={onChange}>
      <option value="">Totals only</option>
      {!oneLga && <option value="lga">Totals and each LGA</option>}
      {!area.ward && <option value="ward">Totals and each ward</option>}
      <option value="pu">Totals and each polling unit</option>
    </Choice>
  );
}

/** Drops a breakdown the area no longer allows. */
export function validBreakdown(electionId: string, area: Area, by: string): string {
  if (area.pu) return '';
  if (by === 'lga' && (getLgaIdForElection(electionId) || area.lga)) return '';
  return by === 'ward' && area.ward ? '' : by;
}
