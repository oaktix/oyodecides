'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { playSosAlarmSiren, stopSosAlarmSiren, unlockSiren } from '@/lib/audio/siren';
import type { FieldAlert } from '@/types';

const BUTTON: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  height: 38,
  padding: '0 16px',
  borderRadius: 9999,
  border: '1px solid rgba(255,255,255,0.5)',
  background: 'transparent',
  color: '#FFFFFF',
  fontSize: '13px',
  fontWeight: 700,
  textDecoration: 'none',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

/** Alarm for unanswered SOS alerts in the signed-in staff member's area. Checks every 10 seconds. */
export function SosAlertBanner() {
  const [alerts, setAlerts] = useState<FieldAlert[]>([]);
  const [container, setContainer] = useState<Element | null>(null);
  const seen = useRef(new Set<string>());

  const check = useCallback(async () => {
    try {
      const res = await fetch('/api/incidents?sos=open', { cache: 'no-store' });
      if (!res.ok) return;
      const open: FieldAlert[] = (await res.json()).alerts;
      const fresh = open.filter((a) => !seen.current.has(a.id));
      fresh.forEach((a) => seen.current.add(a.id));
      if (fresh.length > 0) playSosAlarmSiren(fresh.some((a) => !a.drill) ? 30000 : 4000);
      if (open.length === 0) stopSosAlarmSiren();
      setAlerts(open);
    } catch {
      // Offline: keep showing what we have and try again
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(check, 0);
    const timer = setInterval(check, 10000);
    // In full screen (TV wall) only what is inside the full-screen element is visible
    const place = () => setContainer(document.fullscreenElement ?? document.body);
    const placed = setTimeout(place, 0);
    document.addEventListener('fullscreenchange', place);
    // Browsers block sound until the page has been clicked once
    document.addEventListener('pointerdown', unlockSiren, { once: true });
    return () => {
      clearTimeout(first);
      clearTimeout(placed);
      clearInterval(timer);
      document.removeEventListener('fullscreenchange', place);
      document.removeEventListener('pointerdown', unlockSiren);
      stopSosAlarmSiren();
    };
  }, [check]);

  const acknowledge = async (id: string) => {
    stopSosAlarmSiren();
    const res = await fetch('/api/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'status', id, status: 'ACKNOWLEDGED' }),
    }).catch(() => null);
    if (res?.ok) setAlerts((prev) => prev.filter((a) => a.id !== id));
    else window.alert('Could not mark this as handled. Please try again.');
  };

  // Real alerts come before drills
  const current = alerts.find((a) => !a.drill) ?? alerts[0];
  if (!current || !container) return null;

  return createPortal(
    <div
      role="alert"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000000,
        padding: '14px 20px',
        backgroundColor: current.drill ? '#92400E' : '#B91C1C',
        color: '#FFFFFF',
        boxShadow: '0 8px 30px rgba(0,0,0,0.35)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
      }}
    >
      <div style={{ minWidth: 0, flex: '1 1 320px' }}>
        <div style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.06em' }}>
          {current.drill ? 'SOS DRILL (TRAINING MODE) — CALL TO CONFIRM' : 'SOS ALERT'}
          {alerts.length > 1 ? ` • ${alerts.length - 1} MORE WAITING` : ''}
        </div>
        <div style={{ fontSize: '16px', fontWeight: 800, marginTop: 2 }}>
          {current.agent_name} • {current.agent_phone}
        </div>
        <div style={{ fontSize: '13px', marginTop: 2 }}>
          {current.pu_name
            ? `${current.pu_name} (${current.pu_code}), ${current.ward_name}, ${current.lga_name} LGA${current.location_confirmed ? '' : ' — location not confirmed'}`
            : 'Location not known. Call them now.'}{' '}
          • {new Date(current.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
        {current.description && <div style={{ fontSize: '13px', marginTop: 2 }}>“{current.description}”</div>}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <a href={`tel:${current.agent_phone}`} style={{ ...BUTTON, background: '#FFFFFF', color: '#7F1D1D' }}>Call agent</a>
        <button type="button" onClick={() => acknowledge(current.id)} style={BUTTON}>I am handling this</button>
        <button type="button" onClick={stopSosAlarmSiren} style={BUTTON}>Silence</button>
      </div>
    </div>,
    container,
  );
}
