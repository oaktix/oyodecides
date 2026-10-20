'use client';

import React, { useEffect } from 'react';
import { UserRole } from '@/types';
import { useTheme } from '@/contexts/ThemeContext';
import { useConnectivity } from '@/contexts/ConnectivityContext';
import {
  IconBarChart2,
  IconMapPin,
  IconUsers,
  IconFileText,
  IconAlertTriangle,
  IconEye,
  IconMessageSquare,
  IconSettings,
  IconShield,
  IconX,
  IconCheckCircle,
  IconDatabase,
  IconLayers,
  IconSearch,
  IconSun,
  IconMoon,
} from './Icons';

import { OYO_LGAS } from '@/data/oyo-data';

export type MainTab =
  | 'overview'
  | 'situation-room'
  | 'map'
  | 'lga-desks'
  | 'agents'
  | 'reports'
  | 'incidents'
  | 'results'
  | 'verification'
  | 'reviewer-desk'
  | 'discrepancies'
  | 'messages'
  | 'analytics'
  | 'audit'
  | 'settings'
  | 'admin'
  | 'supervisor'
  | 'evidence'
  | 'public-portal'
  | 'field-agent';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: MainTab) => void;
  currentRole: UserRole;
  onRoleChange?: (role: UserRole) => void;
  assignedLgaId?: string;
  assignedLgaName?: string;
  activeIncidentsCount?: number;
  pendingReviewCount?: number;
  isOpen?: boolean;
  onClose?: () => void;
  isCollapsedDesktop?: boolean;
  onToggleCollapseDesktop?: () => void;
  onOpenSearch?: () => void;
}

