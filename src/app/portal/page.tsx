'use client';

import React, { useState, useEffect } from 'react';
import { UserRole } from '@/types';
import { DEMO_ACCOUNTS, MOCK_USERS } from '@/data/oyo-data';
import { Header } from '@/components/common/Header';
import { Sidebar, MainTab } from '@/components/common/Sidebar';
import { MobileBottomNav } from '@/components/common/MobileBottomNav';
import { CommandSearch } from '@/components/common/CommandSearch';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { FieldAgentApp } from '@/components/field-agent/FieldAgentApp';
import { SituationRoomView } from '@/components/situation-room/SituationRoomView';
import { LGADesksView } from '@/components/lga/LGADesksView';
import { ReviewDeskView } from '@/components/reviewer/ReviewDeskView';
import { DiscrepancyWorkspaceView } from '@/components/discrepancies/DiscrepancyWorkspaceView';
import { SupervisorView } from '@/components/supervisor/SupervisorView';
import { AdminView } from '@/components/admin/AdminView';
import { IncidentsView } from '@/components/incidents/IncidentsView';
import { CommsView } from '@/components/comms/CommsView';
import { SosAlertBanner } from '@/components/common/SosAlertBanner';
import {
  IconShield,
  IconLock,
  IconKey,
  IconCheck,
  IconUsers,
  IconEye,
  IconBarChart2,
  IconAlertTriangle,
  IconSettings,
  IconChevronRight,
  IconArrowUpRight,
  IconCheckCircle,
} from '@/components/common/Icons';

