'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { UserRole, Message, Conversation } from '@/types';
import { SupabaseDataService } from '@/lib/supabase/data-service';
import { broadcastLiveEvent, subscribeToLiveEvents, LiveSyncEvent } from '@/lib/sync/live-sync';
import {
  IconMessageSquare,
  IconArrowLeft,
  IconSearch,
  IconPhone,
  IconSend,
  IconCheck,
  IconCheckCircle,
  IconClock,
  IconAlertTriangle,
  IconShield,
  IconUsers,
  IconRefresh,
  IconChevronRight,
  IconLock,
  IconFileText,
} from '@/components/common/Icons';

export interface CommsViewProps {
  currentRole?: UserRole;
  currentUserId?: string;
  onBackToDashboard?: () => void;
  isEmbedded?: boolean;
}

export function CommsView({
  currentRole = 'FIELD_AGENT',
  currentUserId,
  onBackToDashboard,
  isEmbedded = false,
}: CommsViewProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'supervisors' | 'archived' | 'desks'>('all');
  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Determine current sender profile based on role
  const mySenderId = useMemo(() => {
    if (currentUserId) return currentUserId;
    switch (currentRole) {
      case 'SUPERVISOR':
        return 'user-supervisor-1';
      case 'REVIEWER':
        return 'user-reviewer-1';
      case 'SUPER_ADMIN':
        return 'user-admin-1';
      case 'OWNER':
        return 'user-situation-room-1';
      case 'FIELD_AGENT':
      default:
        return 'user-field-agent-1';
    }
  }, [currentRole, currentUserId]);

  const mySenderName = useMemo(() => {
    switch (currentRole) {
      case 'SUPERVISOR':
        return 'Mrs. Folake Adesina (Supervisor)';
      case 'REVIEWER':
        return 'Dr. Kehinde Ojo (Verification Lead)';
      case 'SUPER_ADMIN':
        return 'Olufunke Williams (Admin)';
      case 'OWNER':
        return 'Situation Room Director';
      case 'FIELD_AGENT':
      default:
        return 'Abayomi Balogun (You)';
    }
  }, [currentRole]);

  // Load conversations on mount
  useEffect(() => {
    SupabaseDataService.fetchConversations(currentRole, mySenderId).then((loaded) => {
      if (loaded && loaded.length > 0) {
        setConversations(loaded);
        // Default select active supervisor for agents, or first conversation
        if (!selectedConversationId) {
          const activeSup = loaded.find((c) => c.conversation_type === 'SUPERVISOR_ACTIVE');
          if (activeSup && window.innerWidth >= 900) {
            setSelectedConversationId(activeSup.id);
          }
        }
      }
    });
  }, [currentRole, mySenderId]);

  // Fetch messages whenever selected conversation changes
  useEffect(() => {
    if (!selectedConversationId) {
      setMessages([]);
      return;
    }

    SupabaseDataService.fetchMessages(selectedConversationId).then((msgs) => {
      setMessages(msgs || []);
    });

    // Cross-tab real-time sync for newly sent messages
    const unsubscribe = subscribeToLiveEvents((event: LiveSyncEvent) => {
      if (event.type === 'CHAT_MESSAGE_SENT' && event.payload) {
        const newMsg = event.payload as Message;
        if (newMsg.conversation_id === selectedConversationId) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id || m.idempotency_key === newMsg.idempotency_key)) {
              return prev;
            }
            return [...prev, newMsg];
          });
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [selectedConversationId]);

  // Auto-scroll messages to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Active selected conversation object
  const activeConversation = useMemo(() => {
    return conversations.find((c) => c.id === selectedConversationId) || null;
  }, [conversations, selectedConversationId]);

  // Filtered conversation list
  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        (c.title && c.title.toLowerCase().includes(q)) ||
        (c.participant_name && c.participant_name.toLowerCase().includes(q)) ||
        (c.subtitle && c.subtitle.toLowerCase().includes(q)) ||
        (c.last_message && c.last_message.content.toLowerCase().includes(q));

      if (!matchSearch) return false;

      if (filterType === 'supervisors') {
        return c.conversation_type === 'SUPERVISOR_ACTIVE' || c.conversation_type === 'SUPERVISOR_ARCHIVED';
      }
      if (filterType === 'archived') {
        return c.conversation_type === 'SUPERVISOR_ARCHIVED' || !c.is_active;
      }
      if (filterType === 'desks') {
        return c.conversation_type === 'SITUATION_ROOM' || c.conversation_type === 'LGA_DESK';
      }
      return true;
    });
  }, [conversations, searchQuery, filterType]);

  // Send message handler
  const handleSendMessage = async (textToSend?: string) => {
    const content = (textToSend || chatInput).trim();
    if (!content || !selectedConversationId || !activeConversation?.is_active) return;

    setIsSending(true);
    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      conversation_id: selectedConversationId,
      sender_id: mySenderId,
      content,
      message_status: 'SENT',
      idempotency_key: `msg-idem-${Date.now()}`,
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
    };

    // Optimistically append
    setMessages((prev) => [...prev, newMsg]);
    setChatInput('');

    // Update conversation last_message in local state
    setConversations((prev) =>
      prev.map((c) =>
        c.id === selectedConversationId
          ? { ...c, last_message_at: newMsg.created_at, last_message: newMsg }
          : c
      )
    );

    try {
      await SupabaseDataService.sendMessage(newMsg);
      broadcastLiveEvent('CHAT_MESSAGE_SENT', newMsg);
    } catch (err) {
      console.warn('Comms send error:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleQuickTemplate = (text: string) => {
    handleSendMessage(text);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: isEmbedded ? 'calc(100vh - 140px)' : '100dvh',
        minHeight: 580,
        background: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      {/* 1. TOP HEADER WITH RETURN NAVIGATION */}
      <header
        style={{
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-default)',
          padding: '12px clamp(16px, 3vw, 24px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
          zIndex: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {onBackToDashboard && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="btn btn-secondary btn-sm"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 700,
                fontSize: '12.5px',
                padding: '6px 12px',
              }}
            >
              <IconArrowLeft size={16} />
              <span>Back to Dashboard Home</span>
            </button>
          )}

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: 'var(--color-mustard)',
                  color: 'var(--color-deep-chocolate)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <IconMessageSquare size={16} />
              </div>
              <h1 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, letterSpacing: '-0.01em' }}>
                Field Communications
              </h1>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            className="badge badge-verified"
            style={{ fontSize: '12px', padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#05B169' }} />
            <span>Live</span>
          </span>
        </div>
      </header>

      {/* 2. MAIN COMMS BODY: TWO PANE (WHATSAPP WEB STYLE / MOBILE VIEW SWITCHER) */}
      <div
        style={{
          display: 'flex',
          flex: 1,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* ============================================================ */}
        {/* LEFT PANE: CONVERSATION LIST (OUTER PAGE) */}
        {/* ============================================================ */}
        <aside
          style={{
            width: selectedConversationId ? 'clamp(320px, 32vw, 380px)' : '100%',
            maxWidth: selectedConversationId ? '380px' : '100%',
            flexShrink: 0,
            borderRight: '1px solid var(--border-default)',
            background: 'var(--bg-surface)',
            display:
              selectedConversationId && typeof window !== 'undefined' && window.innerWidth < 900
                ? 'none'
                : 'flex',
            flexDirection: 'column',
            height: '100%',
            overflow: 'hidden',
          }}
          className={selectedConversationId ? 'hidden md:flex' : 'flex w-full'}
        >
          {/* Search & Filter Bar */}
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-canvas)' }}>
            <div style={{ position: 'relative', marginBottom: 10 }}>
              <IconSearch
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                placeholder="Search chats, supervisors, desks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input"
                style={{ paddingLeft: 36, height: 38, fontSize: '13px', width: '100%' }}
              />
            </div>

            {/* Filter Chips */}
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'supervisors', label: 'Supervisors' },
                { id: 'archived', label: 'Archived' },
                { id: 'desks', label: 'Command Desks' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterType(f.id as any)}
                  style={{
                    padding: '4px 10px',
                    fontSize: '12px',
                    fontWeight: 700,
                    borderRadius: 9999,
                    border: '1px solid',
                    borderColor: filterType === f.id ? 'var(--color-mustard)' : 'var(--border-default)',
                    background: filterType === f.id ? 'var(--color-mustard)' : 'var(--bg-surface)',
                    color: filterType === f.id ? 'var(--color-deep-chocolate)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Supervisor Change Safeguard Callout */}
          <div
            style={{
              padding: '10px 14px',
              background: 'rgba(201, 154, 39, 0.08)',
              borderBottom: '1px solid rgba(201, 154, 39, 0.2)',
              fontSize: '12px',
              color: 'var(--color-warm-brown)',
              lineHeight: 1.4,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <IconShield size={14} style={{ color: 'var(--color-mustard)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Supervisor History Safeguard:</strong> Reassigned supervisor records remain permanently archived with full timestamped transcripts for election forensic audit.
            </div>
          </div>

          {/* Conversation Items List */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filteredConversations.length === 0 ? (
              <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <IconMessageSquare size={32} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
                <div style={{ fontWeight: 700, fontSize: '13px' }}>No conversations found</div>
                <div style={{ fontSize: '11.5px', marginTop: 4 }}>Try adjusting your search or category filter.</div>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = selectedConversationId === conv.id;
                const isArchived = conv.conversation_type === 'SUPERVISOR_ARCHIVED' || !conv.is_active;
                const isDesk = conv.conversation_type === 'SITUATION_ROOM' || conv.conversation_type === 'LGA_DESK';

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedConversationId(conv.id)}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      border: 'none',
                      borderBottom: '1px solid var(--border-subtle)',
                      background: isSelected ? 'rgba(201, 154, 39, 0.12)' : 'transparent',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    {/* Avatar Initials */}
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: '50%',
                          background: isArchived
                            ? 'var(--border-default)'
                            : isDesk
                            ? 'var(--color-chocolate)'
                            : 'rgba(201, 154, 39, 0.2)',
                          color: isArchived
                            ? 'var(--text-secondary)'
                            : isDesk
                            ? '#FAF8F2'
                            : 'var(--color-deep-chocolate)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: '14px',
                        }}
                      >
                        {conv.participant_name
                          ? conv.participant_name.split(' ').map((n) => n[0]).slice(0, 2).join('')
                          : 'OM'}
                      </div>
                      {/* Status indicator dot */}
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 0,
                          right: 0,
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          border: '2px solid var(--bg-surface)',
                          background: isArchived ? '#9CA3AF' : '#05B169',
                        }}
                      />
                    </div>

                    {/* Metadata */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                        <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {conv.participant_name || conv.title}
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', flexShrink: 0, marginLeft: 6 }}>
                          {conv.last_message_at
                            ? new Date(conv.last_message_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            : ''}
                        </span>
                      </div>

                      {/* Role & Status Badge */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        {isArchived ? (
                          <span className="badge badge-neutral" style={{ fontSize: '12px', padding: '1px 6px' }}>
                            Archived • Reassigned
                          </span>
                        ) : conv.conversation_type === 'SUPERVISOR_ACTIVE' ? (
                          <span className="badge badge-verified" style={{ fontSize: '12px', padding: '1px 6px' }}>
                            Active Supervisor
                          </span>
                        ) : conv.conversation_type === 'SITUATION_ROOM' ? (
                          <span className="badge badge-review" style={{ fontSize: '12px', padding: '1px 6px' }}>
                            Command Desk
                          </span>
                        ) : (
                          <span className="badge badge-neutral" style={{ fontSize: '12px', padding: '1px 6px' }}>
                            Field Unit
                          </span>
                        )}
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {conv.participant_pu || conv.subtitle}
                        </span>
                      </div>

                      {/* Snippet */}
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--text-secondary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {conv.last_message?.content || 'No messages yet in this thread.'}
                      </div>
                    </div>

                    <IconChevronRight size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* ============================================================ */}
        {/* RIGHT PANE: INDIVIDUAL CHAT HISTORY (INNER VIEW) */}
        {/* ============================================================ */}
        <main
          style={{
            flex: 1,
            display:
              !selectedConversationId && typeof window !== 'undefined' && window.innerWidth < 900
                ? 'none'
                : 'flex',
            flexDirection: 'column',
            height: '100%',
            background: 'var(--bg-canvas)',
            position: 'relative',
          }}
          className={!selectedConversationId ? 'hidden md:flex' : 'flex'}
        >
          {activeConversation ? (
            <>
              {/* Inner Chat Top Bar */}
              <div
                style={{
                  padding: '12px 16px',
                  background: 'var(--bg-surface)',
                  borderBottom: '1px solid var(--border-default)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexShrink: 0,
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  {/* Back to Conversations Button (Crucial on Mobile) */}
                  <button
                    type="button"
                    onClick={() => setSelectedConversationId(null)}
                    className="btn btn-secondary btn-sm"
                    style={{
                      padding: '6px 10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontWeight: 700,
                      fontSize: '12px',
                    }}
                  >
                    <IconArrowLeft size={16} />
                    <span>All Chats</span>
                  </button>

                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      background: activeConversation.is_active ? 'var(--color-mustard)' : 'var(--border-default)',
                      color: activeConversation.is_active ? 'var(--color-deep-chocolate)' : 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '13px',
                      flexShrink: 0,
                    }}
                  >
                    {activeConversation.participant_name
                      ? activeConversation.participant_name.split(' ').map((n) => n[0]).slice(0, 2).join('')
                      : 'OM'}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                        {activeConversation.participant_name || activeConversation.title}
                      </span>
                      {activeConversation.conversation_type === 'SUPERVISOR_ARCHIVED' ? (
                        <span className="badge badge-neutral" style={{ fontSize: '12px', padding: '1px 6px' }}>
                          Archived (Reassigned)
                        </span>
                      ) : (
                        <span className="badge badge-verified" style={{ fontSize: '12px', padding: '1px 6px' }}>
                          Active Channel
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {activeConversation.subtitle || activeConversation.participant_role}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  {activeConversation.participant_phone && (
                    <a
                      href={`tel:${activeConversation.participant_phone.replace(/\s+/g, '')}`}
                      className="btn btn-secondary btn-sm"
                      style={{
                        padding: '6px 10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        textDecoration: 'none',
                        fontSize: '12px',
                      }}
                    >
                      <IconPhone size={14} />
                      <span className="hidden sm:inline">Call</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Reassigned Supervisor Historical Handover Banner */}
              {activeConversation.conversation_type === 'SUPERVISOR_ARCHIVED' && (
                <div
                  style={{
                    background: 'rgba(217, 119, 6, 0.1)',
                    borderBottom: '1px solid rgba(217, 119, 6, 0.3)',
                    padding: '12px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <IconAlertTriangle size={18} style={{ color: '#D97706', flexShrink: 0 }} />
                    <div style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
                      <strong>Archived Supervisor Thread:</strong> {activeConversation.reassigned_from_supervisor_name || 'Former Supervisor'} was reassigned at 06:30 AM WAT ({activeConversation.reassigned_reason || 'Zonal Rotation'}). This historical transcript is locked for forensic verification.
                    </div>
                  </div>

                  {/* Quick button to switch to active supervisor */}
                  {conversations.some((c) => c.conversation_type === 'SUPERVISOR_ACTIVE') && (
                    <button
                      type="button"
                      onClick={() => {
                        const activeSup = conversations.find((c) => c.conversation_type === 'SUPERVISOR_ACTIVE');
                        if (activeSup) setSelectedConversationId(activeSup.id);
                      }}
                      className="btn btn-primary btn-sm"
                      style={{ fontSize: '11.5px', fontWeight: 800, padding: '4px 10px' }}
                    >
                      Switch to Active Supervisor &rarr;
                    </button>
                  )}
                </div>
              )}

              {/* Messages Stream */}
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '20px clamp(12px, 3vw, 24px)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                {/* Date Divider Pill */}
                <div style={{ textAlign: 'center', margin: '6px 0 12px' }}>
                  <span
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 9999,
                      padding: '4px 12px',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Election Day • Wednesday, 7 October 2026
                  </span>
                </div>

                {messages.length === 0 ? (
                  <div style={{ margin: 'auto', textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                    <IconMessageSquare size={36} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                    <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>
                      No messages yet in this channel
                    </div>
                    <div style={{ fontSize: '12px', maxWidth: 360, margin: '6px auto 0' }}>
                      {activeConversation.is_active
                        ? 'Type an urgent observation, materials confirmation, or status query below.'
                        : 'This archived channel contains no recorded messages.'}
                    </div>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMe = m.sender_id === mySenderId;

                    return (
                      <div
                        key={m.id}
                        style={{
                          maxWidth: '82%',
                          alignSelf: isMe ? 'flex-end' : 'flex-start',
                          display: 'flex',
                          flexDirection: 'column',
                        }}
                      >
                        <div
                          style={{
                            padding: '12px 16px',
                            background: isMe ? 'var(--color-chocolate)' : 'var(--bg-surface)',
                            color: isMe ? '#FAF8F2' : 'var(--text-primary)',
                            border: '1px solid',
                            borderColor: isMe ? 'var(--color-deep-chocolate)' : 'var(--border-default)',
                            borderRadius: isMe ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                            boxShadow: '0 1px 3px rgba(42, 28, 22, 0.04)',
                            wordBreak: 'break-word',
                          }}
                        >
                          <div
                            style={{
                              fontSize: '12px',
                              fontWeight: 800,
                              color: isMe ? 'var(--color-muted-mustard)' : 'var(--color-warm-brown)',
                              marginBottom: 4,
                            }}
                          >
                            {isMe ? mySenderName : activeConversation.participant_name || 'Supervisor'}
                          </div>

                          <div style={{ fontSize: '13.5px', lineHeight: 1.45 }}>{m.content}</div>

                          {/* Referenced EC8A Result or Incident pill */}
                          {m.referenced_result_id && (
                            <div
                              style={{
                                marginTop: 8,
                                padding: '6px 10px',
                                background: isMe ? 'rgba(255, 255, 255, 0.12)' : 'var(--bg-canvas)',
                                borderRadius: 8,
                                fontSize: '12px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                              }}
                            >
                              <IconFileText size={13} />
                              <span>Referenced Form EC8A Result Sheet Attached</span>
                            </div>
                          )}

                          {/* Timestamp and delivery ticks */}
                          <div
                            style={{
                              fontSize: '12px',
                              opacity: 0.8,
                              marginTop: 6,
                              textAlign: 'right',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'flex-end',
                              gap: 4,
                            }}
                          >
                            <span>
                              {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} WAT
                            </span>
                            {isMe && (
                              <span>
                                {m.message_status === 'READ' ? (
                                  <span style={{ color: isMe ? 'var(--color-muted-mustard)' : '#05B169' }}>✓✓</span>
                                ) : m.message_status === 'DELIVERED' ? (
                                  <span>✓✓</span>
                                ) : (
                                  <span>✓</span>
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div
                style={{
                  padding: '12px clamp(12px, 3vw, 20px)',
                  background: 'var(--bg-surface)',
                  borderTop: '1px solid var(--border-default)',
                  flexShrink: 0,
                }}
              >
                {activeConversation.is_active ? (
                  <>
                    {/* Quick operational template chips */}
                    <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8, marginBottom: 6 }}>
                      {[
                        'PU Verified & Orderly',
                        'Accreditation Ongoing',
                        'Zero BVAS Failures',
                        'Counting Concluded',
                        'Urgent Clarification Needed',
                      ].map((tpl) => (
                        <button
                          key={tpl}
                          type="button"
                          onClick={() => handleQuickTemplate(tpl)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 9999,
                            background: 'var(--bg-canvas)',
                            border: '1px solid var(--border-default)',
                            fontSize: '12px',
                            fontWeight: 600,
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {tpl}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendMessage();
                      }}
                      style={{ display: 'flex', gap: 8 }}
                    >
                      <input
                        type="text"
                        placeholder="Type message to supervisor or command desk..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        className="input"
                        style={{ flex: 1, height: 42, fontSize: '13.5px' }}
                      />
                      <button
                        type="submit"
                        disabled={isSending || !chatInput.trim()}
                        className="btn btn-primary"
                        style={{ height: 42, padding: '0 20px', fontWeight: 800, gap: 6 }}
                      >
                        <IconSend size={15} />
                        <span className="hidden sm:inline">Send</span>
                      </button>
                    </form>
                  </>
                ) : (
                  <div
                    style={{
                      padding: '12px',
                      background: 'var(--bg-canvas)',
                      borderRadius: 10,
                      border: '1px solid var(--border-default)',
                      textAlign: 'center',
                      fontSize: '12.5px',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <IconLock size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }} />
                    This supervisor conversation is locked because <strong>{activeConversation.participant_name}</strong> was reassigned. All past history is preserved above for electoral audit.
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Empty State for Desktop when no chat selected */
            <div
              style={{
                margin: 'auto',
                textAlign: 'center',
                padding: '40px 20px',
                maxWidth: 420,
                color: 'var(--text-secondary)',
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: 'rgba(201, 154, 39, 0.14)',
                  color: 'var(--color-mustard)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                }}
              >
                <IconMessageSquare size={28} />
              </div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px' }}>
                Select a Communication Channel
              </h2>
              <p style={{ fontSize: '13px', lineHeight: 1.5, color: 'var(--text-muted)' }}>
                Select your Active Supervisor, Archived Supervisor, or the State Collation Situation Room from the left pane to view message transcripts and transmit updates.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
