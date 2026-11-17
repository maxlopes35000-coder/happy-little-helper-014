import { describe, expect, it } from 'vitest';
import { normalizeVoicePreferences, selectMaleVoice, voiceGender } from './promax-voice';
const v = (name: string, lang = 'pt-BR') => ({ name, lang, voiceURI: name, localService: true });
describe('PROMAX voice policy', () => {
 it('never auto-selects female or unclassified device voices', () => { expect(selectMaleVoice([v('Francisca Natural'), v('Google português')])).toBeNull(); });
 it('prioritizes Brazilian male before Portugal natural', () => { expect(selectMaleVoice([v('Duarte Natural', 'pt-PT'), v('Antonio')])?.voice.name).toBe('Antonio'); });
 it('does not treat female label as male substring', () => { expect(voiceGender(v('female voice'))).toBe('feminina'); });
 it('persists explicit voice and respects valid rate pitch volume', () => { expect(normalizeVoicePreferences({ voiceURI:'Antonio', rate:0.85, pitch:0.8, volume:0.65, spokenReplies:true, continuous:false }).voiceURI).toBe('Antonio'); expect(normalizeVoicePreferences({rate:0.85,pitch:0.8,volume:0.65,continuous:false})).toMatchObject({rate:0.85,pitch:0.8,volume:0.65,continuous:false}); });
 it('clamps unsafe playback inputs', () => { expect(normalizeVoicePreferences({rate:99,pitch:-1,volume:4})).toMatchObject({rate:1.5,pitch:0.5,volume:1}); });
});
