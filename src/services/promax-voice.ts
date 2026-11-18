export type VoiceInfo = { name: string; lang: string; voiceURI: string; localService: boolean };
const MALE = /\b(antonio|antônio|daniel|felipe|donato|fabio|fábio|humberto|julio|júlio|nicolau|valerio|valério|thiago|ricardo|duarte|cristiano|ptd|male|masculino|homem)\b/i;
const FEMALE = /\b(francisca|maria|luciana|joana|fernanda|helena|leila|let[ií]cia|manuela|yara|giovanna|brenda|elza|raquel|thalita|camila|vit[oó]ria|female|feminina|mulher)\b/i;
export function voiceGender(v: VoiceInfo): 'masculina' | 'feminina' | 'não identificado' {
  if (FEMALE.test(v.name)) return 'feminina';
  return MALE.test(v.name) ? 'masculina' : 'não identificado';
}
export function selectMaleVoice<T extends VoiceInfo>(voices: T[], language = 'pt-BR'): { voice: T; male: true } | null {
  const base = language.toLowerCase().split('-')[0];
  const candidates = voices.filter(v => voiceGender(v) === 'masculina' && v.lang.toLowerCase().replace('_', '-').split('-')[0] === base);
  const score = (v: T) => (v.lang.toLowerCase().replace('_', '-') === language.toLowerCase() ? 100 : 0) + (/natural|online|neural|enhanced/i.test(v.name) ? 20 : 0);
  const voice = candidates.sort((a, b) => score(b) - score(a))[0];
  return voice ? { voice, male: true } : null;
}
/** Voice actually used to speak: male-identified first; otherwise a voice in the same language whose gender is NOT claimed (better than silence). */
export function selectSpeakingVoice<T extends VoiceInfo>(voices: T[], language = 'pt-BR'): { voice: T; male: boolean } | null {
  const male = selectMaleVoice(voices, language);
  if (male) return male;
  const base = language.toLowerCase().split('-')[0];
  const norm = (v: T) => v.lang.toLowerCase().replace('_', '-');
  const same = voices.filter(v => norm(v).split('-')[0] === base && voiceGender(v) !== 'feminina');
  const pool = same.length ? same : voices.filter(v => norm(v).split('-')[0] === base);
  const score = (v: T) => (norm(v) === language.toLowerCase() ? 100 : 0) + (/natural|online|neural|enhanced|google/i.test(v.name) ? 20 : 0) + (v.localService ? 0 : 5);
  const voice = [...pool].sort((a, b) => score(b) - score(a))[0];
  return voice ? { voice, male: false } : null;
}
export type PromaxVoicePreferences = { voiceURI: string; language: string; rate: number; pitch: number; volume: number; spokenReplies: boolean; continuous: boolean; style: 'natural' | 'conciso' };
export const DEFAULT_VOICE: PromaxVoicePreferences = { voiceURI: '', language: 'pt-BR', rate: 0.98, pitch: 0.9, volume: 1, spokenReplies: false, continuous: true, style: 'natural' };
export function normalizeVoicePreferences(value: Partial<PromaxVoicePreferences>): PromaxVoicePreferences {
  const number = (n: unknown, low: number, high: number, fallback: number) => typeof n === 'number' && Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : fallback;
  return { voiceURI: typeof value.voiceURI === 'string' ? value.voiceURI.slice(0, 300) : '', language: typeof value.language === 'string' && /^[a-z]{2}(?:-[A-Z]{2})?$/.test(value.language) ? value.language : 'pt-BR', rate: number(value.rate, 0.5, 1.5, DEFAULT_VOICE.rate), pitch: number(value.pitch, 0.5, 1.5, DEFAULT_VOICE.pitch), volume: number(value.volume, 0, 1, DEFAULT_VOICE.volume), spokenReplies: value.spokenReplies === true, continuous: value.continuous !== false, style: value.style === 'conciso' ? 'conciso' : 'natural' };
}
