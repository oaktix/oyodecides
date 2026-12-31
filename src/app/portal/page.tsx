'use client';

import React, { useState, useEffect } from 'react';
import type { AgentCheckIn, Result, UserRole } from '@/types';
import { DemoAccount, OYO_LGAS } from '@/data/oyo-data';
import { getSubmissionStatus, type ElectionModes, type SubmissionStatus } from '@/lib/results/active-election';
import { isStateSupervisor } from '@/lib/roles';
import { Header } from '@/components/common/Header';
import { Sidebar, MainTab } from '@/components/common/Sidebar';
import { MobileBottomNav } from '@/components/common/MobileBottomNav';
import { CommandSearch } from '@/components/common/CommandSearch';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { OversightView } from '@/components/supervisor/OversightView';
import { SituationRoomView } from '@/components/situation-room/SituationRoomView';
import { LGADesksView } from '@/components/lga/LGADesksView';
import { ReviewDeskView } from '@/components/reviewer/ReviewDeskView';
import { ReviewerAgentManagementView } from '@/components/reviewer/ReviewerAgentManagementView';
import { ReviewerCorrectionsView } from '@/components/reviewer/ReviewerCorrectionsView';
import { DiscrepancyWorkspaceView } from '@/components/discrepancies/DiscrepancyWorkspaceView';
import { AdminView } from '@/components/admin/AdminView';
import { ReportsView } from '@/components/reports/ReportsView';
import { IncidentsView } from '@/components/incidents/IncidentsView';
import { FieldAgentApp } from '@/components/field-agent/FieldAgentApp';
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

function getDefaultTab(user: DemoAccount): MainTab {
  if (isStateSupervisor(user)) return 'oversight';
  switch (user.role) {
    case 'FIELD_AGENT':
      return 'field-agent';
    case 'SUPERVISOR':
      return 'supervisor';
    case 'REVIEWER':
      return 'reviewer-desk';
    case 'SUPER_ADMIN':
      return 'admin';
    default:
      return 'situation-room';
  }
}

/** The Situation Room is for the Super Admin and the Situation Room owner only. */
const canOpenSituationRoom = (role: UserRole) => role === 'SUPER_ADMIN' || role === 'OWNER';

interface SignedIn {
  user: DemoAccount;
  submission?: SubmissionStatus;
  supervisor?: { name: string; phone: string } | null;
  modes?: ElectionModes;
  /** What this agent has already done, on the portal or WhatsApp */
  checkIn?: AgentCheckIn;
  result?: Result | null;
  /** Server clock minus phone clock, in milliseconds */
  clockOffset?: number;
}

const SIGNED_IN_CACHE = 'oyo_signed_in';
const CHECK_TIMEOUT_MS = 15000;

/** Asks the server who is signed in and remembers the answer for when there is no internet. */
async function fetchSignedIn(): Promise<SignedIn | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  try {
    const res = await fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal });
    if (!res.ok) throw new Error('unavailable');
    const json = await res.json();
    if (!json.user) {
      localStorage.removeItem(SIGNED_IN_CACHE);
      localStorage.removeItem('oyo_session_role');
      return null;
    }
    const serverTime = Date.parse(res.headers.get('date') ?? '');
    const next: SignedIn = { ...json, clockOffset: serverTime ? serverTime - Date.now() : 0 };
    localStorage.setItem(SIGNED_IN_CACHE, JSON.stringify(next));
    localStorage.setItem('oyo_session_role', next.user.role);
    return next;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * The last known sign-in. The open election is worked out again for the current time, because
 * an agent may sign in at home the day before and open the app offline on election day.
 */
function readSignedIn(): SignedIn | null {
  try {
    const cached = JSON.parse(localStorage.getItem(SIGNED_IN_CACHE) || 'null') as SignedIn | null;
    if (!cached?.modes || cached.user.role !== 'FIELD_AGENT') return cached;
    const registered = !cached.user.id.startsWith('trainee-');
    const now = new Date(Date.now() + (cached.clockOffset ?? 0));
    return { ...cached, submission: getSubmissionStatus(cached.modes, registered, now) };
  } catch {
    return null;
  }
}

