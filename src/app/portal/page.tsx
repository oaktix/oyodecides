'use client';

import React, { useState, useEffect } from 'react';
import { UserRole } from '@/types';
import { DEMO_ACCOUNTS, DemoAccount, MOCK_USERS } from '@/data/oyo-data';
import { Header } from '@/components/common/Header';
import { Sidebar, MainTab } from '@/components/common/Sidebar';
import { MobileBottomNav } from '@/components/common/MobileBottomNav';
import { CommandSearch } from '@/components/common/CommandSearch';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { SituationRoomView } from '@/components/situation-room/SituationRoomView';
import { LGADesksView } from '@/components/lga/LGADesksView';
import { ReviewDeskView } from '@/components/reviewer/ReviewDeskView';
import { ReviewerAgentManagementView } from '@/components/reviewer/ReviewerAgentManagementView';
import { ReviewerCorrectionsView } from '@/components/reviewer/ReviewerCorrectionsView';
import { DiscrepancyWorkspaceView } from '@/components/discrepancies/DiscrepancyWorkspaceView';
import { SupervisorView } from '@/components/supervisor/SupervisorView';
import { AdminView } from '@/components/admin/AdminView';
import { IncidentsView } from '@/components/incidents/IncidentsView';
import { CommsView } from '@/components/comms/CommsView';
import { FieldAgentApp } from '@/components/field-agent/FieldAgentApp';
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
  const [authenticatedAccount, setAuthenticatedAccount] = useState<DemoAccount | null>(null);
  const [currentRole, setCurrentRole] = useState<UserRole>('OWNER');
  const [activeTab, setActiveTab] = useState<MainTab>('situation-room');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isCollapsedDesktop, setIsCollapsedDesktop] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem('oyo_auth_user');
      if (saved) {
        const parsed = JSON.parse(saved) as DemoAccount;
        if (parsed && parsed.role) {
          setAuthenticatedAccount(parsed);
          setCurrentRole(parsed.role);
          setActiveTab(getDefaultTab(parsed.role));
          setIsAuthenticated(true);
        }
      }
    } catch { }
  }, []);

  // WhatsApp OTP Login state
  const [loginPhone, setLoginPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [otpMessageId, setOtpMessageId] = useState<string | null>(null);
  const [otpDeliveryStatus, setOtpDeliveryStatus] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    if (!otpMessageId || otpDeliveryStatus === 'delivered' || otpDeliveryStatus === 'read' || otpDeliveryStatus === 'failed') {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/whatsapp/status?id=${encodeURIComponent(otpMessageId)}`, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json?.message?.status) {
            setOtpDeliveryStatus(json.message.status);
          }
        }
      } catch {
        // silent retry
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [otpMessageId, otpDeliveryStatus]);

  // Current active user details (from live login, fallback to role default)
  const currentDemoAccount =
    authenticatedAccount ||
    DEMO_ACCOUNTS.find((a) => a.role === currentRole) ||
    DEMO_ACCOUNTS[0];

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
        return 'Gubernatorial Results';
      case 'senatorial':
        return 'Senatorial Districts';
      case 'reps':
        return 'House of Representatives';
      case 'assembly':
        return 'State House of Assembly';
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
      case 'agent-management':
        return 'Agent Management';
      case 'corrections':
        return 'Result Corrections';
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

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: loginPhone.trim() }),
      });
      const json = await res.json();

      if (!res.ok || !json?.ok) {
        setLoginError(json?.error || 'Could not send WhatsApp OTP. Please check your number.');
        return;
      }

      setOtpSentTo(json.phone || loginPhone.trim());
      setOtpMessageId(json.messageId || null);
      setOtpDeliveryStatus(json.deliveryStatus || 'queued');
    } catch {
      setLoginError('Network error while sending WhatsApp OTP. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: otpSentTo || loginPhone.trim(),
          code: otpCode.trim(),
        }),
      });
      const json = await res.json();

      if (!res.ok || !json?.user) {
        setLoginError(json?.error || 'Invalid or expired OTP. Please try again.');
        return;
      }

      const loggedInUser = json.user as DemoAccount;
      setAuthenticatedAccount(loggedInUser);
      handleRoleChange(loggedInUser.role);
      setIsAuthenticated(true);
      try {
        localStorage.setItem('oyo_auth_user', JSON.stringify(loggedInUser));
        localStorage.setItem('oyo_session_role', loggedInUser.role);
      } catch { }
    } catch {
      setLoginError('Network error while verifying OTP. Please try again.');
    } finally {
      setIsLoggingIn(false);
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

    // 1. Field Agent: Polling Unit Console
    if (currentRole === 'FIELD_AGENT') {
      return (
        <FieldAgentApp
          currentAgent={currentDemoAccount}
          assignedElectionIds={currentDemoAccount?.assigned_election_ids}
        />
      );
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
        case 'senatorial':
          return <SituationRoomView key="senatorial" initialElectionType="SENATORIAL" />;
        case 'reps':
          return <SituationRoomView key="reps" initialElectionType="FEDERAL_HOUSE_OF_REPRESENTATIVES" />;
        case 'assembly':
          return <SituationRoomView key="assembly" initialElectionType="STATE_HOUSE_OF_ASSEMBLY" initialLevel="EC8C" />;
        case 'situation-room':
        default:
          return <SituationRoomView key="situation-room" initialElectionType="GOVERNORSHIP" />;
      }
    }

    // 3. Reviewer: Audit and verification capabilities
    if (currentRole === 'REVIEWER') {
      switch (activeTab) {
        case 'reviewer-desk':
        case 'evidence':
          return (
            <ReviewDeskView
              currentRole={currentRole}
              assignedLgaId={currentDemoAccount?.assigned_lga_id || 'lga-ibadan-north'}
            />
          );
        case 'agent-management':
          return (
            <ReviewerAgentManagementView
              currentRole={currentRole}
              assignedLgaId={currentDemoAccount?.assigned_lga_id || 'lga-ibadan-north'}
              assignedLgaName={currentDemoAccount?.jurisdiction?.split('•')[0]?.trim() || undefined}
            />
          );
        case 'corrections':
          return (
            <ReviewerCorrectionsView
              currentRole={currentRole}
              assignedLgaId={currentDemoAccount?.assigned_lga_id || 'lga-ibadan-north'}
              assignedLgaName={currentDemoAccount?.jurisdiction?.split('•')[0]?.trim() || undefined}
            />
          );
        case 'lga-desks':
          return <LGADesksView currentRole={currentRole} assignedLgaId={currentDemoAccount?.assigned_lga_id || 'lga-ibadan-north'} />;
        case 'discrepancies':
          return <DiscrepancyWorkspaceView />;
        case 'senatorial':
          return <SituationRoomView key="senatorial" initialElectionType="SENATORIAL" />;
        case 'reps':
          return <SituationRoomView key="reps" initialElectionType="FEDERAL_HOUSE_OF_REPRESENTATIVES" />;
        case 'assembly':
          return <SituationRoomView key="assembly" initialElectionType="STATE_HOUSE_OF_ASSEMBLY" initialLevel="EC8C" />;
        case 'situation-room':
        default:
          return <SituationRoomView key="situation-room" initialElectionType="GOVERNORSHIP" />;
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
        case 'senatorial':
          return <SituationRoomView key="senatorial" initialElectionType="SENATORIAL" />;
        case 'reps':
          return <SituationRoomView key="reps" initialElectionType="FEDERAL_HOUSE_OF_REPRESENTATIVES" />;
        case 'assembly':
          return <SituationRoomView key="assembly" initialElectionType="STATE_HOUSE_OF_ASSEMBLY" initialLevel="EC8C" />;
        case 'situation-room':
        default:
          return <SituationRoomView key="situation-room" initialElectionType="GOVERNORSHIP" />;
      }
    }

    // 5. Owner: Results Display Command Center
    switch (activeTab) {
      case 'field-agent':
        return <FieldAgentApp />;
      case 'senatorial':
        return <SituationRoomView key="senatorial" initialElectionType="SENATORIAL" />;
      case 'reps':
        return <SituationRoomView key="reps" initialElectionType="FEDERAL_HOUSE_OF_REPRESENTATIVES" />;
      case 'assembly':
        return <SituationRoomView key="assembly" initialElectionType="STATE_HOUSE_OF_ASSEMBLY" initialLevel="EC8C" />;
      case 'lga-desks':
        return <SituationRoomView key="lga-desks" initialElectionType="GOVERNORSHIP" initialLevel="EC8C" />;
      case 'situation-room':
      default:
        return <SituationRoomView key="situation-room" initialElectionType="GOVERNORSHIP" />;
    }
  };

  if (!mounted) {
    return <div style={{ minHeight: '100vh', background: 'var(--bg-canvas)' }} />;
  }

  // ============================================================
  // A. AUTHENTICATION SCREEN (APPLE HIG MINIMAL DESIGN)
  // ============================================================
  if (!isAuthenticated) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          backgroundColor: '#F5F5F7',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px 16px',
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
        }}
      >
        <div style={{ width: '100%', maxWidth: 420 }}>
          {/* Minimal Back Link */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
            <a
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '13px',
                fontWeight: 500,
                color: '#6E6E73',
                textDecoration: 'none',
                padding: '6px 14px',
                borderRadius: 9999,
                backgroundColor: 'rgba(0, 0, 0, 0.04)',
                transition: 'background-color 0.15s ease',
              }}
            >
              <span>&larr; Public Results</span>
            </a>
          </div>

          <div
            style={{
              padding: '40px 32px 34px',
              backgroundColor: '#FFFFFF',
              border: '1px solid rgba(0, 0, 0, 0.06)',
              borderRadius: 24,
              boxShadow: '0 18px 45px rgba(0, 0, 0, 0.06), 0 2px 8px rgba(0, 0, 0, 0.03)',
            }}
          >
            {/* Centered Apple-style Brand Header */}
            <div style={{ textAlign: 'center', marginBottom: 28 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: 'linear-gradient(145deg, #2A1C16 0%, #1D1D1F 100%)',
                  color: '#FAF8F2',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  boxShadow: '0 6px 16px rgba(42, 28, 22, 0.18)',
                  marginBottom: 16,
                }}
              >
                OY
              </div>
              <h1
                style={{
                  fontSize: '22px',
                  fontWeight: 650,
                  margin: 0,
                  letterSpacing: '-0.025em',
                  color: '#1D1D1F',
                }}
              >
                Sign in to OYO DECIDES
              </h1>
              <p style={{ fontSize: '13.5px', color: '#6E6E73', margin: '6px 0 0 0', lineHeight: 1.4 }}>
                {otpSentTo
                  ? `Enter the 6-digit OTP sent to ${otpSentTo} on WhatsApp`
                  : 'Enter your WhatsApp phone number to receive a login OTP'}
              </p>
              {otpSentTo && otpDeliveryStatus && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    marginTop: 10,
                    padding: '4px 10px',
                    borderRadius: 9999,
                    fontSize: '11.5px',
                    fontWeight: 600,
                    backgroundColor:
                      otpDeliveryStatus === 'delivered' || otpDeliveryStatus === 'read' || otpDeliveryStatus === 'sent'
                        ? '#F0FDF4'
                        : otpDeliveryStatus === 'failed'
                        ? '#FEF2F2'
                        : '#FFFBEB',
                    color:
                      otpDeliveryStatus === 'delivered' || otpDeliveryStatus === 'read' || otpDeliveryStatus === 'sent'
                        ? '#15803D'
                        : otpDeliveryStatus === 'failed'
                        ? '#B91C1C'
                        : '#B45309',
                    border: '1px solid rgba(0,0,0,0.06)',
                  }}
                >
                  <span>
                    Gateway Status: {otpDeliveryStatus.toUpperCase()}
                    {(otpDeliveryStatus === 'queued' || otpDeliveryStatus === 'processing') && ' (awaiting Numa worker)'}
                  </span>
                </div>
              )}
            </div>

            {loginError && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '11px 14px',
                  borderRadius: 12,
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#B91C1C',
                  fontSize: '13px',
                  fontWeight: 500,
                  marginBottom: 18,
                }}
              >
                <IconAlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>{loginError}</span>
              </div>
            )}

            {!otpSentTo ? (
              <form onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label
                    htmlFor="portal-phone"
                    style={{
                      display: 'block',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: '#1D1D1F',
                      marginBottom: 6,
                    }}
                  >
                    Registered WhatsApp Phone Number
                  </label>
                  <input
                    id="portal-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder="e.g. 08012345678 or +2348012345678"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    style={{
                      width: '100%',
                      height: 48,
                      padding: '0 14px',
                      fontSize: '15px',
                      color: '#1D1D1F',
                      backgroundColor: '#F5F5F7',
                      border: '1px solid rgba(0, 0, 0, 0.08)',
                      borderRadius: 12,
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  style={{
                    height: 48,
                    width: '100%',
                    marginTop: 6,
                    borderRadius: 12,
                    border: 'none',
                    backgroundColor: '#1D1D1F',
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: 600,
                    letterSpacing: '-0.01em',
                    cursor: isLoggingIn ? 'not-allowed' : 'pointer',
                    opacity: isLoggingIn ? 0.7 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    boxShadow: '0 4px 12px rgba(29, 29, 31, 0.16)',
                    transition: 'opacity 0.15s ease',
                  }}
                >
                  <IconLock size={15} />
                  <span>{isLoggingIn ? 'Sending OTP...' : 'Send WhatsApp OTP'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label
                    htmlFor="portal-otp"
                    style={{
                      display: 'block',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: '#1D1D1F',
                      marginBottom: 6,
                    }}
                  >
                    6-Digit WhatsApp OTP
                  </label>
                  <input
                    id="portal-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    autoFocus
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    style={{
                      width: '100%',
                      height: 52,
                      padding: '0 14px',
                      fontSize: '20px',
                      fontWeight: 700,
                      letterSpacing: '0.25em',
                      textAlign: 'center',
                      color: '#1D1D1F',
                      backgroundColor: '#F5F5F7',
                      border: '1px solid rgba(0, 0, 0, 0.08)',
                      borderRadius: 12,
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn || otpCode.length < 6}
                  style={{
                    height: 48,
                    width: '100%',
                    borderRadius: 12,
                    border: 'none',
                    backgroundColor: '#1D1D1F',
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: 600,
                    letterSpacing: '-0.01em',
                    cursor: isLoggingIn || otpCode.length < 6 ? 'not-allowed' : 'pointer',
                    opacity: isLoggingIn || otpCode.length < 6 ? 0.7 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    boxShadow: '0 4px 12px rgba(29, 29, 31, 0.16)',
                  }}
                >
                  <IconCheckCircle size={16} />
                  <span>{isLoggingIn ? 'Verifying...' : 'Verify OTP & Sign In'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOtpSentTo(null);
                    setOtpCode('');
                    setLoginError(null);
                  }}
                  style={{
                    height: 40,
                    width: '100%',
                    borderRadius: 10,
                    border: '1px solid rgba(0, 0, 0, 0.08)',
                    backgroundColor: '#FFFFFF',
                    color: '#6E6E73',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Change Phone Number / Resend OTP
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // B. AUTHENTICATED INTERNAL SITUATION ROOM WORKSPACE
  // ============================================================
  return (
    <div className="app-shell" style={{ backgroundColor: '#F8F9FA', minHeight: '100dvh' }}>
      {/* High-priority Emergency SOS siren alert banner */}
      <SosAlertBanner onInspect={() => setActiveTab('incidents')} />

      {/* Mobile Contextual Back Bar (Only when user navigated deeper into details) */}
      {navHistory.length > 0 && (
        <div
          className="hide-desktop"
          style={{
            position: 'sticky',
            top: 0,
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
        {/* Role-gated Purity Floating White Sidebar */}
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
          {/* Purity UI Floating Top Header inside Content Area */}
          <Header
            currentRole={currentRole}
            onRoleChange={handleRoleChange}
            activeViewTitle={getTabLabel(activeTab)}
            onOpenSearch={() => setIsSearchOpen(true)}
            onToggleSidebar={handleToggleSidebar}
            onSignOut={() => {
              try {
                localStorage.removeItem('oyo_auth_user');
                localStorage.removeItem('oyo_session_role');
              } catch { }
              setAuthenticatedAccount(null);
              setIsSidebarOpen(false);
              setIsAuthenticated(false);
            }}
          />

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
