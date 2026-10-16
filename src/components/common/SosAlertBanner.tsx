'use client';

import React, { useState, useEffect } from 'react';
import { subscribeToLiveEvents, LiveSyncEvent } from '@/lib/sync/live-sync';
import { playSosAlarmSiren, stopSosAlarmSiren } from '@/lib/audio/siren';
import { IconAlertOctagon, IconX, IconShield, IconMapPin } from '@/components/common/Icons';

export interface SosAlertPayload {
  agentName?: string;
  lgaName?: string;
  puName?: string;
  puCode?: string;
  reason?: string;
  timestamp?: string;
  coords?: { lat: number; lng: number };
}

export function SosAlertBanner({ onInspect }: { onInspect?: (payload: SosAlertPayload) => void }) {
  const [activeAlert, setActiveAlert] = useState<SosAlertPayload | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToLiveEvents((event: LiveSyncEvent) => {
      if (event.type === 'SOS_TRIGGERED') {
        const payload: SosAlertPayload = event.payload || {};
        setActiveAlert({
          agentName: payload.agentName || 'Field Observer',
          lgaName: payload.lgaName || 'Ibadan North',
          puName: payload.puName || 'PU 001',
          puCode: payload.puCode || '30/01/01/001',
          reason: payload.reason || 'Imminent security threat or ballot disruption reported',
          timestamp: payload.timestamp || new Date().toLocaleTimeString(),
          coords: payload.coords,
        });

        // Trigger audible siren
        playSosAlarmSiren(15000);
        setIsMuted(false);
      }
    });

    return () => {
      unsubscribe();
      stopSosAlarmSiren();
    };
  }, []);

  if (!activeAlert) return null;

  const handleSilence = () => {
    stopSosAlarmSiren();
    setIsMuted(true);
  };

  const handleDismiss = () => {
    stopSosAlarmSiren();
    setActiveAlert(null);
  };

  return (
    <div
      role="alert"
      className="animate-slide-down"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10000,
        background: 'linear-gradient(90deg, #9E2A2B 0%, #B91C1C 50%, #9E2A2B 100%)',
        color: '#FFFFFF',
        padding: '12px 16px',
        boxShadow: '0 8px 30px rgba(158, 42, 43, 0.45)',
        borderBottom: '2px solid rgba(255, 255, 255, 0.3)',
      }}
    >
      <div
        style={{
          maxWidth: 1400,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'pulse 1.2s infinite',
            }}
          >
            <IconAlertOctagon size={22} style={{ color: '#FFFFFF' }} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 900,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  background: 'rgba(0, 0, 0, 0.25)',
                  padding: '2px 8px',
                  borderRadius: 4,
                }}
              >
                CRITICAL SOS ALARM ACTIVE
              </span>
              <span style={{ fontSize: '12px', opacity: 0.9 }}>
                Logged at {activeAlert.timestamp}
              </span>
            </div>
            <div style={{ fontSize: '14px', fontWeight: 700, marginTop: 2 }}>
              {activeAlert.puCode} &bull; {activeAlert.puName} ({activeAlert.lgaName}) &bull; Agent: {activeAlert.agentName}
            </div>
            <div style={{ fontSize: '12px', opacity: 0.95, marginTop: 1 }}>
              Alert: {activeAlert.reason}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!isMuted && (
            <button
              type="button"
              onClick={handleSilence}
              style={{
                height: 34,
                padding: '0 12px',
                borderRadius: 8,
                background: 'rgba(0, 0, 0, 0.35)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🔇 Silence Siren
            </button>
          )}

          {onInspect && (
            <button
              type="button"
              onClick={() => onInspect(activeAlert)}
              style={{
                height: 34,
                padding: '0 14px',
                borderRadius: 8,
                background: '#FFFFFF',
                color: '#9E2A2B',
                border: 'none',
                fontSize: '12px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Inspect PU Coordinates &rarr;
            </button>
          )}

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss Alert"
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.15)',
              border: 'none',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <IconX size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
