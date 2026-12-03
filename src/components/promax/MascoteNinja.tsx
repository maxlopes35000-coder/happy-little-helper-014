import { zonasProibidas, posicaoSegura, candidatos, trilhasLivres } from './vivo/zonas';
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import './promax.css';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useVoicePreferences, setVoicePreferences } from '@/lib/promax-voice-preferences';
import { COMPORTAMENTOS, dicasDa, tela } from './dados';
import { criarMotor, escolherEntrada, sementeDaAba, type Escolha } from './motor';
import { speak, stopSpeaking, unlockSpeech, useSpeaking, useHandsFree, useHoldMic } from './ChatTools';

type Props = {
  rota: string;                                   // ex.: location.pathname
  onPerguntar?: (texto: string, ctx: { rota: string; voz?: boolean }) => Promise<string>; // liga na Edge Function ia_responder (modo rápido)
  onAbrirConversa?: () => void;                   // navega para /conversa-ia
  falar?: (texto: string) => void;                // voz premium opcional (Edge Function ia_voz); padrão: voz do navegador
  extras?: string[]; // perguntas rápidas extras (ex.: Cérebro do Projeto)
  onCarregarHistorico?: () => Promise<{ de: 'eu' | 'pm'; t: string }[]>;
  forcar?: string; forcarEntrada?: string;        // só para teste visual
};
const LS = {
  ler<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  gravar(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento: segue sem salvar */ } },
};
const W = 92, H = 108, M = 10;

