import { useSyncExternalStore } from 'react';
import { DEFAULT_VOICE, normalizeVoicePreferences, type PromaxVoicePreferences } from '@/services/promax-voice';
const KEY = 'ninja.promax.voice.v1';
const EVENT = 'ninja:voice-preferences';
let cachedRaw: string | null | undefined;
let cached = DEFAULT_VOICE;
export function getVoicePreferences(): PromaxVoicePreferences {
  if (typeof window === 'undefined') return DEFAULT_VOICE;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== cachedRaw) { cachedRaw = raw; cached = normalizeVoicePreferences(raw ? JSON.parse(raw) : { spokenReplies: localStorage.getItem('ninja.chat.voz') === '1' }); }
  } catch { return cached; }
  return cached;
}
export function setVoicePreferences(patch: Partial<PromaxVoicePreferences>) {
  if (typeof window === 'undefined') return;
  const next = normalizeVoicePreferences({ ...getVoicePreferences(), ...patch });
  try { cachedRaw = JSON.stringify(next); localStorage.setItem(KEY, cachedRaw); } catch { /* remains usable in this session */ }
  cached = next;
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(callback: () => void) { window.addEventListener(EVENT, callback); window.addEventListener('storage', callback); return () => { window.removeEventListener(EVENT, callback); window.removeEventListener('storage', callback); }; }
export function useVoicePreferences() { return useSyncExternalStore(subscribe, getVoicePreferences, () => DEFAULT_VOICE); }
