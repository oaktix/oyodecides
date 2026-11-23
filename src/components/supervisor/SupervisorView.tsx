'use client';

import React, { useState, useEffect } from 'react';
import {
  OYO_POLLING_UNITS,
  MOCK_USERS,
  MOCK_INCIDENTS,
  DEMO_AGENT_ASSIGNMENT
} from '@/data/oyo-data';
import { Message } from '@/types';
import { SupabaseDataService } from '@/lib/supabase/data-service';
import { broadcastLiveEvent, subscribeToLiveEvents } from '@/lib/sync/live-sync';
import {
  IconUsers,
  IconCheck,
  IconAlertTriangle,
  IconMapPin,
  IconPhone,
  IconSend,
  IconMessageSquare,
  IconClock,
  IconShield,
  IconSearch,
  IconArrowLeft,
  IconChevronRight,
  IconCheckCircle
} from '@/components/common/Icons';
import { CommsView } from '@/components/comms/CommsView';
import { IncidentsView } from '@/components/incidents/IncidentsView';

type SupervisorSubView = 'home' | 'roster' | 'comms' | 'incidents';

export function SupervisorView() {
  const [currentView, setCurrentView] = useState<SupervisorSubView>('home');
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastSent, setBroadcastSent] = useState(false);

  // Fetch initial messages and subscribe to real-time events
  useEffect(() => {
    let isCancelled = false;
    SupabaseDataService.fetchMessages('conv-001').then((loaded) => {
      if (!isCancelled) {
        setMessages(loaded || []);
      }
    });

    const unsub = subscribeToLiveEvents((event) => {
      if (event.type === 'CHAT_MESSAGE_SENT' && event.payload) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === event.payload.id || m.idempotency_key === event.payload.idempotency_key)) {
            return prev;
          }
          return [...prev, event.payload];
        });
      }
    });

    return () => {
      isCancelled = true;
      unsub();
    };
  }, []);

  const mockAgents = [
    {
      id: 'agent-1',
      name: 'Abayomi Balogun',
      phone: '+234 803 111 2233',
      pu: 'PU 001 — Agodi Post Office',
      checkedIn: true,
      lastActive: '2 mins ago',
      status: 'REPORTING_ACTIVE',
      battery: '82%',
      connectivity: 'ONLINE',
    },
    {
      id: 'agent-2',
      name: 'Oluwaseun Alabi',
      phone: '+234 802 222 3344',
      pu: 'PU 004 — Mokola Primary School',
      checkedIn: true,
      lastActive: '5 mins ago',
      status: 'REPORTING_ACTIVE',
      battery: '74%',
      connectivity: 'ONLINE',
    },
    {
      id: 'agent-3',
      name: 'Chidubem Okafor',
      phone: '+234 809 333 4455',
      pu: 'PU 012 — Bodija Market Square',
      checkedIn: true,
      lastActive: '12 mins ago',
      status: 'INCIDENT_FLAGGED',
      battery: '68%',
      connectivity: 'ONLINE',
    },
    {
      id: 'agent-4',
      name: 'Bilikisu Adeyemi',
      phone: '+234 805 555 6677',
      pu: 'PU 015 — Sango Primary School',
      checkedIn: false,
      lastActive: '45 mins ago',
      status: 'SILENT_AT_RISK',
      battery: 'Unknown',
      connectivity: 'OFFLINE',
    },
  ];

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const newMsg: Message = {
      id: `msg-sup-${Date.now()}`,
      conversation_id: 'conv-001',
      sender_id: 'user-supervisor-1',
      content: chatInput.trim(),
      message_status: 'SENT',
      idempotency_key: `msg-sup-idem-${Date.now()}`,
      is_edited: false,
      original_content: null,
      edited_at: null,
      is_escalated: false,
      escalated_to: null,
      escalated_at: null,
      referenced_report_id: null,
      referenced_incident_id: null,
      referenced_result_id: null,
      reply_to_message_id: null,
      is_deleted: false,
      deleted_at: null,
      deleted_by: null,
      created_at: new Date().toISOString(),
      sender: MOCK_USERS[1],
    };

    setMessages((prev) => [...prev, newMsg]);
    setChatInput('');

    try {
      await SupabaseDataService.sendMessage(newMsg);
      broadcastLiveEvent('CHAT_MESSAGE_SENT', newMsg);
    } catch (err) {
      console.warn('Supervisor chat send error:', err);
    }
  };

  const handleSendBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;
    setBroadcastSent(true);
    broadcastLiveEvent('CHAT_MESSAGE_SENT', {
      id: `broadcast-${Date.now()}`,
      content: `[SUPERVISOR BROADCAST]: ${broadcastMessage.trim()}`,
      sender_id: 'user-supervisor-1',
      created_at: new Date().toISOString(),
    });
    setBroadcastMessage('');
    setTimeout(() => setBroadcastSent(false), 4000);
  };

  // Sub-view 1: Full WhatsApp-style Communications Hub
  if (currentView === 'comms') {
    return (
      <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: 'var(--space-6) var(--space-6)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
          >
            <IconArrowLeft size={16} />
            <span>Back to Supervisor Dashboard</span>
          </button>
          <span className="badge badge-neutral font-mono">Communications Hub &bull; Ibadan North</span>
        </div>
        <CommsView
          currentRole="SUPERVISOR"
          currentUserId="user-supervisor-1"
          onBackToDashboard={() => setCurrentView('home')}
        />
      </div>
    );
  }

  // Sub-view 2: Incidents Stream Filtered to Ibadan North
  if (currentView === 'incidents') {
    return (
      <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: 'var(--space-6) var(--space-6)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
          >
            <IconArrowLeft size={16} />
            <span>Back to Supervisor Dashboard</span>
          </button>
          <span className="badge badge-neutral font-mono">LGA Incidents Desk &bull; Ibadan North</span>
        </div>
        <IncidentsView
          currentRole="SUPERVISOR"
          assignedLgaId="lga-ibadan-north"
          assignedLgaName="Ibadan North"
        />
      </div>
    );
  }

  // Sub-view 3: Dedicated Field Agents Roster Page
  if (currentView === 'roster') {
    return (
      <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: 'var(--space-6) var(--space-6)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
          >
            <IconArrowLeft size={16} />
            <span>Back to Supervisor Dashboard</span>
          </button>
          <span className="badge badge-neutral font-mono">4 Polling Units Assigned &bull; Ibadan North</span>
        </div>

        <div
          style={{
            borderRadius: 'var(--radius-xl, 24px)',
            border: '1px solid #ECE6DC',
            backgroundColor: '#FFFFFF',
            boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03)',
            overflow: 'hidden',
          }}
        >
          <div className="flex items-center justify-between" style={{ padding: '20px 24px', borderBottom: '1px solid #ECE6DC' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                Field Observers Directory
              </h2>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                Monitored agents across Ward 01 (Agodi, Mokola, Bodija, Sango)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCurrentView('comms')}
              className="btn btn-primary btn-sm"
              style={{ borderRadius: 9999 }}
            >
              <IconMessageSquare size={14} />
              <span>Broadcast to All</span>
            </button>
          </div>

          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Agent Name</th>
                  <th>Assigned Polling Unit</th>
                  <th>Check-In &amp; Activity</th>
                  <th>Battery</th>
                  <th style={{ textAlign: 'right' }}>Direct Action</th>
                </tr>
              </thead>
              <tbody>
                {mockAgents.map((ag) => (
                  <tr key={ag.id}>
                    <td>
                      <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{ag.name}</strong>
                      <div className="text-2xs text-muted font-mono">{ag.phone}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', fontWeight: 600 }}>{ag.pu}</div>
                      <div className="text-2xs text-muted">Ibadan North LGA</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          ag.status === 'REPORTING_ACTIVE'
                            ? 'badge-verified'
                            : ag.status === 'INCIDENT_FLAGGED'
                            ? 'badge-review'
                            : 'badge-critical'
                        }`}
                        style={{ borderRadius: 9999 }}
                      >
                        {ag.status.replace(/_/g, ' ')}
                      </span>
                      <div className="text-2xs text-muted" style={{ marginTop: 2 }}>Active {ag.lastActive}</div>
                    </td>
                    <td className="font-mono text-xs">{ag.battery}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={`tel:${ag.phone}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '4px 12px',
                            borderRadius: 9999,
                            backgroundColor: '#FAF8F2',
                            border: '1px solid #ECE6DC',
                            fontSize: '11.5px',
                            fontWeight: 600,
                            color: 'var(--color-primary)',
                            textDecoration: 'none',
                          }}
                        >
                          <IconPhone size={12} /> Call
                        </a>
                        <button
                          type="button"
                          onClick={() => setCurrentView('comms')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '4px 12px',
                            borderRadius: 9999,
                            backgroundColor: 'var(--color-primary, #2A1C16)',
                            border: 'none',
                            fontSize: '11.5px',
                            fontWeight: 600,
                            color: '#FFFFFF',
                            cursor: 'pointer',
                          }}
                        >
                          <IconMessageSquare size={12} /> Message
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // DEFAULT VIEW: Central Dashboard Home Cards (NO SLIDERS)
  return (
    <div className="page-body flex flex-col gap-6" style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: '0 0 var(--space-12) 0' }}>
      {/* Supervisor Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '4px 12px',
              borderRadius: 9999,
              backgroundColor: 'rgba(201, 154, 39, 0.1)',
              border: '1px solid rgba(201, 154, 39, 0.25)',
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--color-mustard, #C99A27)',
              marginBottom: 8,
            }}
          >
            Supervisor Desk
          </div>
          <h1
            style={{
              fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
              fontWeight: 700,
              letterSpacing: '-0.025em',
              color: 'var(--text-primary, #24211F)',
              margin: '0 0 4px 0',
              lineHeight: 1.2,
            }}
          >
            Ibadan North Supervision Console
          </h1>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary, #5A534D)', margin: 0, lineHeight: 1.4 }}>
            Mrs. Folake Adesina &bull; 4 Polling Units Assigned &bull; Ward 01 (Agodi/Secretariat)
          </p>
        </div>
        <div className="flex items-center gap-2" style={{ alignSelf: 'center' }}>
          <span
            className="font-mono"
            style={{
              height: '32px',
              padding: '0 12px',
              fontSize: '11.5px',
              fontWeight: 600,
              borderRadius: 9999,
              display: 'inline-flex',
              alignItems: 'center',
              backgroundColor: 'rgba(5, 177, 105, 0.1)',
              color: 'var(--color-status-verified)',
              border: '1px solid rgba(5, 177, 105, 0.25)',
            }}
          >
            3 / 4 Checked In
          </span>
        </div>
      </div>

      {/* 3 Metric Cards (Purity UI Stat Strip) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Assigned Field Agents
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, marginTop: 4, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              4
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>All Monitored</div>
          </div>
          <div className="purity-icon-box" style={{ backgroundColor: 'rgba(42, 28, 22, 0.08)', color: 'var(--color-primary, #2A1C16)' }}>
            <IconUsers size={20} />
          </div>
        </div>

        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Check-In Status
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, marginTop: 4, color: 'var(--color-status-verified, #15803d)', letterSpacing: '-0.02em' }}>
              75%
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>1 Pending Arrival</div>
          </div>
          <div className="purity-icon-box" style={{ backgroundColor: 'rgba(21, 128, 61, 0.12)', color: 'var(--color-status-verified, #15803d)' }}>
            <IconCheckCircle size={20} />
          </div>
        </div>

        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Active Incidents
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, marginTop: 4, color: 'var(--color-status-review, #d97706)', letterSpacing: '-0.02em' }}>
              1
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>1 Security Alert</div>
          </div>
          <div className="purity-icon-box" style={{ backgroundColor: 'rgba(201, 154, 39, 0.12)', color: 'var(--color-mustard, #C99A27)' }}>
            <IconAlertTriangle size={20} />
          </div>
        </div>
      </div>

      {/* CENTRAL DASHBOARD HOME MODULE CARDS (Purity UI Elevation) */}
      <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)' }}>
        SUPERVISOR MODULES
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {/* CARD 1: FIELD AGENTS ROSTER */}
        <div
          onClick={() => setCurrentView('roster')}
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #ECE6DC',
            borderRadius: 'var(--radius-purity-card, 20px)',
            padding: '24px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: 'var(--shadow-purity-card)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
          className="purity-card hover-lift"
        >
          <div>
            <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
              <div className="purity-icon-box" style={{ background: 'rgba(42, 28, 22, 0.06)', color: 'var(--color-primary)' }}>
                <IconUsers size={20} />
              </div>
              <span className="badge badge-verified font-mono" style={{ fontSize: '11px' }}>
                4 Assigned
              </span>
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
              Field Agents Roster
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
              Inspect real-time observer status, battery telemetry, arrival check-ins, and direct telephonic dispatch.
            </p>
          </div>
          <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600, fontSize: '13px' }}>
            <span>Open Agents Roster</span>
            <IconChevronRight size={16} />
          </div>
        </div>

        {/* CARD 2: WHATSAPP-STYLE COMMUNICATIONS HUB */}
        <div
          onClick={() => setCurrentView('comms')}
          style={{
            backgroundColor: '#FFFFFF',
            border: '1.5px solid var(--color-status-verified, #16A34A)',
            borderRadius: 'var(--radius-purity-card, 20px)',
            padding: '24px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: 'var(--shadow-purity-card)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
          className="purity-card hover-lift"
        >
          <div>
            <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
              <div className="purity-icon-box" style={{ background: 'rgba(22, 163, 74, 0.1)', color: 'var(--color-status-verified)' }}>
                <IconMessageSquare size={20} />
              </div>
              <span className="badge badge-verified font-mono" style={{ fontSize: '11px' }}>
                Active Threads
              </span>
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
              Communications Hub (WhatsApp-Style)
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
              Individual agent chat channels, permanent handover archives in case supervisor changes, and broadcast transmitter.
            </p>
          </div>
          <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-status-verified)', fontWeight: 700, fontSize: '13px' }}>
            <span>Open Communications Hub</span>
            <IconChevronRight size={16} />
          </div>
        </div>

        {/* CARD 3: LGA INCIDENTS & SOS */}
        <div
          onClick={() => setCurrentView('incidents')}
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #ECE6DC',
            borderRadius: 'var(--radius-purity-card, 20px)',
            padding: '24px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: 'var(--shadow-purity-card)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
          className="purity-card hover-lift"
        >
          <div>
            <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(217, 119, 6, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-status-review)' }}>
                <IconAlertTriangle size={22} />
              </div>
              <span className="badge badge-review font-mono" style={{ fontSize: '11px' }}>
                Ibadan North
              </span>
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
              Incidents &amp; Emergency SOS
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
              Incident feed filtered strictly to Ibadan North LGA. Acknowledge, triage, and resolve field alerts.
            </p>
          </div>
          <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600, fontSize: '13px' }}>
            <span>Open Incidents Desk</span>
            <IconChevronRight size={16} />
          </div>
        </div>
      </div>
    </div>
  );
}
