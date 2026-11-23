'use client';

import React, { useState, useEffect, useRef } from 'react';
import { UserRole, DemoAccount } from '@/types';
import { DEMO_ACCOUNTS } from '@/data/oyo-data';
import { DemoAccountModal } from './DemoAccountModal';
import { useTheme } from '@/contexts/ThemeContext';
import { useConnectivity } from '@/contexts/ConnectivityContext';
import {
  IconWifi,
  IconWifiOff,
  IconRefresh,
  IconSun,
  IconMoon,
  IconShield,
  IconUsers,
  IconEye,
  IconBarChart2,
  IconSettings,
  IconFileText,
  IconChevronDown,
  IconCheck,
  IconSearch,
  IconLock
} from './Icons';

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  activeViewTitle?: string;
  onToggleSidebar?: () => void;
  onOpenSearch?: () => void;
  onSignOut?: () => void;
}

export function Header({
  currentRole,
  onRoleChange,
  activeViewTitle,
  onToggleSidebar,
  onOpenSearch,
  onSignOut,
}: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { isOnline, isSyncing, pendingCount, syncNow } = useConnectivity();
  const [liveTime, setLiveTime] = useState<string>('');
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [textSize, setTextSize] = useState<'normal' | 'large' | 'xlarge'>('normal');

  // Restore & apply preferred text size (helps older readers)
  useEffect(() => {
    const saved = localStorage.getItem('oyo-text-size') as typeof textSize | null;
    if (saved) setTextSize(saved);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.textSize = textSize;
    localStorage.setItem('oyo-text-size', textSize);
  }, [textSize]);

  // Live West Africa Time (WAT = UTC+1) with instant hydration & interval
  useEffect(() => {
    const updateTime = () => {
      try {
        const now = new Date();
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Africa/Lagos',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(now);
        setLiveTime(`${formatted} WAT`);
      } catch (e) {
        const now = new Date();
        setLiveTime(`${now.toLocaleTimeString([], { hour12: false })} WAT`);
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsRoleDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [isCapabilitiesModalOpen, setIsCapabilitiesModalOpen] = useState(false);

  const rolesConfig: Array<{
    role: UserRole;
    label: string;
    description: string;
    personaName: string;
    jurisdiction: string;
    icon: React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;
  }> = [
    { role: 'OWNER', label: 'Situation Room', description: 'Statewide command & central matrix', personaName: 'Engr. Taiwo Adeleke', jurisdiction: 'Statewide 33 LGAs', icon: IconBarChart2 },
    { role: 'REVIEWER', label: 'Reviewer Desk', description: 'Form EC8A result audit & certification', personaName: 'Dr. Kehinde Ojo', jurisdiction: 'Central Verification Desk', icon: IconEye },
    { role: 'SUPERVISOR', label: 'Supervisor Desk', description: 'Collation supervision & incidents triage', personaName: 'Mrs. Folake Adesina', jurisdiction: 'Ibadan North LGA (12 Wards)', icon: IconUsers },
    { role: 'SUPER_ADMIN', label: 'System Admin', description: 'Governance, audit & configuration', personaName: 'Olufunke Williams', jurisdiction: 'Security & Electoral Governance', icon: IconSettings },
  ];

  const currentRoleObj = rolesConfig.find((r) => r.role === currentRole) || rolesConfig[0];
  const CurrentIcon = currentRoleObj.icon;
  const currentAccount = DEMO_ACCOUNTS.find((a) => a.role === currentRole) || DEMO_ACCOUNTS[0];

  return (
    <header className="topbar">
      {/* ============================================================
          1. MOBILE HEADER BAR (< 769px)
          - Left: Hamburger toggle opening Side Menu drawer
          - Center: Centered product title, prominent & clear
          - Right: Symmetrically balanced role pill (opens side menu)
          - ZERO horizontal overflow: all sprawling controls moved to Side Menu
         ============================================================ */}
      <div
        className="hide-desktop"
        style={{
          display: 'grid',
          gridTemplateColumns: '38px 1fr 38px',
          alignItems: 'center',
          width: '100%',
        }}
      >
        {/* Left: Open Side Menu Drawer */}
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Open Side Menu Navigation Drawer"
          title="Open Side Menu Drawer"
          style={{
            width: 38,
            height: 38,
            padding: 0,
            borderRadius: 9999,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg-surface, #FFFFFF)',
            border: '1px solid var(--border-default, #ECE6DC)',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(42, 28, 22, 0.06)',
          }}
        >
          <span style={{ fontSize: '18px', lineHeight: 1, color: 'var(--text-primary)' }}>☰</span>
        </button>

        {/* Center: Prominent Centered Product Title */}
        <div
          style={{
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 0,
            padding: '0 6px',
          }}
        >
          <span
            style={{
              fontSize: '15.5px',
              fontWeight: 800,
              color: 'var(--text-primary)',
              letterSpacing: '-0.02em',
              lineHeight: 1.15,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '100%',
            }}
          >
            Oyo Election Intelligence
          </span>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              color: 'var(--color-status-verified)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              marginTop: 2,
            }}
          >
            <span className="live-dot" style={{ width: 5, height: 5 }} />
            <span>{currentRoleObj.label} · 2027</span>
          </span>
        </div>

        {/* Right: Symmetrically Balanced Role Pill (opens side menu drawer) */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={`Open Side Menu (${currentRoleObj.label})`}
            title={`Active role: ${currentRoleObj.label} (Tap to open side menu)`}
            style={{
              width: 38,
              height: 38,
              padding: 0,
              borderRadius: 9999,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--bg-surface, #FFFFFF)',
              border: '1px solid var(--border-default, #ECE6DC)',
              cursor: 'pointer',
              position: 'relative',
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.06)',
            }}
          >
            <CurrentIcon size={16} style={{ color: 'var(--color-mustard)' }} />
            <span
              style={{
                position: 'absolute',
                top: 4,
                right: 4,
                width: 6,
                height: 6,
                borderRadius: '50%',
                backgroundColor: 'var(--color-status-verified)',
              }}
            />
          </button>
        </div>
      </div>

      {/* ============================================================
          2. DESKTOP HEADER BAR (>= 769px)
          - Left: Platform identity & collapse toggle
          - Right: Global Search, WAT Clock, Connectivity, Text Size, Theme & Persona Selector
         ============================================================ */}
      <div
        className="hide-mobile"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          gap: 16,
        }}
      >
        {/* Left: Purity UI Breadcrumbs & Active Title */}
        <div className="flex items-center gap-3">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="btn btn-secondary btn-icon"
              aria-label="Toggle Navigation Menu"
              title="Toggle Navigation Menu"
              style={{
                width: 38,
                height: 38,
                padding: 0,
                borderRadius: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                background: '#FFFFFF',
                border: '1px solid #ECE6DC',
                cursor: 'pointer',
                boxShadow: '0 2px 4px rgba(42, 28, 22, 0.04)',
              }}
            >
              <span style={{ fontSize: '16px', lineHeight: 1, color: 'var(--text-primary)' }}>☰</span>
            </button>
          )}

          <div className="flex flex-col">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '11.5px', color: 'var(--text-muted, #8C8278)', marginBottom: 1 }}>
              <span>Pages</span>
              <span style={{ fontSize: '10px' }}>/</span>
              <span style={{ color: 'var(--text-secondary, #5A534D)', fontWeight: 600 }}>{activeViewTitle || 'Command Matrix'}</span>
            </div>
            <h2 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              {activeViewTitle || 'Situation Room Overview'}
            </h2>
          </div>
        </div>

        {/* Right: Global Search, Telemetry, Persona Switcher */}
        <div className="flex items-center gap-2">
          {/* Public Portal Link */}
          <a
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 40,
              padding: '0 14px',
              borderRadius: 'var(--radius-purity-pill, 15px)',
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              fontSize: '12px',
              fontWeight: 650,
              color: 'var(--color-primary, #2A1C16)',
              textDecoration: 'none',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            &larr; Public Results
          </a>

          {/* Global Search Button (Cmd + K) */}
          <button
            type="button"
            onClick={onOpenSearch}
            className="btn btn-secondary"
            style={{
              height: 40,
              padding: '0 8px 0 14px',
              gap: 10,
              fontSize: '12.5px',
              fontWeight: 500,
              color: 'var(--text-secondary)',
              minWidth: 220,
              justifyContent: 'flex-start',
              borderRadius: 'var(--radius-purity-pill, 15px)',
              border: '1px solid #ECE6DC',
              backgroundColor: '#FFFFFF',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            <IconSearch size={14} style={{ color: 'var(--text-muted)' }} />
            <span>Search PU, LGA, reports…</span>
            <span className="badge badge-neutral font-mono" style={{ fontSize: '10px', height: '22px', padding: '0 8px', marginLeft: 'auto' }}>
              Ctrl K
            </span>
          </button>

          {/* Dedicated Live WAT Clock Pill */}
          <div
            className="flex items-center gap-1.5"
            style={{
              height: 40,
              padding: '0 14px',
              background: '#FFFFFF',
              border: '1px solid #ECE6DC',
              borderRadius: 'var(--radius-purity-pill, 15px)',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            <span className="live-dot" style={{ background: 'var(--color-status-verified)' }} />
            <span className="font-mono" style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.02em' }}>
              {liveTime || 'Live WAT'}
            </span>
          </div>

          {/* Connectivity Status Indicator */}
          <div
            className="icon-pill"
            title={isOnline ? 'Online (Real-time syncing enabled)' : 'Offline (Changes cached locally)'}
            style={{
              width: 44,
              height: 44,
              background: isOnline ? 'var(--color-status-verified-bg)' : 'var(--color-status-critical-bg)',
              borderColor: isOnline ? 'var(--color-status-verified-border)' : 'var(--color-status-critical-border)',
            }}
          >
            {isOnline ? (
              <IconWifi size={16} style={{ color: 'var(--color-status-verified)' }} />
            ) : (
              <IconWifiOff size={16} style={{ color: 'var(--color-status-critical)' }} />
            )}
          </div>

          {/* Text size control */}
          <div className="text-size-group" role="group" aria-label="Text size">
            <span className="text-size-label">Text size</span>
            {([
              ['normal', 'A', 'Normal text'],
              ['large', 'A+', 'Larger text'],
              ['xlarge', 'A++', 'Largest text'],
            ] as const).map(([value, label, aria]) => (
              <button
                key={value}
                id={`text-size-${value}`}
                type="button"
                aria-label={aria}
                aria-pressed={textSize === value}
                className={textSize === value ? 'active' : ''}
                onClick={() => setTextSize(value)}
              >
                {label}
              </button>
            ))}
          </div>


          {/* Persona Dropdown Selector */}
          <div ref={dropdownRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
              className="btn btn-live"
              style={{
                height: 44,
                gap: 8,
                padding: '0 14px',
                fontSize: '12.5px',
                fontWeight: 700,
              }}
            >
              <span className="live-dot" />
              <CurrentIcon size={14} style={{ color: 'var(--color-mustard)' }} />
              <span>
                {currentRoleObj.personaName.split(' ')[0]} ({currentRoleObj.label})
              </span>
              <IconChevronDown
                size={12}
                style={{
                  opacity: 0.7,
                  transform: isRoleDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform var(--transition-fast)',
                }}
              />
            </button>

            {isRoleDropdownOpen && (
              <div
                className="card animate-fade-in"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  width: 'min(320px, calc(100vw - 24px))',
                  maxWidth: 'calc(100vw - 24px)',
                  zIndex: 220,
                  boxShadow: 'var(--shadow-overlay)',
                  padding: '6px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <div style={{ padding: '8px 10px 8px 10px', borderBottom: '1px solid var(--border-subtle)', marginBottom: 4 }}>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 800 }}>
                    Active Demo Account (No RLS Gating)
                  </span>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Switch demo persona with differentiated capabilities
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  {rolesConfig.map((r) => {
                    const Icon = r.icon;
                    const isSelected = currentRole === r.role;
                    return (
                      <button
                        key={r.role}
                        type="button"
                        onClick={() => {
                          onRoleChange(r.role);
                          setIsRoleDropdownOpen(false);
                        }}
                        className="btn btn-ghost"
                        style={{
                          width: '100%',
                          justifyContent: 'flex-start',
                          padding: '8px 10px',
                          height: 'auto',
                          background: isSelected ? 'var(--color-warm-surface)' : 'transparent',
                          borderRadius: 'var(--radius-sm)',
                          textAlign: 'left',
                        }}
                      >
                        <div className="flex items-center gap-2.5 w-full">
                          <Icon size={16} style={{ color: isSelected ? 'var(--color-mustard)' : 'var(--color-chocolate)', flexShrink: 0 }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '12.5px', fontWeight: isSelected ? 800 : 600, color: 'var(--text-primary)' }}>
                              {r.personaName}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--color-warm-brown)', fontWeight: 600 }}>
                              {r.label} • {r.jurisdiction}
                            </div>
                          </div>
                          {isSelected && <IconCheck size={14} style={{ color: 'var(--color-mustard)' }} />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Action to view capabilities breakdown */}
                <div style={{ padding: '8px 6px 4px 6px', borderTop: '1px solid var(--border-subtle)', marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRoleDropdownOpen(false);
                      setIsCapabilitiesModalOpen(true);
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%', fontSize: '11.5px', fontWeight: 700, justifyContent: 'center' }}
                  >
                    <IconShield size={13} style={{ color: 'var(--color-mustard)' }} />
                    <span>Compare All 5 Role Capabilities</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sign Out Button */}
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              style={{
                height: 40,
                padding: '0 14px',
                fontSize: '12px',
                fontWeight: 650,
                color: 'var(--text-secondary, #5A534D)',
                borderRadius: 'var(--radius-purity-pill, 15px)',
                border: '1px solid #ECE6DC',
                backgroundColor: '#FFFFFF',
                boxShadow: 'var(--shadow-purity-card)',
                cursor: 'pointer',
              }}
            >
              Sign Out
            </button>
          )}
        </div>
      </div>

      {/* Differentiated Capabilities Matrix Modal */}
      <DemoAccountModal
        isOpen={isCapabilitiesModalOpen}
        onClose={() => setIsCapabilitiesModalOpen(false)}
        currentRole={currentRole}
        onSelectAccount={(account) => onRoleChange(account.role)}
      />
    </header>
  );
}
