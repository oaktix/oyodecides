'use client';

import React, { useState, useEffect } from 'react';
import {
  OYO_POLLING_UNITS,
  MOCK_USERS,
  MOCK_INCIDENTS,
  DEMO_AGENT_ASSIGNMENT
} from '@/data/oyo-data';
import { Message, Profile } from '@/types';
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
  IconSearch
} from '@/components/common/Icons';

export function SupervisorView() {
  const [activeTab, setActiveTab] = useState<'agents' | 'incidents' | 'chat'>('agents');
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
    setBroadcastMessage('');
    setTimeout(() => setBroadcastSent(false), 4000);
  };

  return (
    <div className="page-body flex flex-col gap-6" style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: 'var(--space-8) var(--space-8)' }}>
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
              marginBottom: 10,
            }}
          >
            Sector Coordination Hub
          </div>
          <h1
            style={{
              fontSize: 'clamp(1.75rem, 2.5vw, 2.25rem)',
              fontWeight: 400,
              letterSpacing: '-0.025em',
              color: 'var(--text-primary, #24211F)',
              margin: '0 0 8px 0',
              lineHeight: 1.2,
            }}
          >
            LGA Supervisor Coordination Hub
          </h1>
          <p style={{ fontSize: '14.5px', color: 'var(--text-secondary, #5A534D)', margin: 0, lineHeight: 1.5 }}>
            Ibadan North Sector 1 &bull; 4 Polling Units Assigned &bull; Field Operations Desk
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

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          style={{
            borderRadius: 'var(--radius-xl, 24px)',
            border: '1px solid #ECE6DC',
            backgroundColor: '#FFFFFF',
            padding: '24px 20px',
            boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Assigned Field Agents</div>
          <div className="font-mono" style={{ fontSize: '2.2rem', fontWeight: 600, marginTop: 6, color: 'var(--text-primary)', lineHeight: 1 }}>4</div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: 8 }}>100% Mobile App Provisioned</div>
        </div>

        <div
          style={{
            borderRadius: 'var(--radius-xl, 24px)',
            border: '1px solid #ECE6DC',
            backgroundColor: '#FFFFFF',
            padding: '24px 20px',
            boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Check-In Status</div>
          <div className="font-mono" style={{ fontSize: '2.2rem', fontWeight: 600, marginTop: 6, color: 'var(--color-status-verified)', lineHeight: 1 }}>75%</div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: 8 }}>1 agent silent (&gt;30m without ping)</div>
        </div>

        <div
          style={{
            borderRadius: 'var(--radius-xl, 24px)',
            border: '1px solid #ECE6DC',
            backgroundColor: '#FFFFFF',
            padding: '24px 20px',
            boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Active Incidents in Sector</div>
          <div className="font-mono" style={{ fontSize: '2.2rem', fontWeight: 600, marginTop: 6, color: 'var(--color-status-review)', lineHeight: 1 }}>1</div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: 8 }}>BVAS Sensor lag handled</div>
        </div>
      </div>

      {/* Main Roster & Broadcast / Chat Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Columns: Field Agents Roster */}
        <div
          className="lg:col-span-7"
          style={{
            borderRadius: 'var(--radius-xl, 24px)',
            border: '1px solid #ECE6DC',
            backgroundColor: '#FFFFFF',
            boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            overflow: 'hidden',
          }}
        >
          <div className="flex items-center justify-between" style={{ padding: '20px 24px', borderBottom: '1px solid #ECE6DC' }}>
            <span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Assigned Field Agents Roster</span>
            <span
              className="font-mono"
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 10px',
                borderRadius: 9999,
                backgroundColor: '#FAF8F2',
                color: 'var(--text-primary)',
                border: '1px solid #ECE6DC',
              }}
            >
              Ibadan North
            </span>
          </div>

          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Agent Name</th>
                  <th>Assigned Polling Unit</th>
                  <th>Status</th>
                  <th>Battery</th>
                  <th>Direct Action</th>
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
                      <div style={{ fontSize: '12px', color: 'var(--text-primary)' }}>{ag.pu}</div>
                      <div className="text-2xs text-muted">Last active: {ag.lastActive}</div>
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
                    </td>
                    <td className="font-mono text-xs">{ag.battery}</td>
                    <td>
                      <a
                        href={`tel:${ag.phone}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 10px',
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Columns: Chat & Broadcast */}
        <div
          className="flex flex-col lg:col-span-5"
          style={{
            borderRadius: 'var(--radius-xl, 24px)',
            border: '1px solid #ECE6DC',
            backgroundColor: '#FFFFFF',
            boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #ECE6DC' }}>
            <span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Sector Communication &amp; Broadcast</span>
          </div>

          <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Broadcast Form */}
            <form onSubmit={handleSendBroadcast} style={{ background: '#FAF8F2', padding: '16px', borderRadius: '16px', border: '1px solid #ECE6DC' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
                Broadcast Urgent Update to All Assigned Agents
              </div>
              {broadcastSent && (
                <div style={{ padding: '6px 12px', fontSize: '11.5px', marginBottom: 10, borderRadius: 9999, backgroundColor: 'rgba(5, 177, 105, 0.1)', color: 'var(--color-status-verified)', border: '1px solid rgba(5, 177, 105, 0.25)' }}>
                  Broadcast message transmitted to 4 agents.
                </div>
              )}
              <input
                type="text"
                placeholder="e.g. Ensure Form EC8A photos are taken before signing..."
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                style={{ height: 40, fontSize: '12.5px', marginBottom: 10, borderRadius: 12, border: '1px solid #ECE6DC', padding: '0 14px', width: '100%', outline: 'none' }}
              />
              <button
                type="submit"
                disabled={!broadcastMessage.trim()}
                className="coinbase-pill-primary"
                style={{ width: '100%', height: 38, fontSize: '13px', fontWeight: 500, justifyContent: 'center' }}
              >
                Transmit Broadcast
              </button>
            </form>

            {/* Live Message Thread with Abayomi Balogun */}
            <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>Direct Thread: Abayomi Balogun (PU 001)</div>
            <div className="chat-messages" style={{ maxHeight: 180, overflowY: 'auto', border: '1px solid #ECE6DC', borderRadius: '16px', padding: '12px', backgroundColor: '#FAF8F2' }}>
              {messages.length === 0 ? (
                <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                  <IconMessageSquare size={24} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                  <div style={{ fontWeight: 600 }}>No active messages with Abayomi Balogun</div>
                  <div style={{ fontSize: '11.5px', marginTop: 4 }}>Type below to send instructions or queries to this polling unit agent.</div>
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = m.sender_id === 'user-supervisor-1';
                  return (
                    <div
                      key={m.id}
                      className={`chat-bubble ${isMe ? 'chat-bubble-sent' : 'chat-bubble-received'}`}
                      style={{ fontSize: '12.5px', borderRadius: 14 }}
                    >
                      <div>{m.content}</div>
                      <div style={{ fontSize: '9px', opacity: 0.75, marginTop: '2px', textAlign: isMe ? 'right' : 'left' }}>
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                placeholder="Message Abayomi..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                style={{ height: 40, fontSize: '12.5px', borderRadius: 9999, border: '1px solid #ECE6DC', padding: '0 16px', flex: 1, outline: 'none' }}
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="coinbase-pill-primary"
                style={{ height: 40, width: 40, padding: 0, justifyContent: 'center', flexShrink: 0 }}
              >
                <IconSend size={14} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
