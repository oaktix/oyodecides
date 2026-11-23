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
  IconClock,
} from './Icons';

import { OYO_LGAS } from '@/data/oyo-data';

export type MainTab =
  | 'overview'
  | 'situation-room'
  | 'senatorial'
  | 'reps'
  | 'assembly'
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
            title: 'FIELD OBSERVER',
            items: [
              { id: 'field-agent', label: 'PU Agent Console', icon: IconFileText, badge: 'Live PU', badgeType: 'mustard' },
              { id: 'messages', label: 'Supervisor Comms', icon: IconMessageSquare },
            ],
          },
        ];

      case 'SUPERVISOR':
        return [
          {
            title: `FIELD SUPERVISION (${activeLgaName.toUpperCase()})`,
            items: [
              { id: 'supervisor', label: 'Field Team Roster', icon: IconUsers, badge: '4', badgeType: 'mustard' },
              { id: 'messages', label: 'Agent Direct Comms', icon: IconMessageSquare },
              { id: 'lga-desks', label: `My Desk (${activeLgaName})`, icon: IconMapPin, badge: 'Scoped', badgeType: 'verified' },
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
              { id: 'messages', label: 'Comms Hub', icon: IconMessageSquare },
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
              { id: 'messages', label: 'Comms Hub', icon: IconMessageSquare },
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
            title: 'ELECTION RESULTS CHANNELS',
            items: [
              { id: 'situation-room', label: 'Gubernatorial Results', icon: IconBarChart2, badge: 'EC8D', badgeType: 'mustard' },
              { id: 'senatorial', label: 'Senatorial Districts', icon: IconLayers, badge: '3 Dist', badgeType: 'neutral' },
              { id: 'reps', label: 'House of Representatives', icon: IconUsers, badge: '14 FCs', badgeType: 'neutral' },
              { id: 'assembly', label: 'State House of Assembly', icon: IconFileText, badge: '32 SCs', badgeType: 'neutral' },
            ],
          },
          {
            title: 'GEOGRAPHIC RESULTS',
            items: [
              { id: 'lga-desks', label: 'Local Government Desks', icon: IconMapPin, badge: '33 LGAs', badgeType: 'verified' },
              { id: 'map', label: 'Spatial Results Cartography', icon: IconMapPin },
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
        <div className="sidebar-header" style={{ borderBottom: '1px solid #ECE6DC', padding: '20px 18px 16px' }}>
          <div className="flex items-center gap-3">
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '10px',
                background: 'var(--color-primary, #2A1C16)',
                color: 'var(--color-mustard, #C99A27)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '13px',
                letterSpacing: '0.04em',
                boxShadow: '0 2px 6px rgba(42, 28, 22, 0.2)',
              }}
            >
              OY
            </div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-primary, #2A1C16)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                OYO OPERATIONS
              </div>
              <div style={{ fontSize: '9.5px', color: 'var(--text-secondary, #8C8278)', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 700, marginTop: 2 }}>
                Purity Sentinel 2027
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
                  color: 'var(--text-secondary)',
                  width: 30,
                  height: 30,
                  padding: 0,
                  borderRadius: 9999,
                  background: 'rgba(42, 28, 22, 0.05)',
                }}
              >
                <span style={{ fontSize: '13px', lineHeight: 1 }}>◀</span>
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
                  color: 'var(--text-primary)',
                  height: 30,
                  padding: '0 10px',
                  borderRadius: 9999,
                  background: 'rgba(42, 28, 22, 0.08)',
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

        {/* Mobile Quick-Tools Section */}
        <div
          className="hide-desktop"
          style={{
            padding: '12px 14px 10px',
            borderBottom: '1px solid #ECE6DC',
            backgroundColor: '#FAF8F2',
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
                borderRadius: '15px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #ECE6DC',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '0 14px',
                fontSize: '12.5px',
                cursor: 'pointer',
                marginBottom: 10,
                boxShadow: 'var(--shadow-purity-card)',
              }}
            >
              <IconSearch size={14} style={{ color: 'var(--color-mustard)' }} />
              <span>Search PU, LGA, reports...</span>
            </button>
          )}

          {/* Role Switcher */}
          {onRoleChange && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: 5 }}>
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
                  borderRadius: '12px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #ECE6DC',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: 600,
                  padding: '0 8px',
                  outline: 'none',
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-purity-card)',
                }}
              >
                <option value="OWNER">Situation Room (Engr. Taiwo Adeleke)</option>
                <option value="FIELD_AGENT">PU Agent Portal (Abayomi Balogun)</option>
                <option value="REVIEWER">Reviewer Desk (Dr. Kehinde Ojo)</option>
                <option value="SUPERVISOR">Supervisor Desk (Mrs. Folake Adesina)</option>
                <option value="SUPER_ADMIN">System Admin (Olufunke Williams)</option>
              </select>
            </div>
          )}

          {/* Quick System Tools: Online Status */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 4 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '11px', color: isOnline ? '#15803D' : '#DC2626', fontWeight: 600 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: isOnline ? '#15803D' : '#DC2626' }} />
              <span>{isOnline ? 'Network Live (Sync Active)' : 'Offline Local Storage'}</span>
            </div>
          </div>
        </div>

        {/* Navigation Sections */}
        <nav className="sidebar-nav">
          {navSections.map((sec, idx) => (
            <div key={idx} className="sidebar-section">
              <div className="sidebar-section-label">
                {sec.title}
              </div>

              <div className="flex flex-col gap-1">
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
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '15px',
                        border: isSelected ? '1px solid #ECE6DC' : '1px solid transparent',
                        background: isSelected ? '#FFFFFF' : 'transparent',
                        color: isSelected ? 'var(--color-primary, #2A1C16)' : 'var(--text-secondary, #5A534D)',
                        cursor: 'pointer',
                        transition: 'all 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                        boxShadow: isSelected ? '0px 3.5px 5.5px rgba(42, 28, 22, 0.05)' : 'none',
                      }}
                    >
                      {/* Purity Icon Box */}
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '10px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: isSelected ? 'var(--color-mustard, #C99A27)' : '#FFFFFF',
                          color: isSelected ? '#2A1C16' : 'var(--color-primary, #2A1C16)',
                          border: isSelected ? 'none' : '1px solid #ECE6DC',
                          boxShadow: isSelected ? '0px 3px 8px rgba(201, 154, 39, 0.35)' : '0px 1px 3px rgba(42, 28, 22, 0.04)',
                          flexShrink: 0,
                          transition: 'all 160ms ease',
                        }}
                      >
                        <Icon size={15} />
                      </div>

                      <span style={{ flex: 1, textAlign: 'left', fontSize: '13px', fontWeight: isSelected ? 750 : 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.label}
                      </span>
                      {item.badge && (
                        <span
                          className={`badge badge-${item.badgeType || 'neutral'}`}
                          style={{
                            fontSize: '10.5px',
                            height: '20px',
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

        {/* Display Controls & Room Telemetry (Purity Style) */}
        <div style={{ padding: '12px 14px 16px', marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Display Mode Card */}
          <div
            style={{
              background: '#FAF8F2',
              border: '1px solid #ECE6DC',
              borderRadius: '16px',
              padding: '12px 14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', fontWeight: 700 }}>
                Display Board
              </div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: '10px',
                  fontWeight: 700,
                  color: '#15803D',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#15803D' }} />
                <span>LIVE SYNC</span>
              </div>
            </div>

            <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Situation Room Screen
            </div>
            <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
              Statutory Collation Matrices (Forms EC8D ⇄ EC8C ⇄ EC8B ⇄ EC8A)
            </div>

            {/* Display Contrast Status */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTop: '1px solid #ECE6DC' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>Display Mode:</span>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 9999,
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #ECE6DC',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                }}
              >
                <IconSun size={12} style={{ color: 'var(--color-mustard)' }} />
                <span>High-Contrast Light</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