export default function MascoteNinja({ rota, extras, onPerguntar, onAbrirConversa, onCarregarHistorico, falar, forcar, forcarEntrada }: Props) {
  const u = useId().replace(/:/g, '');
  const motor = useMemo(() => criarMotor(COMPORTAMENTOS, sementeDaAba()), []);
  const reduzido = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cfg = useRef(LS.ler('promax:cfg', { voz: true, dicas: true, fixo: false, silencioAte: 0 }));
  const [s, setS] = useState<Escolha | null>(null);
  const [ev, setEv] = useState<string | null>(null);          // estado por evento: celebrar, alerta, pensar, erro, ouvir, falar
  const [piscar, setPiscar] = useState(false);
  const [rp, setRp] = useState(3.9);
  useEffect(() => { setRp(3.2 + Math.random() * 1.4); }, []);
  const [aberto, setAberto] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const [bolha, setBolha] = useState('');
  const [msgs, setMsgs] = useState<{ de: 'eu' | 'pm'; t: string }[]>([]);
  const voicePrefs = useVoicePreferences();
  const sending = useRef(false);
  useEffect(() => {
    let active = true;
    const refresh = () => { if (sending.current || !onCarregarHistorico) return; void onCarregarHistorico().then(history => { if (active && !sending.current) setMsgs(history); }).catch(() => { if (active) toast.error('Não foi possível carregar a conversa compartilhada.'); }); };
    if (aberto) refresh();
    window.addEventListener('ninja:chat-updated', refresh);
    return () => { active = false; window.removeEventListener('ninja:chat-updated', refresh); };
  }, [aberto, onCarregarHistorico]);
  const [texto, setTexto] = useState('');
  const [ouvindo, setOuvindo] = useState(false);
  const [pos, setPos] = useState({ x: -200, y: -200 });
  const [lado, setLado] = useState<'d' | 'e'>('d');
  const [ent, setEnt] = useState<string>('');
  const raiz = useRef<HTMLDivElement>(null);
  const ultimo = useRef(Date.now());
  const rotaRef = useRef(rota); rotaRef.current = rota;
  const quietoAte = useRef(0);
  const pausado = useRef(false); pausado.current = aberto || arrastando || !!ev || !!forcar;
  const rec = useRef<unknown>(null);

  const limites = () => ({ w: innerWidth, h: innerHeight });
  const colocar = useCallback((fx: number, fy: number) => {
    const { w, h } = limites();
    const alvo = { x: fx >= 0.5 ? w - W - M : M, y: Math.min(h - H - M, Math.max(M, fy * h)) };
    const q = posicaoSegura(alvo, zonasProibidas(raiz.current), { w, h }, { w: W, h: H });
    setPos({ x: q.x, y: q.y }); setLado(q.x + W / 2 >= w / 2 ? 'd' : 'e');
  }, []);

  // entrada diferente a cada aba/tela; posição inicial sorteada por aba, salvo se o dono fixou
  useEffect(() => {
    const salvo = LS.ler<{ fx: number; fy: number } | null>('promax:pos', null);
    const sorteio = ([[1, .78], [0, .78], [1, .45], [0, .45]] as const)[Math.floor(motor.rnd() * 4)] ?? [1, .78] as const;
    if (cfg.current.fixo && salvo) colocar(salvo.fx, salvo.fy); else colocar(sorteio[0], sorteio[1]);
    const e = forcarEntrada || escolherEntrada(motor.rnd, LS.ler<string | null>('promax:ultimaEntrada', null));
    LS.gravar('promax:ultimaEntrada', e); setEnt(e ?? ''); const t = setTimeout(() => setEnt(''), 1500);
    const rs = () => setPos(p => ({ x: Math.min(p.x, innerWidth - W - M), y: Math.min(p.y, innerHeight - H - M) }));
    addEventListener('resize', rs); return () => { clearTimeout(t); removeEventListener('resize', rs); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- entrada sorteada só ao montar; posição/config lidas por ref

  // D4: sai da frente de campos, janelas e áreas data-no-mascot (foco, digitação, janela abrindo, tamanho)
  useEffect(() => {
    let raf = 0;
    const desviar = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      if (arr.current?.ativo) return;
      setPos((p) => { const z = zonasProibidas(raiz.current); const q = posicaoSegura(p, z, { w: innerWidth, h: innerHeight }, { w: W, h: H });
        if (q.x === p.x && q.y === p.y) return p; setLado(q.x + W / 2 >= innerWidth / 2 ? 'd' : 'e'); return { x: q.x, y: q.y }; });
    }); };
    const digitou = () => { quietoAte.current = Date.now() + 8000; desviar(); };
    addEventListener('focusin', digitou); addEventListener('input', digitou, true); addEventListener('resize', desviar); addEventListener('scroll', desviar, { passive: true, capture: true });
    const mo = new MutationObserver((ms) => { if (ms.some((m) => [...m.addedNodes].some((n) => n instanceof Element && (n.matches('[role=dialog],[data-no-mascot]') || !!n.querySelector('[role=dialog],[data-no-mascot]'))))) desviar(); });
    mo.observe(document.body, { childList: true, subtree: true });
    const t = setTimeout(desviar, 1600);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); mo.disconnect(); removeEventListener('focusin', digitou); removeEventListener('input', digitou, true); removeEventListener('resize', desviar); removeEventListener('scroll', desviar, { capture: true }); };
  }, []);

  // motor: escolhe o próximo comportamento, sem repetir
  useEffect(() => {
    if (reduzido || forcar) return; let vivo = true, t: number;
    const passo = () => {
      if (!vivo) return;
      if (document.hidden || pausado.current || Date.now() < quietoAte.current) { t = window.setTimeout(passo, 2500); return; }
      const e = motor.escolher({ hora: new Date().getHours(), rota: rotaRef.current, ociosoMs: Date.now() - ultimo.current });
      setS(e);
      if (e.id === 'teleporte' && !cfg.current.fixo) window.setTimeout(() => {
        const alvos = candidatos(trilhasLivres({ w: innerWidth, h: innerHeight }, { w: W, h: H }), { w: W, h: H }, 96);
        const a = alvos[Math.floor(motor.rnd() * alvos.length)];
        if (!a || Date.now() < quietoAte.current) return;
        const q = posicaoSegura(a, zonasProibidas(raiz.current), { w: innerWidth, h: innerHeight }, { w: W, h: H });
        if (raiz.current) raiz.current.style.transition = 'none';
        setPos({ x: q.x, y: q.y }); setLado(q.x + W / 2 >= innerWidth / 2 ? 'd' : 'e');
        requestAnimationFrame(() => requestAnimationFrame(() => { if (raiz.current) raiz.current.style.transition = ''; }));
      }, e.dur / 2);
      t = window.setTimeout(() => { setS(null); t = window.setTimeout(passo, motor.pausa()); }, e.dur);
    };
    t = window.setTimeout(passo, 2500 + motor.rnd() * 3500); return () => { vivo = false; clearTimeout(t); };
  }, [motor, reduzido, forcar]);
  useEffect(() => { if (forcar) setS({ id: forcar, dur: COMPORTAMENTOS.find((c) => c.id === forcar)?.dur[1] ?? 99999, vel: 1, espelho: false }); }, [forcar]);

  // piscar (independente)
  useEffect(() => {
    if (reduzido) return; let t: number, vivo = true;
    const p = () => { if (!vivo) return; setPiscar(true); window.setTimeout(() => setPiscar(false), 120);
      t = window.setTimeout(p, motor.rnd() < 0.15 ? 300 : 2200 + motor.rnd() * 4300); };
    t = window.setTimeout(p, 2000); return () => { vivo = false; clearTimeout(t); };
  }, [motor, reduzido]);

  // olhos seguem o cursor (sem re-renderizar)
  useEffect(() => {
    let raf = 0; const mv = (e: PointerEvent) => { ultimo.current = Date.now(); if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; const el = raiz.current; if (!el) return; const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .4), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 300);
        el.style.setProperty('--lx', String((dx / d) * k)); el.style.setProperty('--ly', String((dy / d) * k)); }); };
    addEventListener('pointermove', mv, { passive: true }); return () => removeEventListener('pointermove', mv);
  }, []);

  // reage a eventos reais do app: window.dispatchEvent(new CustomEvent('promax:evento', { detail: { tipo, texto } }))
  useEffect(() => {
    const h = (e: Event) => { const d = (e as CustomEvent).detail || {}; const m: Record<string, [string, number]> = {
      venda: ['celebrar', 2600], meta: ['celebrar', 2600], alerta: ['alerta', 2400], erro: ['erro', 2600], coleta_ok: ['positivo', 1800], pensando: ['pensar', 0] };
      if (d.tipo === 'pensando_fim') { setEv(null); if (d.texto) mostrar(String(d.texto)); return; }
      const x = m[d.tipo]; if (!x) return; if (Date.now() < cfg.current.silencioAte) return;
      if (x[0] === 'positivo') { setS({ id: 'positivo', dur: 1800, vel: 1, espelho: false }); setTimeout(() => setS(null), 1800); }
      else { setEv(x[0]); if (x[1]) setTimeout(() => setEv(null), x[1]); }
      if (d.texto) mostrar(String(d.texto)); };
    addEventListener('promax:evento', h); return () => removeEventListener('promax:evento', h);
  }, []);

  const mostrar = (t: string) => { if (Date.now() < cfg.current.silencioAte) return; setBolha(t); window.setTimeout(() => setBolha(b => (b === t ? '' : b)), 7000); };
  // dica da tela: no máximo uma a cada ~3 min, sem repetir até acabar o baralho
  const baralho = useRef<string[]>([]);
  useEffect(() => {
    baralho.current = [];
    if (!cfg.current.dicas) return; const t = window.setInterval(() => {
      if (document.hidden || pausado.current || Date.now() < quietoAte.current || Date.now() - ultimo.current < 15000 && false) return;
      if (!baralho.current.length) baralho.current = [...dicasDa(rotaRef.current)].sort(() => motor.rnd() - 0.5);
      const dica = baralho.current.pop(); if (dica) mostrar(dica); }, 180000 + motor.rnd() * 60000);
    const primeiro = window.setTimeout(() => { baralho.current = [...dicasDa(rota)].sort(() => motor.rnd() - 0.5); const dica = baralho.current.pop(); if (dica) mostrar(dica); }, 12000);
    return () => { clearInterval(t); clearTimeout(primeiro); };
  }, [rota]); // eslint-disable-line react-hooks/exhaustive-deps -- baralho reinicia só quando a rota muda; o resto é lido por ref

  // arrastar (Pointer Events) e clicar
  const arr = useRef({ x0: 0, y0: 0, ox: 0, oy: 0, mov: false, ativo: false });
  const baixo = (e: React.PointerEvent) => { (e.target as Element).setPointerCapture(e.pointerId);
    arr.current = { x0: e.clientX, y0: e.clientY, ox: e.clientX - pos.x, oy: e.clientY - pos.y, mov: false, ativo: true }; ultimo.current = Date.now(); };
  const move = (e: React.PointerEvent) => { const a = arr.current; if (!a.ativo) return;
    if (!a.mov && Math.hypot(e.clientX - a.x0, e.clientY - a.y0) > 6) { a.mov = true; setArrastando(true); setS(null); }
    if (a.mov) setPos({ x: Math.min(innerWidth - W, Math.max(0, e.clientX - a.ox)), y: Math.min(innerHeight - H, Math.max(0, e.clientY - a.oy)) }); };
  const solto = (e: React.PointerEvent) => { const a = arr.current; if (!a.ativo) return; a.ativo = false;
    if (!a.mov) { setAberto(o => !o); return; }
    setArrastando(false); const fx = (pos.x + W / 2) / innerWidth >= 0.5 ? 1 : 0, fy = pos.y / innerHeight; colocar(fx, fy); LS.gravar('promax:pos', { fx, fy }); };

  // conversa rápida + voz
  const enviar = async (t: string, porVoz = false) => { t = t.trim(); if (!t || sending.current) return; sending.current = true; setTexto(''); setMsgs(m => [...m, { de: 'eu', t }]); setEv('pensar');
    try { const r = onPerguntar ? await onPerguntar(t, { rota, voz: porVoz }) : 'A Ninja AI ainda não está conectada aqui. Conecte em Ninja AI > Sala de controle.';
      setMsgs(m => [...m, { de: 'pm', t: r }]); if (!chamada.muted && (porVoz || voicePrefs.spokenReplies || chamada.on)) dizer(r); } catch { setMsgs(m => [...m, { de: 'pm', t: 'Não consegui responder agora. Tente de novo em instantes.' }]); }
    sending.current = false; setEv(null); window.dispatchEvent(new Event('ninja:chat-updated')); };
  const dizer = (t: string) => {
    if (falar) { falar(t); return; }
    void speak(t).catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Falha na voz.'));
  };
  const mic = useHoldMic(t => { unlockSpeech(); void enviar(t, true); });
  const chamada = useHandsFree(t => void enviar(t, true), ev === 'pensar');
  useEffect(() => { if (ouvindo) setEv('ouvir'); }, [ouvindo]);
  useEffect(() => { if (mic.state === 'rec') setEv('ouvir'); else setEv(e => (e === 'ouvir' ? null : e)); }, [mic.state]);
  const speaking = useSpeaking();
  const estado = forcar ? forcar : arrastando ? 'carregado' : speaking ? 'falar' : chamada.on && chamada.phase === 'ouvindo' ? 'ouvir' : ev || (s?.id ?? 'idle');
  const olhos = ['dormir', 'meditar', 'bocejar', 'alongar'].includes(estado) ? (estado === 'dormir' || estado === 'bocejar' ? 'sono' : 'fechado')
    : ['celebrar', 'acenar', 'positivo', 'dancar', 'cha', 'pular', 'mortal', 'falar'].includes(estado) ? 'feliz' : 'normal';
  const sugestoes = [...(extras ?? []), ...(rota.includes('radar') ? ['O que está em alta hoje?', 'Como leio o globo?'] : rota.includes('ad-library') ? ['Como escolher um anúncio para modelar?'] : ['O que posso fazer nesta tela?', 'Qual o próximo passo?'])].slice(0, 6);
  const estilo = { transform: `translate3d(${pos.x}px,${pos.y}px,0)`, '--d': `${s?.dur ?? 3000}ms`, '--v': s?.vel ?? 1, '--lx': 0, '--ly': 0 } as React.CSSProperties;
  const cima = pos.y > 360, abre = lado === 'd' ? 'e' : 'd';

  return (
    <div ref={raiz} className="pm-wrap" style={estilo} data-arr={arrastando ? 1 : 0} data-lado={lado} onPointerDown={baixo} onPointerMove={move} onPointerUp={solto}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setAberto(o => !o); } if (e.key === 'Escape') setAberto(false); }}
      role="button" tabIndex={0} aria-label="PROMAX, assistente. Clique para perguntar. Arraste para mover." aria-expanded={aberto}>
      {bolha && !aberto && <div className="pm-bolha" role="status">{bolha}</div>}
      <div className="pm-ent" data-ent={ent}>
        <div className="pm" data-s={estado} data-e={olhos} data-b={piscar ? 1 : 0} data-esp={s?.espelho ? 1 : 0} style={{ '--rp': `${rp}s` } as React.CSSProperties}>
          <Figura u={u} />
        </div>
      </div>
      {aberto && (
        <div className={`pm-painel ${cima ? 'cima' : 'baixo'} ${abre}`} role="dialog" aria-label="Conversa rápida com o PROMAX" onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') setAberto(false); }}>
          <header><b>PROMAX</b><span>{tela(rota)}</span><button onClick={() => setAberto(false)} aria-label="Fechar">×</button></header>
          <div className="pm-msgs">{msgs.length === 0 && <p className="pm-vazio">Oi! Sobre o que vamos conversar?</p>}
            {msgs.map((m, i) => <p key={i} className={m.de}>{m.t}</p>)}{ev === 'pensar' && <p className="pm">pensando…</p>}</div>
          <button type="button" className={`pm-chamada ${chamada.on ? 'on' : ''}`} onClick={chamada.toggle} aria-pressed={chamada.on}
            aria-label={chamada.on ? `Chamada ${chamada.phase}. Toque para encerrar` : 'Começar chamada de voz com o PROMAX'}>
            {chamada.on ? `● Chamada: ${chamada.phase} — tocar para encerrar` : '📞 Começar chamada com o PROMAX'}</button>
          {chamada.on && <Button type="button" variant="outline" onClick={chamada.toggleMute}>{chamada.muted ? 'Retomar microfone' : 'Silenciar microfone'}</Button>}
          {speaking && <Button type="button" variant="outline" onClick={stopSpeaking}>Interromper fala</Button>}
          <Link to="/teste-microfone" className="text-xs text-muted-foreground underline">Identidade e voz do PROMAX</Link>
          {mic.state === 'rec' && <p className="pm-vazio" role="status">Gravando… toque de novo para enviar.</p>}
          <div className="pm-chips">{sugestoes.map(x => <button key={x} onClick={() => enviar(x)}>{x}</button>)}</div>
          <form onSubmit={e => { e.preventDefault(); enviar(texto); }}>
            <input value={texto} onChange={e => setTexto(e.target.value)} placeholder="Pergunte ou fale…" aria-label="Sua pergunta" />
            <button type="button" disabled={chamada.on || ev === 'pensar' || mic.state === 'busy'} {...mic.props} onPointerDownCapture={() => unlockSpeech()} className={mic.state !== 'idle' ? 'on' : ''} aria-label={mic.state === 'rec' ? 'Ouvindo: toque de novo para enviar' : mic.state === 'busy' ? 'Entendendo o áudio' : 'Toque uma vez para falar'} title="Toque uma vez e fale. Toque de novo para enviar.">{mic.state === 'busy' ? '…' : mic.state === 'rec' ? '■' : '🎙'}</button><button type="submit" aria-label="Enviar">➤</button>
          </form>
          <footer><button onClick={onAbrirConversa}>Abrir conversa completa</button>
            <button onClick={() => { cfg.current = { ...cfg.current, silencioAte: Date.now() + 3600000 }; LS.gravar('promax:cfg', cfg.current); setBolha(''); }}>Silenciar 1h</button>
            <button onClick={() => { setVoicePreferences({ spokenReplies: !voicePrefs.spokenReplies }); if (voicePrefs.spokenReplies) stopSpeaking(); }}>{voicePrefs.spokenReplies ? 'Voz: ligada' : 'Voz: desligada'}</button></footer>
        </div>)}
    </div>
  );
}