export default function SituationRoomPortal() {
  const [mounted, setMounted] = useState<boolean>(false);
  const [signedIn, setSignedIn] = useState<SignedIn | null>(null);
  const currentRole: UserRole = signedIn?.user.role ?? 'FIELD_AGENT';
  const [activeTab, setActiveTab] = useState<MainTab>('situation-room');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isCollapsedDesktop, setIsCollapsedDesktop] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  // The server decides who is signed in and what they can submit. It is asked again every
  // minute and when the tab is reopened, so elections open and close without a reload.
  useEffect(() => {
    let current: string | null = null;
    const apply = (next: SignedIn | null) => {
      if (next && next.user.id !== current) setActiveTab(getDefaultTab(next.user));
      current = next?.user.id ?? null;
      setSignedIn(next);
      setMounted(true);
    };
    const check = async () => {
      try {
        apply(await fetchSignedIn());
      } catch {
        // Offline: agents can keep working from the last known sign-in; results are queued
        apply(readSignedIn());
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    localStorage.removeItem('oyo_auth_user');
    // Open straight away from the last sign-in; a weak signal must not hold up the app
    const remembered = readSignedIn();
    if (remembered) apply(remembered);
    check();
    // Ask the phone not to clear the saved sign-in and queued results when space runs low
    navigator.storage?.persist?.().catch(() => {});
    const timer = setInterval(check, 60000);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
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

  const currentDemoAccount = signedIn?.user;
  const assignedLgaId = currentDemoAccount?.assigned_lga_id || 'none';
  const assignedLgaName = OYO_LGAS.find((l) => l.id === assignedLgaId)?.name;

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

  const getTabLabel = (tab: MainTab): string => {
    switch (tab) {
      case 'oversight':
        return 'State Oversight';
      case 'situation-room':
        return 'Election Results';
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
      case 'reports':
        return 'Reports & Downloads';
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

  const handleTabSelect = (requested: MainTab) => {
    const tab =
      requested === 'situation-room' && signedIn && !canOpenSituationRoom(currentRole) ? getDefaultTab(signedIn.user) : requested;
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
      const defaultTab = signedIn ? getDefaultTab(signedIn.user) : 'field-agent';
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

      // Remember the sign-in now, in case the app is closed before the page has reloaded
      await fetchSignedIn().catch(() => {});
      // Reload so every list is fetched again with this person's access
      window.location.reload();
    } catch {
      setLoginError('Network error while verifying OTP. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Render view based on role and tab with strict capability boundary checks
  const renderView = () => {
    const isStatewideStaff =
      currentRole === 'SUPER_ADMIN' || currentRole === 'OWNER' || isStateSupervisor(currentDemoAccount);
    if (activeTab === 'reports' && isStatewideStaff) return <ReportsView />;

    // 1. Field Agent: Polling Unit Console
    if (currentRole === 'FIELD_AGENT') {
      return (
        <FieldAgentApp
          // Start a clean form if the open election, mode or polling unit changes
          key={JSON.stringify([signedIn?.submission?.open && [signedIn.submission.electionId, signedIn.submission.training], currentDemoAccount?.assigned_polling_unit_id])}
          currentAgent={currentDemoAccount!}
          submission={signedIn!.submission!}
          supervisor={signedIn?.supervisor}
          checkIn={signedIn?.checkIn}
          serverResult={signedIn?.result}
        />
      );
    }

    // 2. Supervisor: Field supervision capabilities
    if (currentRole === 'SUPERVISOR') {
      switch (activeTab) {
        case 'oversight':
          return <OversightView onOpenIncidents={() => handleTabSelect('incidents')} />;
        case 'incidents':
          return <IncidentsView />;
        case 'lga-desks':
          return <LGADesksView currentRole={currentRole} assignedLgaId={assignedLgaId} />;
        case 'supervisor':
        default:
          return <ReviewerAgentManagementView assignedLgaId={assignedLgaId} assignedLgaName={assignedLgaName} />;
      }
    }

    // 3. Reviewer: Audit and verification capabilities
    if (currentRole === 'REVIEWER') {
      switch (activeTab) {
        case 'agent-management':
          return (
            <ReviewerAgentManagementView
              currentRole={currentRole}
              assignedLgaId={assignedLgaId}
              assignedLgaName={assignedLgaName}
            />
          );
        case 'corrections':
          return (
            <ReviewerCorrectionsView
              currentRole={currentRole}
              assignedLgaId={assignedLgaId}
              assignedLgaName={assignedLgaName}
            />
          );
        case 'lga-desks':
          return <LGADesksView currentRole={currentRole} assignedLgaId={assignedLgaId} />;
        case 'discrepancies':
          return <DiscrepancyWorkspaceView />;
        case 'incidents':
          return <IncidentsView />;
        case 'reviewer-desk':
        case 'evidence':
        default:
          return <ReviewDeskView currentRole={currentRole} assignedLgaId={assignedLgaId} />;
      }
    }

    // 4. Super Admin: Governance and administration
    if (currentRole === 'SUPER_ADMIN') {
      switch (activeTab) {
        case 'admin':
          return <AdminView />;
        case 'oversight':
          return <OversightView onOpenIncidents={() => handleTabSelect('incidents')} />;
        case 'reviewer-desk':
          return <ReviewDeskView />;
        case 'lga-desks':
          return <LGADesksView />;
        case 'incidents':
          return <IncidentsView />;
        case 'situation-room':
        default:
          return <SituationRoomView key="situation-room" />;
      }
    }

    // 5. Owner: Results Display Command Center
    switch (activeTab) {
      case 'incidents':
        return <IncidentsView />;
      case 'lga-desks':
        return <SituationRoomView key="lga-desks" initialLevel="EC8C" />;
      case 'situation-room':
      default:
        return <SituationRoomView key="situation-room" />;
    }
  };

  if (!mounted) {
    return <div style={{ minHeight: '100vh', background: 'var(--bg-canvas)' }} />;
  }

  // ============================================================
  // A. AUTHENTICATION SCREEN (APPLE HIG MINIMAL DESIGN)
  // ============================================================
  if (!signedIn) {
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
                  : 'Enter your registered WhatsApp number to receive a login OTP'}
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
          assignedLgaId={assignedLgaId}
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
            accountName={currentDemoAccount?.name}
            roleLabel={isStateSupervisor(currentDemoAccount) ? 'State Supervisor' : undefined}
            activeViewTitle={getTabLabel(activeTab)}
            onOpenSearch={() => setIsSearchOpen(true)}
            onToggleSidebar={handleToggleSidebar}
            onSignOut={() => {
              localStorage.removeItem(SIGNED_IN_CACHE);
              localStorage.removeItem('oyo_session_role');
              fetch('/api/auth/me', { method: 'DELETE' }).finally(() => window.location.reload());
            }}
          />

          <ErrorBoundary>
            {renderView()}
          </ErrorBoundary>
        </main>
      </div>

      {/* 5-Item Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        isStatewide={isStateSupervisor(currentDemoAccount)}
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
