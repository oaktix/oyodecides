/**
 * Live Reactive Synchronization Helper
 * Uses modern BroadcastChannel API with localStorage storage event fallback
 * to broadcast and listen to state changes across multiple browser tabs and windows
 * without requiring any page refreshes.
 */

export type LiveEventType =
  | 'RESULTS_UPDATED'
  | 'INCIDENT_RECORDED'
  | 'ELECTIONS_UPDATED'
  | 'CANDIDATES_UPDATED'
  | 'SITE_CONTENT_UPDATED'
  | 'ANNOUNCEMENTS_UPDATED'
  | 'USERS_UPDATED'
  | 'LGA_STATUS_UPDATED'
  | 'AGENT_CHECKIN'
  | 'SOS_TRIGGERED'
  | 'SUBMISSION_REJECTED'
  | 'CLARIFICATION_REQUESTED'
  | 'CLARIFICATION_ESCALATED'
  | 'RESULT_CORRECTED'
  | 'AUDIT_APPROVED'
  | 'AUDIT_RESCINDED'
  | 'STATION_READINESS_UPDATED'
  | 'CHAT_MESSAGE_SENT';

export interface LiveSyncEvent {
  type: LiveEventType;
  payload: any;
  timestamp: number;
  originId: string;
}

const CHANNEL_NAME = 'oyo_election_monitor_live_sync';
const FALLBACK_STORAGE_KEY = 'oyo_live_sync_event_ping';

// Generate a random session ID for the current window/tab
const TAB_SESSION_ID = typeof window !== 'undefined'
  ? `tab-${Math.random().toString(36).substring(2, 9)}-${Date.now()}`
  : 'server-session';

let broadcastChannel: BroadcastChannel | null = null;

function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined') return null;
  if (!broadcastChannel && 'BroadcastChannel' in window) {
    try {
      broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    } catch (e) {
      console.warn('BroadcastChannel initialization error, falling back to storage events:', e);
    }
  }
  return broadcastChannel;
}

/**
 * Broadcast an event to all other tabs and views
 */
export function broadcastLiveEvent(type: LiveEventType, payload: any): void {
  if (typeof window === 'undefined') return;

  const event: LiveSyncEvent = {
    type,
    payload,
    timestamp: Date.now(),
    originId: TAB_SESSION_ID,
  };

  // 1. Primary: BroadcastChannel
  const channel = getBroadcastChannel();
  if (channel) {
    try {
      channel.postMessage(event);
    } catch (e) {
      console.warn('Error posting to BroadcastChannel:', e);
    }
  }

  // 2. Fallback: localStorage storage event
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(event));
  } catch (e) {
    // Ignore storage quota or access errors in incognito
  }
}

/**
 * Subscribe to events originating from OTHER tabs/windows
 */
export function subscribeToLiveEvents(
  callback: (event: LiveSyncEvent) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleMessage = (event: MessageEvent) => {
    if (event?.data && event.data.originId !== TAB_SESSION_ID) {
      callback(event.data as LiveSyncEvent);
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === FALLBACK_STORAGE_KEY && event.newValue) {
      try {
        const parsed: LiveSyncEvent = JSON.parse(event.newValue);
        if (parsed && parsed.originId !== TAB_SESSION_ID) {
          callback(parsed);
        }
      } catch (e) {
        // Ignore parse error
      }
    }
  };

  const channel = getBroadcastChannel();
  if (channel) {
    channel.addEventListener('message', handleMessage);
  }
  window.addEventListener('storage', handleStorage);

  return () => {
    if (channel) {
      channel.removeEventListener('message', handleMessage);
    }
    window.removeEventListener('storage', handleStorage);
  };
}
