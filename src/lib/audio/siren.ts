/**
 * Web Audio API Urgent Civic Siren Synthesizer
 * Plays an authentic two-tone alternating emergency siren
 * without needing external audio files or network requests.
 */

let audioCtx: AudioContext | null = null;
let sirenOscillator: OscillatorNode | null = null;
let sirenGain: GainNode | null = null;
let sirenInterval: any = null;
let isSirenPlaying = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/** Call from a click so the browser allows the alarm to sound later. */
export function unlockSiren(): void {
  getAudioContext();
}

export function playSosAlarmSiren(durationMs: number = 15000): () => void {
  if (typeof window === 'undefined') return () => {};
  
  // If already playing, return current stop function
  if (isSirenPlaying) {
    return stopSosAlarmSiren;
  }

  try {
    const ctx = getAudioContext();
    if (!ctx) return () => {};

    // Create oscillator and gain
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, ctx.currentTime); // High pitch (A5)

    // Soft master volume with attack envelope
    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    sirenOscillator = osc;
    sirenGain = gain;
    isSirenPlaying = true;

    // Alternate frequency between 880Hz and 660Hz every 280ms
    let isHigh = true;
    sirenInterval = setInterval(() => {
      if (!ctx || !sirenOscillator) return;
      isHigh = !isHigh;
      const freq = isHigh ? 880 : 620;
      sirenOscillator.frequency.cancelScheduledValues(ctx.currentTime);
      sirenOscillator.frequency.setTargetAtTime(freq, ctx.currentTime, 0.04);
    }, 280);

    // Auto-stop after duration
    if (durationMs > 0) {
      setTimeout(() => {
        stopSosAlarmSiren();
      }, durationMs);
    }
  } catch (err) {
    console.warn('Web Audio SOS siren playback error:', err);
  }

  return stopSosAlarmSiren;
}

export function stopSosAlarmSiren(): void {
  if (sirenInterval) {
    clearInterval(sirenInterval);
    sirenInterval = null;
  }

  if (sirenGain && audioCtx) {
    try {
      sirenGain.gain.cancelScheduledValues(audioCtx.currentTime);
      sirenGain.gain.setValueAtTime(sirenGain.gain.value, audioCtx.currentTime);
      sirenGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.15);
    } catch {
      // Ignore ramp error
    }
  }

  setTimeout(() => {
    if (sirenOscillator) {
      try {
        sirenOscillator.stop();
        sirenOscillator.disconnect();
      } catch {
        // Ignore disconnect error
      }
      sirenOscillator = null;
    }
    sirenGain = null;
    isSirenPlaying = false;
  }, 180);
}

export function isSosAlarmPlaying(): boolean {
  return isSirenPlaying;
}