// ---- Arte: ninja original, preto + prata, olhos azul-gelo ----
export function Figura({ u }: { u: string }) {
  const g = (n: string) => `url(#${u}-${n})`;
  return (
    <svg className="pm-svg" viewBox="0 0 120 140" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${u}-p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F2F5FA" /><stop offset="1" stopColor="#8E96A3" /></linearGradient>
        <radialGradient id={`${u}-c`} cx=".38" cy=".28" r=".95"><stop offset="0" stopColor="#222a36" /><stop offset="1" stopColor="#07090D" /></radialGradient>
        <radialGradient id={`${u}-o`}><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#BFE3FF" /><stop offset="1" stopColor="#7AA2F7" /></radialGradient>
        <path id={`${u}-sh`} d="M0-8 2.2-2.2 8 0 2.2 2.2 0 8-2.2 2.2-8 0-2.2-2.2Z" />
      </defs>
      <ellipse className="sombra" cx="60" cy="134" rx="26" ry="5" fill="#000" opacity=".45" />
      <g className="pm-flip"><g className="rsp"><g className="raiz"><g id={`${u}-fig`}>
        <circle className="anel" cx="60" cy="82" r="46" fill="none" stroke="#BFE3FF" strokeWidth="1.2" />
        <g className="cachecol"><path d="M44 74Q60 82 76 74L77 80Q60 90 43 80Z" fill={g('p')} /><path className="ponta" d="M74 76Q92 74 104 86Q94 84 90 94Q86 82 74 82Z" fill="#C9CED6" stroke="#6B7380" strokeWidth=".6" /></g>
        <g className="pernas"><g className="perna e"><rect x="46" y="106" width="12" height="22" rx="6" fill="#0B0D12" stroke="#2A303B" /><ellipse cx="51" cy="130" rx="8" ry="4" fill={g('p')} /></g>
          <g className="perna d"><rect x="62" y="106" width="12" height="22" rx="6" fill="#0B0D12" stroke="#2A303B" /><ellipse cx="69" cy="130" rx="8" ry="4" fill={g('p')} /></g></g>
        <g className="corpo"><path d="M44 80Q60 74 76 80L78 108Q60 114 42 108Z" fill="#10141B" stroke="#2A303B" /><rect x="42.5" y="95" width="35" height="7" rx="2" fill={g('p')} /><rect x="56" y="94" width="8" height="9" rx="2" fill="#0B0D12" stroke="#C9CED6" strokeWidth=".8" /></g>
        <g className="cabeca">
          <path className="fita" d="M31 36Q14 38 8 54Q22 47 32 46Z" fill="#C9CED6" stroke="#6B7380" strokeWidth=".5" />
          <circle cx="60" cy="48" r="30" fill={g('c')} stroke="#323a47" strokeWidth="1" />
          <ellipse cx="46" cy="29" rx="10" ry="4" fill="#fff" opacity=".07" transform="rotate(-25 46 29)" />
          <rect x="34" y="41" width="52" height="17" rx="8.5" fill="#04060A" stroke="#C9CED6" strokeOpacity=".5" strokeWidth=".8" />
          {[49, 71].map(x => (<g key={x}>
            <g className="olho" style={{ transformOrigin: `${x}px 49.5px` }}><ellipse cx={x} cy="49.5" rx="5.6" ry="5.4" fill={g('o')} />
              <g className="pup-seg"><g className="pup-anim"><circle cx={x} cy="49.8" r="2.2" fill="#0B0D12" /></g></g><circle cx={x - 1.7} cy="47.6" r="1.1" fill="#fff" /></g>
            <path className="o-feliz" d={`M${x - 5.5} 52Q${x} 44.5 ${x + 5.5} 52`} stroke="#BFE3FF" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path className="o-sono" d={`M${x - 5.5} 49.5Q${x} 54 ${x + 5.5} 49.5`} stroke="#BFE3FF" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </g>))}
          <path d="M30.5 33Q60 23 89.5 33L89 41Q60 33 31 41Z" fill={g('p')} stroke="#5C6470" strokeWidth=".6" />
          <rect x="52" y="27" width="16" height="13.5" rx="2.5" fill="#E9EDF3" stroke="#6B7380" strokeWidth=".7" />
          <text x="60" y="37.6" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0B0D12" fontFamily="Space Grotesk, Inter, sans-serif">M</text>
        </g>
        <g className="braco e"><rect x="36" y="80" width="11" height="22" rx="5.5" fill="#10141B" stroke="#2A303B" /><circle cx="41.5" cy="104" r="5" fill="#C9CED6" /></g>
        <g className="braco d"><rect x="73" y="80" width="11" height="22" rx="5.5" fill="#10141B" stroke="#2A303B" /><circle cx="78.5" cy="104" r="5" fill="#C9CED6" />
          <rect className="polegar" x="77" y="94" width="3.4" height="8" rx="1.7" fill="#E9EDF3" />
          <g className="p-cha"><path d="M81 96h14l-1.6 12a4 4 0 0 1-4 3.5h-2.8a4 4 0 0 1-4-3.5z" fill="#E9EDF3" /><path d="M95 99h2.5a3 3 0 0 1 0 7H94" stroke="#E9EDF3" strokeWidth="2" fill="none" />
            <path className="vapor" d="M85 92q-3-4 0-8M90 92q-3-4 0-8" stroke="#C9CED6" strokeWidth="1.4" fill="none" strokeLinecap="round" /></g></g>
        <g className="p-ler"><rect x="37" y="86" width="46" height="24" rx="3" fill="#E9EDF3" stroke="#6B7380" /><path d="M43 93h34M43 98h26M43 103h31" stroke="#6B7380" strokeWidth="1.6" strokeLinecap="round" /></g>
        <g className="p-afiar"><rect x="28" y="97" width="64" height="4" rx="2" fill={g('p')} /><rect x="24" y="95.5" width="9" height="7" rx="1.5" fill="#0B0D12" stroke="#C9CED6" strokeWidth=".6" />
          <circle className="fa f1" cx="70" cy="95" r="1.6" fill="#FFE29A" /><circle className="fa f2" cx="76" cy="92" r="1.3" fill="#FFF" /><circle className="fa f3" cx="66" cy="92" r="1.2" fill="#FFE29A" /></g>
      </g>
        <use href={`#${u}-fig`} className="clone c1" /><use href={`#${u}-fig`} className="clone c2" /></g></g></g>
      <g className="fx">
        <g className="p-sh">{[1, 2, 3].map(i => <g key={i} className={`sh sh${i}`}><use href={`#${u}-sh`} fill="#E9EDF3" stroke="#6B7380" strokeWidth=".6" className="giro" /></g>)}</g>
        <g className="p-zzz" fill="#BFE3FF" fontFamily="Space Grotesk, sans-serif" fontWeight="800"><text className="z z1" x="86" y="30" fontSize="13">Z</text><text className="z z2" x="94" y="18" fontSize="10">z</text><text className="z z3" x="100" y="8" fontSize="8">z</text></g>
        <g className="p-est" fill="#F2F5FA">{[[24, 8], [96, 2], [60, -10], [40, -2]].map(([x, y], i) => <path key={i} className={`es es${i}`} transform={`translate(${x} ${y})`} d="M0-5 1.2-1.2 5 0 1.2 1.2 0 5-1.2 1.2-5 0-1.2-1.2Z" />)}</g>
        <g className="p-fum">{[[60, 84, 16], [38, 96, 11], [82, 94, 12], [50, 66, 10], [72, 70, 11]].map(([x, y, r], i) => <circle key={i} className={`pf pf${i}`} cx={x} cy={y} r={r} fill="#C9CED6" />)}</g>
        <g className="p-ex"><path d="M60-12v-14" stroke="#FF9F1C" strokeWidth="5" strokeLinecap="round" /><circle cx="60" cy="-3" r="3" fill="#FF9F1C" /></g>
        <g className="p-pen" fill="#C9CED6"><circle className="pp pp1" cx="94" cy="14" r="2.4" /><circle className="pp pp2" cx="101" cy="6" r="3.2" /><circle className="pp pp3" cx="110" cy="-6" r="4" /></g>
        <g className="p-conf">{['#F2F5FA', '#7AA2F7', '#2FBF71', '#FF9F1C', '#C9CED6', '#F2F5FA', '#7AA2F7', '#2FBF71'].map((c, i) => <rect key={i} className={`cf cf${i}`} x={22 + i * 11} y="40" width="5" height="3" fill={c} />)}</g>
        <g className="p-som" fill="none" stroke="#BFE3FF" strokeWidth="1.8" strokeLinecap="round"><path className="sm s1" d="M96 34q5 6 0 12" /><path className="sm s2" d="M102 30q9 10 0 20" /></g>
        <g className="p-ouv" fill="#BFE3FF">{[0, 1, 2, 3].map(i => <rect key={i} className={`ob ob${i}`} x={96 + i * 5} y="30" width="3" height="12" rx="1.5" />)}</g>
        <g className="p-int"><text x="94" y="14" fontSize="16" fontWeight="800" fill="#FF9F1C" fontFamily="Space Grotesk, sans-serif">?</text></g>
      </g>
    </svg>
  );
}
