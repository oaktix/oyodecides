'use client';

import React, { useState } from 'react';
import {
  OYO_LGAS,
  OYO_SENATORIAL_DISTRICTS,
  MOCK_METRICS,
  MOCK_LGA_STATUS_ROWS,
  MOCK_INCIDENTS,
  MOCK_RESULTS,
  LGAStatusRow
} from '@/data/oyo-data';
import { Incident } from '@/types';
import {
  IconMapPin,
  IconAlertTriangle,
  IconCheck,
  IconFileText,
  IconUsers,
  IconSearch,
  IconEye,
  IconClock,
  IconCheckCircle,
  IconArrowUpRight,
  IconActivity,
  IconSend,
  IconRefresh
} from '@/components/common/Icons';
import { InspectionDrawer, InspectionObject } from '@/components/common/InspectionDrawer';

export function SituationRoomView() {
  const [viewMode, setViewMode] = useState<'overview' | 'matrix'>('overview');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [searchLga, setSearchLga] = useState<string>('');
  const [inspectedObject, setInspectedObject] = useState<InspectionObject | null>(null);
  
  // Dynamic Live Telemetry State
  const [telemetryTime, setTelemetryTime] = useState<string>('');
  const [pingMs, setPingMs] = useState<number>(24);
  const [packetsReceived, setPacketsReceived] = useState<number>(14298);
  const [isForceSyncing, setIsForceSyncing] = useState<boolean>(false);

  React.useEffect(() => {
    const updateTime = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Africa/Lagos',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date());
        setTelemetryTime(formatted);
      } catch {
        setTelemetryTime(new Date().toLocaleTimeString([], { hour12: false }));
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Simulate dynamic socket traffic pulses
  React.useEffect(() => {
    const jitter = setInterval(() => {
      setPingMs(Math.floor(20 + Math.random() * 8));
      setPacketsReceived(prev => prev + Math.floor(1 + Math.random() * 4));
    }, 2500);
    return () => clearInterval(jitter);
  }, []);

  const filteredLgas = MOCK_LGA_STATUS_ROWS.filter((row) => {
    const matchesDistrict = selectedDistrict === 'all' || row.lga.senatorial_district_id === selectedDistrict;
    const matchesSearch =
      row.lga.name.toLowerCase().includes(searchLga.toLowerCase()) ||
      (row.lga.code && row.lga.code.toLowerCase().includes(searchLga.toLowerCase()));
    return matchesDistrict && matchesSearch;
  });

  const activeIncidents = MOCK_INCIDENTS.filter((i) => i.status !== 'RESOLVED');

  const handleInspectRow = (row: LGAStatusRow) => {
    setInspectedObject({
      type: 'lga',
      id: row.lga.id,
      title: `${row.lga.name} Local Government Desk`,
      subtitle: `Code: ${row.lga.code} • ${OYO_SENATORIAL_DISTRICTS.find(d => d.id === row.lga.senatorial_district_id)?.name || 'Oyo'}`,
      status: row.status,
      statusType: row.status === 'CRITICAL' ? 'critical' : (row.status === 'ATTENTION' ? 'review' : 'verified'),
      details: {
        total_polling_units: row.total_pus,
        covered_polling_units: row.covered_pus,
        active_field_agents: row.active_agents,
        results_received: row.results_received,
        verified_results: row.verified_results,
        estimated_turnout: row.turnout_rate,
      }
    });
  };

  const handleInspectIncident = (inc: Incident) => {
    setInspectedObject({
      type: 'incident',
      id: inc.id,
      title: inc.title || 'Reported Incident',
      subtitle: inc.polling_unit?.name,
      status: inc.status,
      statusType: inc.severity === 'CRITICAL' ? 'critical' : 'review',
      submittedAt: new Date(inc.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      pollingUnitName: inc.polling_unit?.name,
      details: {
        category: inc.category,
        severity: inc.severity,
        description: inc.description,
        polling_unit: inc.polling_unit?.name,
      }
    });
  };

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: '0 clamp(16px, 2.5vw, 32px) clamp(24px, 3vw, 40px)' }}>
      {/* ACTION BUTTONS */}
      <div 
        className="situation-actions-cluster"
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'flex-end',
          flexWrap: 'wrap', 
          gap: '10px',
          marginBottom: 'var(--space-4)',
        }}
      >
        <button
          type="button"
          className="donezo-btn-primary"
          onClick={() => {
            if (activeIncidents.length > 0) handleInspectIncident(activeIncidents[0]);
          }}
        >
          <span style={{ fontSize: '18px', fontWeight: 700, lineHeight: 1 }}>+</span>
          <span>Dispatch Incident SOS</span>
        </button>

        <button
          type="button"
          className="donezo-btn-outline"
          onClick={() => setViewMode(viewMode === 'overview' ? 'matrix' : 'overview')}
        >
          <span>{viewMode === 'overview' ? '33 LGA Table View' : 'Back to Dashboard'}</span>
        </button>
      </div>

      {/* 2. ROW 1: FOUR SUMMARY METRIC CARDS (DONEZO 4-CARD HERO ROW) */}
      <div className="donezo-grid-4">
        {/* Hero Card 1: Total Polling Units (Featured Deep Chocolate & Mustard Fill) */}
        <div className="donezo-hero-card flex flex-col justify-between" style={{ minHeight: 160, background: 'linear-gradient(145deg, #1A100B 0%, #352117 100%)', border: '1px solid rgba(251, 191, 36, 0.45)' }}>
          <div className="flex items-start justify-between">
            <span style={{ fontSize: '13px', fontWeight: 800, color: '#FBBF24', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
              Total Polling Units
            </span>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: 'rgba(251, 191, 36, 0.2)',
                border: '1px solid rgba(251, 191, 36, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FBBF24',
                fontWeight: 700,
              }}
            >
              ↗
            </div>
          </div>

          <div>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, lineHeight: 1, letterSpacing: '-0.03em', color: '#FFFFFF', margin: '10px 0 6px 0', textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>
              4,783
            </div>
            <div className="flex items-center gap-1.5" style={{ fontSize: '12px', color: '#FAF8F2' }}>
              <span style={{ background: '#F59E0B', color: '#1F130E', padding: '2px 8px', borderRadius: 4, fontWeight: 900 }}>
                ↑ 84.3%
              </span>
              <span style={{ opacity: 0.95 }}>reporting coverage reached</span>
            </div>
          </div>
        </div>

        {/* Card 2: Certified Results */}
        <div className="donezo-card flex flex-col justify-between" style={{ minHeight: 160 }}>
          <div className="flex items-start justify-between">
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Certified Form EC8A Results
            </span>
            <div className="donezo-circle-btn">↗</div>
          </div>

          <div>
            <div style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em', color: 'var(--text-primary)', margin: '10px 0 6px 0' }}>
              3,202
            </div>
            <div className="flex items-center gap-1.5" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              <span style={{ background: 'var(--color-status-verified-bg)', color: 'var(--color-status-verified)', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>
                ↑ 48
              </span>
              <span>results verified in last hour</span>
            </div>
          </div>
        </div>

        {/* Card 3: Active Field Observers */}
        <div className="donezo-card flex flex-col justify-between" style={{ minHeight: 160 }}>
          <div className="flex items-start justify-between">
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Active Field Observers
            </span>
            <div className="donezo-circle-btn">↗</div>
          </div>

          <div>
            <div style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em', color: 'var(--text-primary)', margin: '10px 0 6px 0' }}>
              2,182
            </div>
            <div className="flex items-center gap-1.5" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              <span style={{ background: 'var(--bg-surface-raised)', border: '1px solid var(--border-default)', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>
                ● 98.4%
              </span>
              <span>online on live battery</span>
            </div>
          </div>
        </div>

        {/* Card 4: Flagged Incidents & SOS */}
        <div className="donezo-card flex flex-col justify-between" style={{ minHeight: 160 }}>
          <div className="flex items-start justify-between">
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Flagged Incidents &amp; SOS
            </span>
            <div className="donezo-circle-btn">↗</div>
          </div>

          <div>
            <div style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em', color: activeIncidents.length > 0 ? 'var(--color-status-critical)' : 'var(--text-primary)', margin: '10px 0 6px 0' }}>
              14
            </div>
            <div className="flex items-center gap-1.5" style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
              <span style={{ background: 'var(--color-status-review-bg)', color: 'var(--color-status-review)', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>
                4
              </span>
              <span>under supervisor review</span>
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'matrix' ? (
        /* 33 LGAS TABLE VIEW */
        <div className="donezo-card" style={{ padding: 0, overflow: 'hidden', marginBottom: 'var(--space-6)' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>33 Local Government Areas Matrix</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Decentralized operational breakdown for Oyo State</div>
            </div>

            <div style={{ position: 'relative', width: 220 }}>
              <input
                type="text"
                placeholder="Filter LGA..."
                value={searchLga}
                onChange={(e) => setSearchLga(e.target.value)}
                className="input"
                style={{ height: 34, fontSize: '12px', paddingLeft: 28 }}
              />
              <IconSearch size={13} style={{ position: 'absolute', left: 9, top: 11, color: 'var(--text-muted)' }} />
            </div>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>LGA Name &amp; Code</th>
                  <th>Senatorial District</th>
                  <th style={{ textAlign: 'right' }}>Coverage PUs</th>
                  <th style={{ textAlign: 'right' }}>Active Agents</th>
                  <th style={{ textAlign: 'right' }}>Results Received</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredLgas.map((row) => (
                  <tr key={row.lga.id} onClick={() => handleInspectRow(row)} style={{ cursor: 'pointer' }}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{row.lga.name}</div>
                      <div className="font-mono text-muted" style={{ fontSize: '11px' }}>{row.lga.code}</div>
                    </td>
                    <td>{OYO_SENATORIAL_DISTRICTS.find(d => d.id === row.lga.senatorial_district_id)?.name || 'Oyo'}</td>
                    <td style={{ textAlign: 'right' }} className="font-mono font-bold">{Math.round((row.covered_pus / row.total_pus) * 100)}%</td>
                    <td style={{ textAlign: 'right' }} className="font-mono">{row.active_agents}</td>
                    <td style={{ textAlign: 'right' }} className="font-mono">{row.results_received}</td>
                    <td>
                      <span className={`badge ${row.status === 'CRITICAL' ? 'badge-critical' : (row.status === 'ATTENTION' ? 'badge-review' : 'badge-verified')}`}>
                        ● {row.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-chocolate)' }}>Inspect →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          {/* 3. ROW 2: 3-COLUMN ANALYTICAL BLOCK */}
          <div className="donezo-grid-3">
            {/* Column 1: Hourly Reporting Velocity (High-visibility Chart with grid lines) */}
            <div className="donezo-card flex flex-col justify-between">
              <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Reporting Velocity
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Hourly PU checkpoint submissions
                  </div>
                </div>
                <span className="badge badge-verified font-mono" style={{ fontSize: '11px', height: '24px' }}>
                  ● Live Stream
                </span>
              </div>

              {/* Chart with visible gridlines */}
              <div style={{ position: 'relative', height: 160, width: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingTop: 20 }}>
                {/* Horizontal grid lines */}
                <div style={{ position: 'absolute', inset: '20px 0 28px 0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', pointerEvents: 'none' }}>
                  <div style={{ borderBottom: '1px dashed var(--border-default)', width: '100%', display: 'flex', justifyContent: 'flex-end' }}>
                    <span className="font-mono text-muted" style={{ fontSize: '9.5px', transform: 'translateY(-10px)' }}>100%</span>
                  </div>
                  <div style={{ borderBottom: '1px dashed var(--border-default)', width: '100%', display: 'flex', justifyContent: 'flex-end' }}>
                    <span className="font-mono text-muted" style={{ fontSize: '9.5px', transform: 'translateY(-10px)' }}>50%</span>
                  </div>
                  <div style={{ borderBottom: '1px solid var(--border-strong)', width: '100%', display: 'flex', justifyContent: 'flex-end' }}>
                    <span className="font-mono text-muted" style={{ fontSize: '9.5px', transform: 'translateY(-10px)' }}>0%</span>
                  </div>
                </div>

                {/* Bars */}
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: 110, padding: '0 8px', zIndex: 1, position: 'relative' }}>
                  {[
                    { label: '08:00', height: '42%', value: '42%', type: 'striped' },
                    { label: '10:00', height: '78%', value: '78%', type: 'mustard' },
                    { label: '12:00', height: '94%', value: '94%', type: 'solid', isPeak: true },
                    { label: '14:00', height: '68%', value: '68%', type: 'solid' },
                    { label: '16:00', height: '52%', value: '52%', type: 'striped' },
                    { label: '18:00', height: '36%', value: '36%', type: 'striped' },
                  ].map((bar, idx) => (
                    <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1, maxWidth: 38 }}>
                      {bar.isPeak && (
                        <div
                          style={{
                            background: 'var(--color-deep-chocolate)',
                            color: 'var(--color-mustard)',
                            fontSize: '10px',
                            fontWeight: 800,
                            padding: '2px 6px',
                            borderRadius: 6,
                            marginBottom: 2,
                            boxShadow: '0 2px 6px rgba(42, 28, 22, 0.3)',
                          }}
                        >
                          94%
                        </div>
                      )}
                      <div
                        className={bar.type === 'solid' ? 'solid-bar' : (bar.type === 'mustard' ? 'mustard-bar' : 'striped-bar')}
                        style={{
                          width: '100%',
                          height: bar.height,
                          minHeight: 12,
                          transition: 'height 400ms cubic-bezier(0.16, 1, 0.3, 1)',
                          border: bar.type === 'striped' ? '1px solid var(--border-strong)' : 'none',
                        }}
                        title={`${bar.label}: ${bar.value}`}
                      />
                      <span className="font-mono" style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>{bar.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Column 2: Priority Briefing ("Reminders" style) */}
            <div className="donezo-card flex flex-col justify-between">
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--color-mustard)', letterSpacing: '0.08em' }}>
                  PRIORITY BRIEFING
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: 8, lineHeight: 1.3 }}>
                  Ibadan North Supervisory Collation Alignment
                </div>
                <div style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginTop: 6, lineHeight: 1.5 }}>
                  Time: 02:00 PM – 04:00 PM WAT &bull; Collation Centre Room 3
                </div>
              </div>

              <div style={{ marginTop: 20 }}>
                <button
                  type="button"
                  onClick={() => {
                    if (MOCK_RESULTS.length > 0) {
                      const r = MOCK_RESULTS[0];
                      setInspectedObject({
                        type: 'result',
                        id: r.id,
                        title: `Collation Briefing • ${r.polling_unit?.name}`,
                        subtitle: `Ward 07 • Ibadan North`,
                        status: 'IN COLLATION',
                        statusType: 'review',
                        submittedAt: '10:42 AM',
                        details: {
                          session: 'Supervisory live collation check',
                          registered_agents: 42,
                          verified_forms: 38,
                        }
                      });
                    }
                  }}
                  className="donezo-btn-primary"
                  style={{ width: '100%', minHeight: 44, justifyContent: 'center' }}
                >
                  <IconFileText size={16} />
                  <span>Open Collation Session</span>
                </button>
              </div>
            </div>

            {/* Column 3: Operations Queue ("Project" list style) */}
            <div className="donezo-card flex flex-col justify-between">
              <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Operations Queue
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    High-priority triage
                  </div>
                </div>
                <span className="badge badge-neutral font-mono" style={{ fontSize: '11px', height: '24px' }}>
                  5 Active
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {[
                  { title: 'BVAS Serial Check', pu: 'PU 019 Agodi', time: '10:42 AM', dot: '#1F6B38' },
                  { title: 'Queue Surge Relief', pu: 'PU 004 Mokola', time: '10:40 AM', dot: '#C99A27' },
                  { title: 'EC8A Photo Audit', pu: 'PU 012 Bodija', time: '10:35 AM', dot: '#432D22' },
                  { title: 'Perimeter Check', pu: 'PU 081 Ona Ara', time: '10:30 AM', dot: '#9E2A2B' },
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between py-1.5" style={{ borderBottom: idx < 3 ? '1px solid var(--border-subtle)' : 'none' }}>
                    <div className="flex items-center gap-2.5">
                      <span style={{ width: 9, height: 9, borderRadius: '50%', background: item.dot, display: 'inline-block', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{item.title}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{item.pu}</div>
                      </div>
                    </div>
                    <span className="font-mono text-muted" style={{ fontSize: '11px' }}>{item.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4. ROW 3: 3-COLUMN TACTICAL BLOCK */}
          <div className="donezo-grid-3">
            {/* Column 1: Field Observer Team Collaboration */}
            <div className="donezo-card flex flex-col justify-between">
              <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Observer Collaboration
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Live field deployment &amp; sync status
                  </div>
                </div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-status-verified)' }}>
                  ● 4 Active
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                {[
                  {
                    name: 'Abayomi Balogun',
                    location: 'Ibadan North',
                    pu: 'PU 019 Agodi Gate',
                    status: 'Synced',
                    statusColor: 'var(--color-status-verified)',
                    battery: '94%',
                    avatarBg: 'rgba(201, 154, 39, 0.18)',
                    avatarColor: 'var(--color-mustard)',
                  },
                  {
                    name: 'Adenike Adeleke',
                    location: 'Ibadan SW',
                    pu: 'PU 004 Mokola Town',
                    status: 'Transmitting',
                    statusColor: 'var(--color-chocolate)',
                    battery: '78%',
                    avatarBg: 'rgba(42, 28, 22, 0.1)',
                    avatarColor: 'var(--color-chocolate)',
                  },
                  {
                    name: 'Temiloluwa Isaac',
                    location: 'Ibarapa East',
                    pu: 'PU 012 Bodija Market',
                    status: 'In Field',
                    statusColor: '#2e7d32',
                    battery: '82%',
                    avatarBg: 'rgba(46, 125, 50, 0.12)',
                    avatarColor: '#2e7d32',
                  },
                  {
                    name: 'David Oshodi',
                    location: 'Ona Ara',
                    pu: 'PU 081 Akanran Ward',
                    status: 'Transmitting',
                    statusColor: 'var(--color-status-critical)',
                    battery: '65%',
                    avatarBg: 'rgba(198, 40, 40, 0.12)',
                    avatarColor: 'var(--color-status-critical)',
                  },
                ].map((observer, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-xl transition-all"
                    style={{
                      background: 'var(--bg-surface-raised)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: '12px',
                          background: observer.avatarBg,
                          border: '1px solid var(--border-default)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '13px',
                          fontWeight: 800,
                          color: observer.avatarColor,
                          flexShrink: 0,
                          letterSpacing: '-0.02em',
                        }}
                      >
                        {observer.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {observer.name}
                        </div>
                        <div className="flex items-center gap-1.5 text-muted" style={{ fontSize: '11.5px', marginTop: 2 }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{observer.location}</span>
                          <span>•</span>
                          <span className="truncate">{observer.pu}</span>
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        minWidth: 100,
                        textAlign: 'right',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-end',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <div className="flex items-center gap-1.5" style={{ fontSize: '12.5px', fontWeight: 700, color: observer.statusColor }}>
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: observer.statusColor,
                            display: 'inline-block',
                          }}
                        />
                        <span>{observer.status}</span>
                      </div>
                      <div className="font-mono text-muted" style={{ fontSize: '11px', marginTop: 2 }}>
                        {observer.battery}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: Enhanced High-Visibility Election Progress Meter Gauge */}
            <div className="donezo-card flex flex-col justify-between">
              <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Election Progress Meter
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Oyo 2027 collation status
                  </div>
                </div>
                <span className="badge badge-mustard font-mono" style={{ fontSize: '11px', height: '24px' }}>
                  82.4% Done
                </span>
              </div>

              {/* High-visibility circular meter with clear lines & layered arcs */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '10px 0', position: 'relative' }}>
                <svg width="220" height="120" viewBox="0 0 220 120" style={{ overflow: 'visible' }}>
                  {/* Background Track Arc (Deep Contrast) */}
                  <path
                    d="M 25 110 A 85 85 0 0 1 195 110"
                    fill="none"
                    stroke="var(--border-strong)"
                    strokeWidth="16"
                    strokeLinecap="round"
                  />
                  {/* Inner Track Guideline */}
                  <path
                    d="M 38 110 A 72 72 0 0 1 182 110"
                    fill="none"
                    stroke="var(--border-subtle)"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  {/* Active Progress Arc (Deep Chocolate) */}
                  <path
                    d="M 25 110 A 85 85 0 0 1 178 50"
                    fill="none"
                    stroke="var(--color-deep-chocolate)"
                    strokeWidth="16"
                    strokeLinecap="round"
                    style={{ filter: 'drop-shadow(0 2px 6px rgba(42, 28, 22, 0.25))' }}
                  />
                  {/* In-Review Arc Segment (Mustard Accent) */}
                  <path
                    d="M 178 50 A 85 85 0 0 1 188 74"
                    fill="none"
                    stroke="var(--color-mustard)"
                    strokeWidth="16"
                    strokeLinecap="round"
                  />
                  {/* Center needle pivot point indicator */}
                  <circle cx="110" cy="110" r="6" fill="var(--color-deep-chocolate)" stroke="#FAF8F2" strokeWidth="2" />
                </svg>

                <div style={{ marginTop: -50, textAlign: 'center' }}>
                  <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1, letterSpacing: '-0.03em' }}>
                    82.4%
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-warm-brown)', marginTop: 4 }}>
                    5,265 / 6,390 PUs Certified
                  </div>
                </div>
              </div>

              {/* Clear High-Contrast Legend */}
              <div 
                className="flex items-center justify-between" 
                style={{ 
                  fontSize: '11.5px', 
                  fontWeight: 600, 
                  borderTop: '1px solid var(--border-default)', 
                  paddingTop: 10,
                  marginTop: 4,
                  background: 'var(--bg-surface-raised)',
                  borderRadius: 10,
                  padding: '8px 12px'
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--color-deep-chocolate)' }} />
                  <span style={{ color: 'var(--text-primary)' }}>Certified (74%)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--color-mustard)' }} />
                  <span style={{ color: 'var(--text-primary)' }}>In Review (8.4%)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--border-strong)' }} />
                  <span style={{ color: 'var(--text-secondary)' }}>Pending (17.6%)</span>
                </div>
              </div>
            </div>

            {/* Column 3: Live Sync Telemetry & Clock ("Time Tracker") */}
            <div
              className="donezo-hero-card flex flex-col justify-between"
              style={{
                background: 'linear-gradient(135deg, #150D09 0%, #2A1C16 100%)',
                minHeight: 230,
              }}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="live-dot" style={{ width: 7, height: 7, background: 'var(--color-status-verified)' }} />
                    <span style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--color-muted-mustard)', letterSpacing: '0.08em' }}>
                      OPERATIONS TELEMETRY
                    </span>
                  </div>
                  <span className="badge badge-verified" style={{ fontSize: '10px', height: '20px', padding: '0 8px' }}>
                    {isForceSyncing ? 'SYNCING...' : '● LIVE SOCKET'}
                  </span>
                </div>

                {/* Live Ticking Time */}
                <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#FAF8F2', fontFamily: 'var(--font-mono)', margin: '12px 0 4px 0', letterSpacing: '0.02em', lineHeight: 1 }}>
                  {telemetryTime || '08:42:08'} <span style={{ fontSize: '14px', color: 'var(--color-muted-mustard)' }}>WAT</span>
                </div>
                
                {/* Dynamic Telemetry Stats */}
                <div className="flex items-center gap-3 font-mono" style={{ fontSize: '11px', color: '#B8AFA6', marginTop: 10, flexWrap: 'wrap' }}>
                  <div className="flex items-center gap-1">
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-status-verified)' }} />
                    <span>Ping: <strong style={{ color: '#FAF8F2' }}>{pingMs}ms</strong></span>
                  </div>
                  <span>•</span>
                  <div>
                    Packets: <strong style={{ color: '#FAF8F2' }}>{packetsReceived.toLocaleString()}</strong>
                  </div>
                  <span>•</span>
                  <div style={{ color: 'var(--color-muted-mustard)' }}>
                    AES-256
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 18 }}>
                <button
                  type="button"
                  className="btn btn-mustard"
                  style={{ width: '100%', minHeight: 40, fontSize: '13px', fontWeight: 700, gap: 8 }}
                  disabled={isForceSyncing}
                  onClick={() => {
                    setIsForceSyncing(true);
                    setTimeout(() => {
                      setIsForceSyncing(false);
                      setPacketsReceived(prev => prev + 124);
                    }, 800);
                  }}
                >
                  <IconRefresh size={14} className={isForceSyncing ? 'animate-spin' : ''} />
                  <span>{isForceSyncing ? 'Synchronizing with Ledger...' : 'Force Sync 33 LGAs'}</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 5. SIDE INSPECTION DRAWER */}
      <InspectionDrawer
        object={inspectedObject}
        onClose={() => setInspectedObject(null)}
      />
    </div>
  );
}
