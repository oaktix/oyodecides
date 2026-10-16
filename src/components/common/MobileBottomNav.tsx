'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserRole } from '@/types';
import { MainTab } from '@/components/common/Sidebar';
import {
  IconMapPin,
  IconCheckCircle,
  IconShield,
  IconFileText,
  IconAlertTriangle,
  IconMenu,
  IconBarChart2,
  IconUsers,
  IconMessageSquare,
  IconSettings,
  IconClock,
} from '@/components/common/Icons';

export interface MobileBottomNavProps {
  currentRole?: UserRole;
  activeTab?: MainTab;
  onTabChange?: (tab: MainTab) => void;
  onOpenMenu?: () => void;
}

export function MobileBottomNav({
  currentRole,
  activeTab,
  onTabChange,
  onOpenMenu,
}: MobileBottomNavProps = {}) {
  const pathname = usePathname();

  // If in portal view with operational tabs
  if (onTabChange) {
    const getRoleItems = (): Array<{ id: MainTab; label: string; icon: any }> => {
      switch (currentRole) {
        case 'FIELD_AGENT':
          return [
            { id: 'field-agent', label: 'Workspace', icon: IconShield },
            { id: 'results', label: 'Form EC8A', icon: IconFileText },
            { id: 'incidents', label: 'Incidents', icon: IconAlertTriangle },
            { id: 'messages', label: 'Comms', icon: IconMessageSquare },
          ];
        case 'REVIEWER':
          return [
            { id: 'reviewer-desk', label: 'Audit Queue', icon: IconCheckCircle },
            { id: 'lga-desks', label: 'Assigned LGA', icon: IconMapPin },
            { id: 'discrepancies', label: 'Mismatches', icon: IconAlertTriangle },
            { id: 'incidents', label: 'Incidents', icon: IconShield },
          ];
        case 'SUPERVISOR':
          return [
            { id: 'supervisor', label: 'My Roster', icon: IconUsers },
            { id: 'lga-desks', label: 'LGA Hub', icon: IconMapPin },
            { id: 'incidents', label: 'Incidents', icon: IconAlertTriangle },
            { id: 'messages', label: 'Agent Chat', icon: IconMessageSquare },
          ];
        case 'SUPER_ADMIN':
          return [
            { id: 'admin', label: 'Admin Hub', icon: IconSettings },
            { id: 'situation-room', label: 'Matrix', icon: IconShield },
            { id: 'lga-desks', label: '33 LGAs', icon: IconMapPin },
            { id: 'incidents', label: 'Incidents', icon: IconAlertTriangle },
          ];
        case 'OWNER':
        default:
          return [
            { id: 'situation-room', label: 'Matrix', icon: IconShield },
            { id: 'lga-desks', label: '33 LGAs', icon: IconMapPin },
            { id: 'reviewer-desk', label: 'Review Feed', icon: IconCheckCircle },
            { id: 'incidents', label: 'Incidents', icon: IconAlertTriangle },
          ];
      }
    };

    const portalItems = getRoleItems();

    return (
      <nav
        className="mobile-bottom-nav"
        aria-label="Situation Room Portal Navigation"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 999,
          background: 'var(--bg-surface)',
          borderTop: '1px solid var(--border-default)',
          boxShadow: '0 -4px 20px rgba(42, 28, 22, 0.08)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          paddingBottom: 'env(safe-area-inset-bottom, 8px)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-around',
            height: 60,
            maxWidth: 600,
            margin: '0 auto',
            padding: '0 8px',
          }}
        >
          {portalItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flex: 1,
                  height: '100%',
                  minHeight: 44,
                  background: 'transparent',
                  border: 'none',
                  color: isActive ? 'var(--color-mustard)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  position: 'relative',
                  padding: 0,
                }}
              >
                {isActive && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 0,
                      width: 24,
                      height: 3,
                      borderRadius: '0 0 3px 3px',
                      background: 'var(--color-mustard)',
                    }}
                  />
                )}
                <div
                  style={{
                    width: 32,
                    height: 28,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 'var(--radius-sm)',
                    background: isActive ? 'rgba(201, 154, 39, 0.14)' : 'transparent',
                  }}
                >
                  <Icon size={18} />
                </div>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: isActive ? 700 : 500,
                    marginTop: 2,
                    letterSpacing: '-0.01em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.label}
                </span>
              </button>
            );
          })}

          {/* Menu Drawer Toggle */}
          {onOpenMenu && (
            <button
              type="button"
              onClick={onOpenMenu}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flex: 1,
                height: '100%',
                minHeight: 44,
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                position: 'relative',
                padding: 0,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <IconMenu size={18} />
              </div>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 500,
                  marginTop: 2,
                  letterSpacing: '-0.01em',
                  whiteSpace: 'nowrap',
                }}
              >
                Menu
              </span>
            </button>
          )}
        </div>
      </nav>
    );
  }

  // If in root layout and already on portal, don't duplicate
  if (pathname === '/portal') {
    return null;
  }

  // Public / Site-wide navigation items
  const publicNavItems = [
    {
      label: 'Home/Map',
      href: '/',
      icon: IconMapPin,
      isActive: pathname === '/',
    },
    {
      label: 'Live Results',
      href: '/results',
      icon: IconBarChart2,
      isActive: pathname === '/results',
    },
    {
      label: 'Situation Room',
      href: '/portal',
      icon: IconShield,
      isActive: pathname === '/portal',
    },
    {
      label: 'PU Agent',
      href: '/field-agent',
      icon: IconFileText,
      isActive: pathname === '/field-agent',
    },
    {
      label: 'Incidents',
      href: '/incidents',
      icon: IconAlertTriangle,
      isActive: pathname === '/incidents',
    },
  ];

  return (
    <nav
      className="mobile-bottom-nav"
      aria-label="Public Mobile Navigation Bar"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 999,
        background: 'var(--bg-surface)',
        borderTop: '1px solid var(--border-default)',
        boxShadow: '0 -4px 20px rgba(42, 28, 22, 0.08)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        paddingBottom: 'env(safe-area-inset-bottom, 8px)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          height: 60,
          maxWidth: 600,
          margin: '0 auto',
          padding: '0 8px',
        }}
      >
        {publicNavItems.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flex: 1,
                height: '100%',
                minHeight: 44,
                textDecoration: 'none',
                color: active ? 'var(--color-mustard)' : 'var(--text-secondary)',
                transition: 'all 0.18s ease',
                position: 'relative',
              }}
            >
              {active && (
                <span
                  style={{
                    position: 'absolute',
                    top: 0,
                    width: 24,
                    height: 3,
                    borderRadius: '0 0 3px 3px',
                    background: 'var(--color-mustard)',
                  }}
                />
              )}
              <div
                style={{
                  width: 32,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--radius-sm)',
                  background: active ? 'rgba(201, 154, 39, 0.14)' : 'transparent',
                }}
              >
                <Icon size={18} />
              </div>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: active ? 700 : 500,
                  marginTop: 2,
                  letterSpacing: '-0.01em',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
