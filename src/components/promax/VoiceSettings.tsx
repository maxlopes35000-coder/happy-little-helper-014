import { useEffect, useState } from 'react';
import { Volume2, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useVoicePreferences, setVoicePreferences } from '@/lib/promax-voice-preferences';
import { voiceGender, selectMaleVoice } from '@/services/promax-voice';
import { speak, stopSpeaking, unlockSpeech } from './ChatTools';

export function VoiceSettings() {
  const prefs = useVoicePreferences();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [status, setStatus] = useState('');
  const [playing, setPlaying] = useState(false);
  useEffect(() => { const refresh = () => setVoices(window.speechSynthesis?.getVoices() ?? []); refresh(); window.speechSynthesis?.addEventListener('voiceschanged', refresh); return () => window.speechSynthesis?.removeEventListener('voiceschanged', refresh); }, []);
  const selected = voices.find(v => v.voiceURI === prefs.voiceURI);
  const automatic = selectMaleVoice(voices, prefs.language);
  const sample = async () => { unlockSpeech(); setPlaying(true); setStatus(''); try { await speak('Olá. Vamos pensar com precisão, avaliar as opções e decidir com calma.'); setStatus('Reprodução terminou. A qualidade depende da voz deste aparelho.'); } catch (e) { setStatus(e instanceof Error ? e.message : 'Não foi possível reproduzir.'); } finally { setPlaying(false); } };
  return <section data-no-mascot className="space-y-4 border-t border-border py-5">
    <h2 className="text-base font-semibold text-foreground">Identidade e voz do PROMAX</h2>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm text-foreground">Voz padrão<select aria-label="Voz padrão do PROMAX" value={prefs.voiceURI} onChange={e => setVoicePreferences({ voiceURI: e.target.value })} className="mt-1 w-full rounded-md border border-border bg-background p-2"><option value="">Automática — masculina; senão melhor voz em português</option>{voices.map(v => <option value={v.voiceURI} key={v.voiceURI}>{v.name} · {v.lang} · {voiceGender(v)}</option>)}</select></label>
      <label className="text-sm text-foreground">Idioma<select aria-label="Idioma da voz" value={prefs.language} onChange={e => setVoicePreferences({ language: e.target.value, voiceURI: '' })} className="mt-1 w-full rounded-md border border-border bg-background p-2"><option value="pt-BR">Português do Brasil</option><option value="pt-PT">Português de Portugal</option><option value="en-US">Inglês</option><option value="es-ES">Espanhol</option></select></label>
      {([['rate', 'Velocidade', 0.5, 1.5], ['pitch', 'Tonalidade', 0.5, 1.5], ['volume', 'Volume', 0, 1]] as const).map(([key, label, min, max]) => <label key={key} className="text-sm text-foreground">{label}: {prefs[key].toFixed(2)}<input aria-label={label} type="range" min={min} max={max} step="0.05" value={prefs[key]} onChange={e => setVoicePreferences({ [key]: Number(e.target.value) })} className="mt-2 block w-full accent-primary" /></label>)}
      <label className="text-sm text-foreground">Estilo de fala<select aria-label="Estilo de fala" value={prefs.style} onChange={e => setVoicePreferences({ style: e.target.value === 'conciso' ? 'conciso' : 'natural' })} className="mt-1 w-full rounded-md border border-border bg-background p-2"><option value="natural">Natural</option><option value="conciso">Pausas mais marcadas</option></select></label>
    </div>
    <p className="text-xs text-muted-foreground" role="status">{prefs.voiceURI && !selected ? 'A voz salva não está disponível neste aparelho; escolha outra.' : selected ? `Selecionada: ${selected.name} — ${voiceGender(selected)} por identificação do nome.` : automatic ? `Automática: ${automatic.voice.name}.` : 'Nenhuma voz masculina identificável pelo nome neste aparelho. O PROMAX vai falar com a melhor voz em português disponível (gênero não confirmado); ouça as vozes da lista e escolha a que soar masculina.'} Tonalidade não muda o gênero da voz.</p>
    <div className="flex flex-wrap gap-4 text-sm"><label className="inline-flex items-center gap-2"><Switch checked={prefs.spokenReplies} onCheckedChange={spokenReplies => setVoicePreferences({ spokenReplies })} aria-label="Respostas faladas" />Respostas faladas</label><label className="inline-flex items-center gap-2"><Switch checked={prefs.continuous} onCheckedChange={continuous => setVoicePreferences({ continuous })} aria-label="Permitir conversa contínua" />Permitir conversa contínua</label></div>
    <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void sample()} disabled={playing}><Volume2 size={16} />Ouvir amostra</Button><Button variant="outline" onClick={() => { stopSpeaking(); setPlaying(false); setStatus('Fala interrompida.'); }}><Square size={16} />Interromper</Button><Button variant="outline" disabled={!automatic} onClick={() => setVoicePreferences({ voiceURI: automatic?.voice.voiceURI ?? '' })}>Selecionar masculina</Button></div>
    {status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}
  </section>;
}