interface NavItem {
  id: MainTab;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;
  badge?: string | null;
  badgeType?: 'verified' | 'critical' | 'review' | 'neutral' | 'mustard';
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export function Sidebar({
  activeTab,
  onTabChange,
  currentRole,
  onRoleChange,
  assignedLgaId = 'lga-ibadan-north',
  assignedLgaName,
  activeIncidentsCount = 14,
  pendingReviewCount = 4,
  isOpen = false,
  onClose,
  isCollapsedDesktop = false,
  onToggleCollapseDesktop,
  onOpenSearch,
}: SidebarProps) {
  const { theme, toggleTheme } = useTheme();
  const { isOnline } = useConnectivity();
  const isAllLgas = assignedLgaId === 'all' || assignedLgaId === 'STATEWIDE';
  const lga = OYO_LGAS.find((item) => item.id === assignedLgaId);
  const activeLgaName = assignedLgaName || (isAllLgas ? 'All LGAs' : (lga?.name || 'Ibadan North'));

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isOpen && onClose) onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Role-gated capabilities
  const getNavSections = (): NavSection[] => {
    switch (currentRole) {
      case 'FIELD_AGENT':
        return [
          {
            title: 'POLLING UNIT CONSOLE',
            items: [
              { id: 'field-agent', label: 'My Polling Unit', icon: IconShield, badge: 'Agent', badgeType: 'mustard' },
              { id: 'incidents', label: 'Report Incident / SOS', icon: IconAlertTriangle, badge: 'SOS', badgeType: 'critical' },
            ],
          },
        ];

      case 'SUPERVISOR':
        return [
          {
            title: `FIELD SUPERVISION (${activeLgaName.toUpperCase()})`,
            items: [
              { id: 'lga-desks', label: `My Desk (${activeLgaName})`, icon: IconMapPin, badge: 'Scoped', badgeType: 'verified' },
              { id: 'supervisor', label: 'Field Team Roster', icon: IconUsers, badge: '4', badgeType: 'mustard' },
              { id: 'incidents', label: `${activeLgaName} Incidents`, icon: IconAlertTriangle, badge: activeIncidentsCount > 0 ? `${activeIncidentsCount}` : null, badgeType: 'critical' },
              { id: 'situation-room', label: 'Sector Overview', icon: IconBarChart2 },
            ],
          },
        ];

      case 'REVIEWER':
        return [
          {
            title: `AUDIT & VERIFICATION (${activeLgaName.toUpperCase()})`,
            items: [
              { id: 'reviewer-desk', label: `Audit Queue (${activeLgaName})`, icon: IconEye, badge: pendingReviewCount > 0 ? `${pendingReviewCount}` : null, badgeType: 'review' },
              { id: 'discrepancies', label: 'Discrepancy Workspace', icon: IconAlertTriangle, badge: '2', badgeType: 'critical' },
              { id: 'lga-desks', label: `Assigned LGA Desk (${activeLgaName})`, icon: IconMapPin, badge: 'Scoped', badgeType: 'verified' },
              { id: 'evidence', label: 'Certified Returns', icon: IconFileText },
              { id: 'situation-room', label: 'Command Matrix', icon: IconBarChart2 },
            ],
          },
        ];

      case 'SUPER_ADMIN':
        return [
          {
            title: 'GOVERNANCE & SYSTEM',
            items: [
              { id: 'admin', label: 'System Master Data & CMS', icon: IconSettings, badge: 'Full', badgeType: 'mustard' },
              { id: 'reviewer-desk', label: 'Review Queue', icon: IconEye, badge: pendingReviewCount > 0 ? `${pendingReviewCount}` : null, badgeType: 'review' },
              { id: 'lga-desks', label: 'Local Governments', icon: IconMapPin, badge: '33', badgeType: 'neutral' },
              { id: 'incidents', label: 'Incidents Stream', icon: IconAlertTriangle, badge: activeIncidentsCount > 0 ? `${activeIncidentsCount}` : null, badgeType: 'critical' },
              { id: 'situation-room', label: 'Statewide Matrix', icon: IconBarChart2 },
            ],
          },
        ];

      case 'OWNER':
      default:
        return [
          {
            title: 'COMMAND CENTER',
            items: [
              { id: 'situation-room', label: 'Home / Statewide Matrix', icon: IconBarChart2 },
              { id: 'map', label: 'Spatial Cartography', icon: IconMapPin },
              { id: 'lga-desks', label: 'Local Government Desks', icon: IconMapPin, badge: '33 LGAs', badgeType: 'neutral' },
              { id: 'reviewer-desk', label: 'Reviewer Queue', icon: IconEye, badge: pendingReviewCount > 0 ? `${pendingReviewCount}` : null, badgeType: 'review' },
              { id: 'discrepancies', label: 'Discrepancy Workspace', icon: IconAlertTriangle, badge: 'Active', badgeType: 'critical' },
              { id: 'admin', label: 'System Admin Console', icon: IconSettings, badge: 'Master', badgeType: 'mustard' },
            ],
          },
          {
            title: 'FIELD OPERATIONS',
            items: [
              { id: 'agents', label: 'PU Observer Roster', icon: IconUsers, badge: '6,104', badgeType: 'neutral' },
              { id: 'incidents', label: 'Priority Incidents / SOS', icon: IconAlertTriangle, badge: activeIncidentsCount > 0 ? `${activeIncidentsCount}` : null, badgeType: 'critical' },
              { id: 'supervisor', label: 'Supervisor Desk', icon: IconUsers },
              { id: 'field-agent', label: 'PU Field Agent App', icon: IconShield },
            ],
          },
          {
            title: 'INTELLIGENCE & AUDIT',
            items: [
              { id: 'reports', label: 'Collation Intelligence', icon: IconFileText },
              { id: 'evidence', label: 'Form EC8A Evidence Ledger', icon: IconFileText, badge: 'Immutable', badgeType: 'verified' },
              { id: 'audit', label: 'Electoral Forensic Log', icon: IconDatabase },
            ],
          },
        ];
    }
  };

  const navSections = getNavSections();

