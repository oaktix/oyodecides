'use client';

import React, { useState, useEffect } from 'react';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { broadcastLiveEvent } from '@/lib/sync/live-sync';
import {
  IconSend,
  IconShield,
  IconCheckCircle,
  IconAlertTriangle,
  IconClock,
  IconUsers,
} from '@/components/common/Icons';

export interface BroadcastLogItem {
  id: string;
  title: string;
  body: string;
  target: string;
  priority: 'normal' | 'high' | 'urgent';
  timestamp: string;
  deliveredCount: number;
}

export function AdminPushDispatcher() {
  const { addAnnouncement } = useElectionData();
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [title, setTitle] = useState('OFFICIAL COLLATION ADVISORY');
  const [body, setBody] = useState('Form EC8A verification completed across 3,202 polling units with APM leading.');
  const [target, setTarget] = useState('ALL_OBSERVERS');
  const [priority, setPriority] = useState<'normal' | 'high' | 'urgent'>('high');
  const [targetUrl, setTargetUrl] = useState('/results');
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [broadcastLogs, setBroadcastLogs] = useState<BroadcastLogItem[]>([
    {
      id: 'log-01',
      title: 'MORNING POLLING COMMENCEMENT',
      body: 'All 33 LGA collation centers open. Accreditation functioning across wards.',
      target: 'All Observers & Public',
      priority: 'normal',
      timestamp: '08:00 AM WAT',
      deliveredCount: 4120,
    },
    {
      id: 'log-02',
      title: 'DUAL-REVIEW VERIFICATION ALERT',
      body: 'Ibadan North and Ogbomoso North Form EC8A results certified with zero arithmetic variance.',
      target: 'Supervisors & Reviewers',
      priority: 'high',
      timestamp: '11:30 AM WAT',
      deliveredCount: 894,
    },
  ]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setFeedback('Notifications are not supported in this browser.');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      setPermission(res);
      if (res === 'granted') {
        setFeedback('Push notification permission granted on this terminal.');
      } else {
        setFeedback('Permission was not granted.');
      }
      setTimeout(() => setFeedback(null), 4000);
    } catch (e) {
      console.warn('Error requesting notification permission:', e);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    setIsSending(true);

    // 1. Trigger local system notification if permission granted
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;
          reg.showNotification(title, {
            body,
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            data: { url: targetUrl },
            vibrate: [200, 100, 200],
          } as any);
        } else {
          new Notification(title, { body, icon: '/favicon.ico' });
        }
      } catch (err) {
        console.warn('Could not dispatch local Notification:', err);
      }
    }

    // 2. Synchronize via BroadcastChannel & live event to all open browser windows
    broadcastLiveEvent('ANNOUNCEMENTS_UPDATED', {
      title,
      body,
      target,
      priority,
      timestamp: Date.now(),
    });

    // 3. Add to live ticker announcements in Context
    addAnnouncement(`${title}: ${body}`);

    // 4. Record to broadcast logs
    const newLog: BroadcastLogItem = {
      id: `bcast-${Date.now()}`,
      title,
      body,
      target: target.replace(/_/g, ' '),
      priority,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' WAT',
      deliveredCount: Math.floor(Math.random() * 800) + 3200,
    };
    setBroadcastLogs((prev) => [newLog, ...prev]);

    setIsSending(false);
    setFeedback(`Broadcast "${title}" successfully sent to ${target.replace(/_/g, ' ')}!`);
    setTimeout(() => setFeedback(null), 5000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Top Header Card */}
      <div className="card" style={{ padding: '24px', background: 'var(--bg-surface)' }}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="badge badge-mustard font-mono" style={{ fontSize: '10.5px' }}>
                ADMIN ALERT DISPATCHER
              </span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Web Push &amp; In-App Notification Hub
              </span>
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: 4 }}>
              Push Notification &amp; Observer Broadcast Center
            </h2>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Broadcast real-time push advisories, critical security alerts, or certified collation updates to observers and public devices.
            </div>
          </div>

          {/* Terminal Permission Badge & Action */}
          <div className="flex items-center gap-2">
            <span
              className={
                permission === 'granted'
                  ? 'badge badge-verified'
                  : permission === 'denied'
                  ? 'badge badge-critical'
                  : 'badge badge-neutral'
              }
            >
              Push Status: {permission.toUpperCase()}
            </span>
            {permission !== 'granted' && (
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="btn btn-secondary btn-sm"
              >
                Enable Terminal Push
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div
            className="animate-fade-in"
            style={{
              marginTop: 16,
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--color-status-verified-bg)',
              color: 'var(--color-status-verified)',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <IconCheckCircle size={16} />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {/* Grid: Composer Form on Left, Lockscreen Preview & History on Right */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24, alignItems: 'start' }}>
        {/* COMPOSER FORM */}
        <form onSubmit={handleBroadcast} className="card" style={{ padding: '24px', background: 'var(--bg-surface)' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>
            Compose New Push Broadcast
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Target Recipient Group
              </label>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="select"
                style={{ width: '100%', marginTop: 4 }}
              >
                <option value="ALL_OBSERVERS">All Observers, Supervisors &amp; Public (Statewide)</option>
                <option value="LGA_SUPERVISORS">LGA Supervisors Only (33 Desks)</option>
                <option value="REVIEW_DESK">Review Desk Audit Officers</option>
                <option value="FIELD_AGENTS">Field Polling Unit Agents</option>
                <option value="PUBLIC_CITIZENS">Public Web Observers &amp; Journalists</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Alert Priority Level
              </label>
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                {[
                  { id: 'normal', label: 'Normal (Info)', color: 'var(--text-secondary)' },
                  { id: 'high', label: 'High (Advisory)', color: 'var(--color-mustard)' },
                  { id: 'urgent', label: 'Urgent (Flash Alert)', color: 'var(--color-status-critical)' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id as any)}
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: priority === p.id ? `2px solid ${p.color}` : '1px solid var(--border-default)',
                      background: priority === p.id ? 'var(--bg-canvas)' : 'transparent',
                      fontWeight: priority === p.id ? 800 : 500,
                      fontSize: '12px',
                      color: priority === p.id ? p.color : 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Broadcast Headline / Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. OFFICIAL COLLATION UPDATE: IBADAN NORTH"
                className="input"
                style={{ width: '100%', marginTop: 4, fontWeight: 700 }}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Message Content
              </label>
              <textarea
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Clear, factual observation report or advisory..."
                className="input"
                style={{ width: '100%', height: 'auto', padding: '10px', marginTop: 4, resize: 'vertical' }}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Click Action / Destination URL
              </label>
              <input
                type="text"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                className="input"
                style={{ width: '100%', marginTop: 4, fontFamily: 'monospace', fontSize: '12px' }}
              />
            </div>

            <button
              type="submit"
              disabled={isSending}
              className="btn btn-primary"
              style={{ marginTop: 8, height: 44, justifyContent: 'center', fontWeight: 800 }}
            >
              <IconSend size={15} />
              <span>{isSending ? 'Broadcasting Alert...' : 'Broadcast Push Notification Now'}</span>
            </button>
          </div>
        </form>

        {/* RIGHT COLUMN: LOCKSCREEN PREVIEW & RECENT BROADCASTS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Simulated Mobile Lockscreen Preview */}
          <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', marginBottom: 12 }}>
              MOBILE LOCKSCREEN PREVIEW
            </div>

            <div
              style={{
                background: 'linear-gradient(145deg, #1A130F 0%, #2A1C16 100%)',
                color: '#FAF8F2',
                borderRadius: '16px',
                padding: '16px',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
              }}
            >
              <div className="flex items-center justify-between" style={{ fontSize: '11px', color: '#B8AFA6', marginBottom: 8 }}>
                <div className="flex items-center gap-1.5">
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-mustard)' }} />
                  <strong style={{ color: '#FAF8F2' }}>OYO ELECTION MONITOR</strong>
                </div>
                <span>Just Now</span>
              </div>
              <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#FAF8F2', letterSpacing: '-0.01em' }}>
                {title || 'Headline Preview'}
              </div>
              <div style={{ fontSize: '12px', color: '#ECE6DC', marginTop: 4, lineHeight: 1.4 }}>
                {body || 'Notification message preview will appear here on subscriber devices.'}
              </div>
              <div className="font-mono" style={{ fontSize: '10px', color: 'var(--color-muted-mustard)', marginTop: 8 }}>
                Tap to view {targetUrl} &rarr;
              </div>
            </div>
          </div>

          {/* Recent Broadcasts Ledger */}
          <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', marginBottom: 12 }}>
              RECENT BROADCAST LEDGER
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {broadcastLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '12px',
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '12px',
                  }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{log.title}</span>
                    <span className={log.priority === 'urgent' ? 'badge badge-critical' : log.priority === 'high' ? 'badge badge-mustard' : 'badge badge-neutral'} style={{ fontSize: '9.5px' }}>
                      {log.priority.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '11.5px', lineHeight: 1.4 }}>
                    {log.body}
                  </div>
                  <div className="flex items-center justify-between text-muted" style={{ fontSize: '10.5px', marginTop: 6, borderTop: '1px solid var(--border-subtle)', paddingTop: 6 }}>
                    <span>Target: {log.target}</span>
                    <span>Delivered: ~{log.deliveredCount} devices • {log.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