export default function SituationRoomPortal() {
  const [mounted, setMounted] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentRole, setCurrentRole] = useState<UserRole>('OWNER');
  const [activeTab, setActiveTab] = useState<MainTab>('situation-room');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isCollapsedDesktop, setIsCollapsedDesktop] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Current active demo persona details
  const currentDemoAccount = DEMO_ACCOUNTS.find((a) => a.role === currentRole) || DEMO_ACCOUNTS[3];

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Navigation history stack for mobile / iPhone back button support
  const [navHistory, setNavHistory] = useState<MainTab[]>([]);

  const getDefaultTab = (role: UserRole): MainTab => {
    switch (role) {
      case 'FIELD_AGENT':
        return 'field-agent';
      case 'SUPERVISOR':
        return 'supervisor';
      case 'REVIEWER':
        return 'reviewer-desk';
      case 'SUPER_ADMIN':
        return 'admin';
      case 'OWNER':
      default:
        return 'situation-room';
    }
  };

  const getTabLabel = (tab: MainTab): string => {
    switch (tab) {
      case 'situation-room':
        return 'Command Matrix';
      case 'field-agent':
        return 'Polling Unit Console';
      case 'lga-desks':
        return '33 LGAs Desks';
      case 'supervisor':
        return 'Field Team Roster';
      case 'incidents':
        return 'Incidents Stream';
      case 'reviewer-desk':
        return 'Evidence Review Queue';
      case 'discrepancies':
        return 'Discrepancy Workspace';
      case 'evidence':
        return 'Certified Returns';
      case 'admin':
        return 'Master Data & Governance';
      default:
        return String(tab);
    }
  };

  // Handle role persona change
  const handleRoleChange = (newRole: UserRole) => {
    setCurrentRole(newRole);
    setNavHistory([]);
    setActiveTab(getDefaultTab(newRole));
  };

  const handleTabSelect = (tab: MainTab) => {
    if (tab !== activeTab) {
      setNavHistory((prev) => [...prev, activeTab]);
    }
    setActiveTab(tab);
    setIsSidebarOpen(false);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMobileBack = () => {
    if (navHistory.length > 0) {
      const prevTab = navHistory[navHistory.length - 1];
      setNavHistory((prev) => prev.slice(0, prev.length - 1));
      setActiveTab(prevTab);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const defaultTab = getDefaultTab(currentRole);
      if (activeTab !== defaultTab) {
        setActiveTab(defaultTab);
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleToggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 1024) {
      setIsSidebarOpen((prev) => !prev);
    } else {
      setIsCollapsedDesktop((prev) => !prev);
    }
  };

  const handleNavigate = (route: string) => {
    setIsSearchOpen(false);
    if (route.includes('/discrepancies')) {
      handleTabSelect('discrepancies');
    } else if (route.includes('/incidents')) {
      handleTabSelect('incidents');
    } else if (route.includes('/verification') || route.includes('/reviewer')) {
      handleTabSelect('reviewer-desk');
    } else if (route.includes('/lga-desks')) {
      handleTabSelect('lga-desks');
    } else if (route.includes('/admin')) {
      handleTabSelect('admin');
    } else if (route.includes('/supervisor')) {
      handleTabSelect('supervisor');
    } else {
      handleTabSelect('situation-room');
    }
  };

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const matchedAccount = DEMO_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === loginEmail.trim().toLowerCase()
    );

    if (matchedAccount && matchedAccount.password === loginPassword.trim()) {
      handleRoleChange(matchedAccount.role);
      setIsAuthenticated(true);
    } else {
      setLoginError('Invalid credentials. Please select one of the accredited demo accounts below.');
    }
  };

  const handleQuickLogin = (role: UserRole) => {
    const acc = DEMO_ACCOUNTS.find((a) => a.role === role);
    if (acc) {
      setLoginEmail(acc.email);
      setLoginPassword(acc.password || '');
      handleRoleChange(role);
      setIsAuthenticated(true);
      setLoginError(null);
    }
  };

  // Render view based on role and tab with strict capability boundary checks
  const renderView = () => {
    // Universal Standalone Comms View for all dashboards
    if (activeTab === 'messages') {
      const homeTab: MainTab =
        currentRole === 'FIELD_AGENT' ? 'field-agent' :
        currentRole === 'SUPERVISOR' ? 'supervisor' :
        currentRole === 'REVIEWER' ? 'reviewer-desk' :
        currentRole === 'SUPER_ADMIN' ? 'admin' : 'situation-room';
      return (
        <CommsView
          currentRole={currentRole}
          currentUserId={currentDemoAccount?.id}
          onBackToDashboard={() => setActiveTab(homeTab)}
        />
      );
    }

    // 1. Field Agent: strictly restricted to FieldAgentApp and Incidents
    if (currentRole === 'FIELD_AGENT') {
      if (activeTab === 'incidents') {
        return <IncidentsView currentRole={currentRole} assignedLgaId="lga-ibadan-north" assignedLgaName="Ibadan North" />;
      }
      const mappedTab =
        activeTab === 'results' ? 'results' :
        activeTab === 'audit' ? 'history' : 'workspace';
      return <FieldAgentApp externalTab={mappedTab} />;
    }

    // 2. Supervisor: Field supervision capabilities
    if (currentRole === 'SUPERVISOR') {
      switch (activeTab) {
        case 'supervisor':
          return <SupervisorView />;
        case 'incidents':
          return <IncidentsView currentRole={currentRole} assignedLgaId="lga-ibadan-north" assignedLgaName="Ibadan North" />;
        case 'lga-desks':
          return <LGADesksView currentRole={currentRole} assignedLgaId={currentDemoAccount?.assigned_lga_id || 'lga-ibadan-north'} />;
        case 'situation-room':
        default:
          return <SituationRoomView />;
      }
    }

    // 3. Reviewer: Audit and verification capabilities
    if (currentRole === 'REVIEWER') {
      switch (activeTab) {
        case 'reviewer-desk':
        case 'evidence':
          return <ReviewDeskView />;
        case 'lga-desks':
          return <LGADesksView currentRole={currentRole} assignedLgaId={currentDemoAccount?.assigned_lga_id || 'lga-ibadan-north'} />;
        case 'discrepancies':
          return <DiscrepancyWorkspaceView />;
        case 'situation-room':
        default:
          return <SituationRoomView />;
      }
    }

    // 4. Super Admin: Governance and administration
    if (currentRole === 'SUPER_ADMIN') {
      switch (activeTab) {
        case 'admin':
          return <AdminView />;
        case 'reviewer-desk':
          return <ReviewDeskView />;
        case 'lga-desks':
          return <LGADesksView />;
        case 'incidents':
          return <IncidentsView />;
        case 'situation-room':
        default:
          return <SituationRoomView />;
      }
    }

    // 5. Owner: Full command matrix
    switch (activeTab) {
      case 'situation-room':
        return <SituationRoomView />;
      case 'field-agent':
        return <FieldAgentApp />;
      case 'lga-desks':
        return <LGADesksView />;
      case 'supervisor':
        return <SupervisorView />;
      case 'incidents':
        return <IncidentsView />;
      case 'reviewer-desk':
      case 'evidence':
        return <ReviewDeskView />;
      case 'discrepancies':
        return <DiscrepancyWorkspaceView />;
      case 'admin':
        return <AdminView />;
      default:
        return <SituationRoomView />;
    }
  };

  if (!mounted) {
    return <div style={{ minHeight: '100vh', background: 'var(--bg-canvas)' }} />;
  }

  // ============================================================
  // A. AUTHENTICATION SCREEN IF NOT AUTHENTICATED
  // ============================================================
  if (!isAuthenticated) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'var(--bg-canvas)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px 16px',
        }}
      >
        <div style={{ width: '100%', maxWidth: 540 }}>
          {/* Top Return to Public Link */}
          <div className="flex items-center justify-between mb-4">
            <a
              href="/"
              className="flex items-center gap-2"
              style={{
                fontSize: '13px',
                fontWeight: 500,
                color: 'var(--color-primary)',
                textDecoration: 'none',
                padding: '6px 14px',
                borderRadius: 9999,
                backgroundColor: 'rgba(42, 28, 22, 0.04)',
                border: '1px solid #ECE6DC',
              }}
            >
              <span>&larr; Back to Public Results Portal</span>
            </a>
            <span
              className="font-mono"
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 12px',
                borderRadius: 9999,
                backgroundColor: 'rgba(201, 154, 39, 0.1)',
                color: 'var(--color-mustard, #C99A27)',
                border: '1px solid rgba(201, 154, 39, 0.25)',
              }}
            >
              INTERNAL OPERATIONS
            </span>
          </div>

          <div
            style={{
              padding: '36px 32px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              borderRadius: 'var(--radius-xl, 24px)',
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 12px 32px -8px rgba(42, 28, 22, 0.08)',
            }}
          >
            <div className="flex items-center gap-3 mb-5">
              <span className="brand-mark" style={{ width: 44, height: 44, fontSize: '15px', borderRadius: '12px' }}>
                OY
              </span>
              <div>
                <h1 style={{ fontSize: '1.4rem', fontWeight: 500, margin: 0, letterSpacing: '-0.025em', color: 'var(--text-primary)' }}>
                  Verification Portal &amp; Staff Access
                </h1>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '3px 0 0 0' }}>
                  Civil Society Accredited Monitoring Infrastructure · Oyo 2027
                </p>
              </div>
            </div>

            {loginError && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 14px',
                  borderRadius: 12,
                  backgroundColor: 'rgba(220, 38, 38, 0.08)',
                  border: '1px solid rgba(220, 38, 38, 0.25)',
                  color: 'var(--color-status-critical)',
                  fontSize: '12.5px',
                  marginBottom: 16,
                }}
              >
                <IconAlertTriangle size={15} />
                <span>{loginError}</span>
              </div>
            )}

            {/* Email / Password Form */}
            <form onSubmit={handleManualLogin} className="flex flex-col gap-3.5 mb-6">
              <div className="form-group">
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Accredited Staff Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. operations.hub@oyomonitor.org"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="form-input font-mono"
                  style={{ height: 44, fontSize: '13px', borderRadius: 12, border: '1px solid #ECE6DC' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Password (Supabase RLS Gated)
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="form-input font-mono"
                  style={{ height: 44, fontSize: '13px', borderRadius: 12, border: '1px solid #ECE6DC' }}
                />
              </div>

              <button
                type="submit"
                className="coinbase-pill-primary"
                style={{ height: 46, fontWeight: 500, fontSize: '14px', marginTop: 4, width: '100%', justifyContent: 'center' }}
              >
                <IconLock size={15} />
                <span>Sign In to Verification Portal</span>
              </button>
            </form>

            <div style={{ position: 'relative', textAlign: 'center', margin: '20px 0' }}>
              <div style={{ height: 1, background: '#ECE6DC', position: 'absolute', top: '50%', left: 0, right: 0 }} />
              <span
                style={{
                  position: 'relative',
                  background: '#FFFFFF',
                  padding: '0 14px',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                1-Click Quick Demo Access
              </span>
            </div>

            {/* 1-Click Persona Cards */}
            <div className="flex flex-col gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleQuickLogin(acc.role)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: 16,
                    textAlign: 'left',
                    background: '#FAF8F2',
                    border: '1px solid #ECE6DC',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--color-primary)';
                    e.currentTarget.style.backgroundColor = '#FFFFFF';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#ECE6DC';
                    e.currentTarget.style.backgroundColor = '#FAF8F2';
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div className="flex items-center gap-2">
                      <span style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                        {acc.name}
                      </span>
                      <span
                        className="font-mono"
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 9999,
                          backgroundColor: '#ECE6DC',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {acc.role}
                      </span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 3 }}>
                      {acc.jurisdiction}
                    </div>
                    <div className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 3 }}>
                      Password: <strong style={{ color: 'var(--text-primary)' }}>{acc.password}</strong>
                    </div>
                  </div>
                  <IconChevronRight size={16} style={{ color: 'var(--text-secondary)', marginLeft: 8 }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // B. AUTHENTICATED INTERNAL SITUATION ROOM WORKSPACE
  // ============================================================
  return (
    <div className="app-shell">
      {/* High-priority Emergency SOS siren alert banner */}
      <SosAlertBanner onInspect={() => setActiveTab('incidents')} />

      {/* Top Header with Back to Public Link and Role Controls */}
      <Header
        currentRole={currentRole}
        onRoleChange={handleRoleChange}
        activeViewTitle={activeTab}
        onOpenSearch={() => setIsSearchOpen(true)}
        onToggleSidebar={handleToggleSidebar}
      />

      {/* Internal Navigation Sub-Bar */}
      <div
        style={{
          background: '#FAF8F2',
          borderBottom: '1px solid #ECE6DC',
          padding: '8px clamp(12px, 2vw, 20px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          fontSize: '12px',
          width: '100%',
          maxWidth: '100vw',
          overflowX: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        <div className="flex items-center gap-3">
          <a
            href="/"
            style={{
              fontWeight: 600,
              color: 'var(--color-primary)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              textDecoration: 'none',
              padding: '4px 12px',
              borderRadius: 9999,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
            }}
          >
            <span>&larr; Public Results Center</span>
          </a>
          <span style={{ color: '#DED8CE' }}>|</span>
          <span className="hide-mobile" style={{ color: 'var(--text-secondary)' }}>
            Operations Session: <strong style={{ color: 'var(--text-primary)' }}>{currentDemoAccount.name}</strong> ({currentDemoAccount.title})
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="font-mono"
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '3px 10px',
              borderRadius: 9999,
              backgroundColor: 'rgba(5, 177, 105, 0.1)',
              color: 'var(--color-status-verified)',
              border: '1px solid rgba(5, 177, 105, 0.25)',
            }}
          >
            RLS GATED
          </span>
          <button
            type="button"
            onClick={() => setIsAuthenticated(false)}
            style={{
              background: '#FFFFFF',
              border: '1px solid #ECE6DC',
              borderRadius: 9999,
              padding: '4px 12px',
              cursor: 'pointer',
              fontWeight: 500,
              fontSize: '11.5px',
              color: 'var(--text-secondary)',
            }}
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Mobile Contextual Back Bar (Only when user navigated deeper into details) */}
      {navHistory.length > 0 && (
        <div
          className="hide-desktop"
          style={{
            position: 'sticky',
            top: 60,
            zIndex: 85,
            background: 'var(--bg-surface-raised, #F4F0E8)',
            borderBottom: '1px solid var(--border-default, #ECE6DC)',
            padding: '6px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <button
            type="button"
            onClick={handleMobileBack}
            aria-label="Back to previous screen"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 32,
              padding: '0 12px',
              borderRadius: 9999,
              background: '#FFFFFF',
              border: '1px solid #ECE6DC',
              color: 'var(--text-primary)',
              fontWeight: 650,
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            <span>&larr;</span>
            <span>Back</span>
          </button>
          <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {getTabLabel(activeTab)}
          </span>
        </div>
      )}

      <div className={`app-main ${isCollapsedDesktop ? 'sidebar-collapsed' : ''}`}>
        {/* Role-gated Sidebar */}
        <Sidebar
          currentRole={currentRole}
          onRoleChange={handleRoleChange}
          assignedLgaId={currentDemoAccount?.assigned_lga_id || 'lga-ibadan-north'}
          activeTab={activeTab}
          onTabChange={handleTabSelect}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          isCollapsedDesktop={isCollapsedDesktop}
          onToggleCollapseDesktop={() => setIsCollapsedDesktop((prev) => !prev)}
          onOpenSearch={() => setIsSearchOpen(true)}
        />

        <main className="content-area">
          <ErrorBoundary>
            {renderView()}
          </ErrorBoundary>
        </main>
      </div>

      {/* 5-Item Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        currentRole={currentRole}
        activeTab={activeTab}
        onTabChange={handleTabSelect}
        onOpenMenu={() => setIsSidebarOpen(true)}
      />

      {/* Command Search Modal */}
      <CommandSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
