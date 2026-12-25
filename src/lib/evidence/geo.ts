import type { GeoStamp, GeoStatus } from './types';

// Location stamps from the phone. GPS needs no internet, but the first fix can take a minute or
// more, so the agent console keeps a watch running and a stamp can usually be given at once.

const CLOCK_KEY = 'oyo_clock_offset';
const FRESH_MS = 30_000;
const GOOD_ACCURACY_M = 100;
/** How long a precise fix wins over a vaguer newer one. Short, so movement is never missed. */
const PRECISE_MS = 10_000;

let latest: GeolocationPosition | null = null;
let problem: GeoStatus | null = null;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((fn) => fn());

function remember(position: GeolocationPosition) {
  // Keep a precise recent fix rather than swapping it for a vague one from a phone mast
  const keepOld =
    latest &&
    position.timestamp - latest.timestamp < PRECISE_MS &&
    latest.coords.accuracy < position.coords.accuracy;
  if (!keepOld) latest = position;
  problem = null;
  notify();
}

function fail(error: GeolocationPositionError) {
  problem = error.code === 1 ? 'DENIED' : error.code === 3 ? 'TIMEOUT' : 'UNAVAILABLE';
  notify();
}

/** Keeps the location up to date until the returned function is called. */
export function watchLocation(): () => void {
  if (!('geolocation' in navigator)) {
    problem = 'UNSUPPORTED';
    notify();
    return () => {};
  }
  const id = navigator.geolocation.watchPosition(remember, fail, { enableHighAccuracy: true, maximumAge: 10_000 });
  return () => navigator.geolocation.clearWatch(id);
}

export interface LocationState {
  problem: GeoStatus | null;
  accuracy_m: number | null;
}

let state: LocationState = { problem: null, accuracy_m: null };

export function locationState(): LocationState {
  const accuracy_m = latest ? Math.round(latest.coords.accuracy) : null;
  if (state.problem !== problem || state.accuracy_m !== accuracy_m) state = { problem, accuracy_m };
  return state;
}

export function onLocationChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function requestFix(maxWait: number): Promise<void> {
  return new Promise((resolve) => {
    // The browser's own timeout does not run while its permission question is showing
    const giveUp = setTimeout(resolve, maxWait);
    const done = () => {
      clearTimeout(giveUp);
      resolve();
    };
    navigator.geolocation.getCurrentPosition(
      (position) => { remember(position); done(); },
      (error) => { fail(error); done(); },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: maxWait },
    );
  });
}

/** Where the phone is now. Never fails: without a location, the stamp says why. */
export async function takeStamp(maxWait = 10_000): Promise<GeoStamp> {
  const asked = Date.now();
  const supported = 'geolocation' in navigator;
  const fresh = () => latest !== null && asked - latest.timestamp < FRESH_MS;
  if (supported && !(fresh() && latest!.coords.accuracy <= GOOD_ACCURACY_M)) await requestFix(maxWait);

  const clock = readClock();
  const status: GeoStatus = !supported ? 'UNSUPPORTED' : fresh() ? 'OK' : latest ? 'LAST_KNOWN' : problem ?? 'TIMEOUT';
  const coords = latest?.coords;
  return {
    status,
    latitude: coords?.latitude ?? null,
    longitude: coords?.longitude ?? null,
    accuracy_m: coords ? Math.round(coords.accuracy) : null,
    altitude_m: coords?.altitude != null ? Math.round(coords.altitude) : null,
    fix_at: latest ? new Date(latest.timestamp).toISOString() : null,
    device_at: new Date(asked).toISOString(),
    clock_offset_ms: clock?.offset_ms ?? null,
    clock_checked_at: clock?.checked_at ?? null,
    online: navigator.onLine,
  };
}

function readClock(): { offset_ms: number; checked_at: string } | null {
  try {
    return JSON.parse(localStorage.getItem(CLOCK_KEY) || 'null');
  } catch {
    return null;
  }
}

/** Measures how far the phone's clock is from the server's, for stamps taken offline later. */
export async function checkClock(): Promise<void> {
  try {
    const sent = Date.now();
    const res = await fetch('/api/time', { cache: 'no-store' });
    const { now } = await res.json();
    const received = Date.now();
    if (typeof now !== 'number') return;
    const offset_ms = Math.round(now - (sent + received) / 2);
    localStorage.setItem(CLOCK_KEY, JSON.stringify({ offset_ms, checked_at: new Date(now).toISOString() }));
  } catch {
    // Offline: the last measurement stands
  }
}