  return (
    <>
      {/* Off-canvas mobile Backdrop */}
      {isOpen && (
        <div
          className="drawer-overlay hide-desktop"
          onClick={onClose}
          style={{ zIndex: 240 }}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${isOpen ? 'sidebar-open' : ''} ${isCollapsedDesktop ? 'sidebar-collapsed-desktop' : ''}`}
        aria-label="Operational Navigation"
      >
        {/* Brand Header */}
        <div className="sidebar-header">
          <div className="flex items-center gap-3">
            <div className="brand-mark" style={{ width: 32, height: 32, fontSize: '12px' }}>
              OY
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#FAF8F2', letterSpacing: '0.04em', lineHeight: 1.1 }}>
                OYO OPERATIONS HUB
              </div>
              <div style={{ fontSize: '10px', color: '#8C7F75', letterSpacing: '0.02em', marginTop: 2 }}>
                Election Ops 2027
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Desktop Collapse Toggle */}
            {onToggleCollapseDesktop && (
              <button
                type="button"
                onClick={onToggleCollapseDesktop}
                className="btn btn-ghost btn-icon hide-mobile"
                aria-label="Collapse Navigation"
                title="Collapse sidebar"
                style={{
                  color: '#FAF8F2',
                  width: 32,
                  height: 32,
                  padding: 0,
                  borderRadius: 9999,
                  background: 'rgba(255,255,255,0.08)',
                }}
              >
                <span style={{ fontSize: '14px', lineHeight: 1 }}>◀</span>
              </button>
            )}

            {/* Mobile Close Drawer Button */}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="btn btn-ghost hide-desktop"
                aria-label="Close Navigation"
                style={{
                  color: '#FAF8F2',
                  height: 32,
                  padding: '0 10px',
                  borderRadius: 9999,
                  background: 'rgba(255,255,255,0.12)',
                  fontSize: '12px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <IconX size={14} />
                <span>Close</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Quick-Tools Section: Search, Persona, Theme & Connectivity (Keeps Mobile Header Untangled) */}
        <div
          className="hide-desktop"
          style={{
            padding: '12px 14px 10px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            backgroundColor: 'rgba(0, 0, 0, 0.15)',
          }}
        >
          {/* Quick Search Trigger */}
          {onOpenSearch && (
            <button
              type="button"
              onClick={() => {
                if (onClose) onClose();
                onOpenSearch();
              }}
              style={{
                width: '100%',
                height: 38,
                borderRadius: '9999px',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#DED8CE',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '0 14px',
                fontSize: '12.5px',
                cursor: 'pointer',
                marginBottom: 10,
              }}
            >
              <IconSearch size={14} style={{ color: 'var(--color-mustard)' }} />
              <span>Search PU, LGA, reports...</span>
            </button>
          )}

          {/* Role Switcher */}
          {onRoleChange && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#8C7F75', fontWeight: 700, marginBottom: 5 }}>
                Switch Persona
              </div>
              <select
                value={currentRole}
                onChange={(e) => {
                  onRoleChange(e.target.value as UserRole);
                }}
                style={{
                  width: '100%',
                  height: 36,
                  borderRadius: '8px',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#FAF8F2',
                  fontSize: '12px',
                  fontWeight: 600,
                  padding: '0 8px',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="OWNER" style={{ background: '#2A1C16', color: '#FAF8F2' }}>Situation Room (Engr. Taiwo Adeleke)</option>
                <option value="REVIEWER" style={{ background: '#2A1C16', color: '#FAF8F2' }}>Reviewer Desk (Dr. Kehinde Ojo)</option>
                <option value="SUPERVISOR" style={{ background: '#2A1C16', color: '#FAF8F2' }}>Supervisor Desk (Mrs. Folake Adesina)</option>
                <option value="FIELD_AGENT" style={{ background: '#2A1C16', color: '#FAF8F2' }}>Field Agent (Abayomi Balogun)</option>
                <option value="SUPER_ADMIN" style={{ background: '#2A1C16', color: '#FAF8F2' }}>System Admin (Olufunke Williams)</option>
              </select>
            </div>
          )}

          {/* Quick System Tools: Online Status & Theme Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 4 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '11px', color: isOnline ? '#4ADE80' : '#F87171', fontWeight: 600 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: isOnline ? '#4ADE80' : '#F87171' }} />
              <span>{isOnline ? 'Network Live' : 'Offline Mode'}</span>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                height: 28,
                padding: '0 10px',
                borderRadius: 9999,
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#FAF8F2',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {theme === 'light' ? <IconMoon size={12} /> : <IconSun size={12} />}
              <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
            </button>
          </div>
        </div>

        {/* Navigation Sections */}
        <nav className="sidebar-nav">
          {navSections.map((sec, idx) => (
            <div key={idx} className="sidebar-section">
              <div className="sidebar-section-label">
                {sec.title}
              </div>

              <div className="flex flex-col gap-0.5">
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  const isSelected =
                    activeTab === item.id ||
                    (item.id === 'situation-room' && activeTab === 'overview') ||
                    (item.id === 'reviewer-desk' && (activeTab === 'verification' || activeTab === 'results')) ||
                    (item.id === 'evidence' && activeTab === 'public-portal');

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onTabChange(item.id);
                        if (onClose) onClose();
                      }}
                      className={`sidebar-link ${isSelected ? 'sidebar-link-active' : ''}`}
                    >
                      <Icon size={20} style={{ color: isSelected ? 'var(--color-mustard)' : 'currentColor', opacity: isSelected ? 1 : 0.85, flexShrink: 0 }} />
                      <span style={{ flex: 1, textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.label}
                      </span>
                      {item.badge && (
                        <span
                          className={`badge badge-${item.badgeType || 'neutral'}`}
                          style={{
                            fontSize: '11px',
                            height: '22px',
                            padding: '0 8px',
                            fontWeight: 700,
                            borderRadius: 9999,
                            border: 'none',
                          }}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Role Capability Context Badge */}
        <div style={{ padding: '10px 14px', marginTop: 'auto' }}>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div className="flex items-center justify-between">
              <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#8C7F75', fontWeight: 700 }}>
                Role Tier
              </span>
              <span
                className="font-mono"
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 9999,
                  backgroundColor: 'rgba(201, 154, 39, 0.15)',
                  color: 'var(--color-mustard)',
                  border: '1px solid rgba(201, 154, 39, 0.3)',
                }}
              >
                {currentRole}
              </span>
            </div>
            <div style={{ fontSize: '11px', color: '#FAF8F2', fontWeight: 600 }}>
              {currentRole === 'FIELD_AGENT' && 'PU Field Observation Terminal'}
              {currentRole === 'SUPERVISOR' && `Sector Supervision: ${activeLgaName}`}
              {currentRole === 'REVIEWER' && `Audit Desk: ${activeLgaName}`}
              {currentRole === 'SUPER_ADMIN' && 'Governance & Administration'}
              {currentRole === 'OWNER' && 'Executive Command Center'}
            </div>
            {(currentRole === 'SUPERVISOR' || currentRole === 'REVIEWER') && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 8px',
                  borderRadius: 6,
                  backgroundColor: 'rgba(5, 177, 105, 0.15)',
                  border: '1px solid rgba(5, 177, 105, 0.3)',
                  fontSize: '10px',
                  fontWeight: 700,
                  color: '#4ADE80',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#4ADE80' }} />
                <span>Assigned LGA: {activeLgaName}</span>
              </div>
            )}
            <div style={{ fontSize: '10.5px', color: '#8C7F75', lineHeight: 1.35 }}>
              {currentRole === 'FIELD_AGENT' && 'Gated to Form EC8A submission, station check-in and priority SOS.'}
              {currentRole === 'SUPERVISOR' && `Strictly scoped to ${activeLgaName}. Other LGAs are isolated.`}
              {currentRole === 'REVIEWER' && `Strictly scoped to ${activeLgaName} results and audit queues.`}
              {currentRole === 'SUPER_ADMIN' && 'Full system master data, CMS management, review queues and logs.'}
              {currentRole === 'OWNER' && 'Authorized for statewide operations, 33 LGAs desks and strategic intelligence.'}
            </div>
          </div>
        </div>

        {/* Bottom Station Telemetry */}
        <div
          style={{
            padding: '12px 16px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            fontSize: '11px',
            color: '#8C7F75',
            background: 'rgba(0, 0, 0, 0.15)',
          }}
        >
          <div className="flex items-center justify-between">
            <span>Terminal ID:</span>
            <span className="font-mono text-white" style={{ fontSize: '10px' }}>HUB-IB-04</span>
          </div>
          <div className="flex items-center justify-between" style={{ marginTop: 3 }}>
            <span>Channel:</span>
            <span className="font-mono" style={{ color: 'var(--color-mustard)', fontSize: '10px' }}>ENCRYPTED-AES</span>
          </div>
        </div>
      </aside>
    </>
  );
}
