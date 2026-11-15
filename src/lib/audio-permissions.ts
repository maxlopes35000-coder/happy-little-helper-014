/** Browser-only calls, shared by chat, mascot and diagnostics; never requests camera implicitly. */
export type AccessState = "granted" | "prompt" | "denied" | "unknown" | "unsupported";
export type AudioEnvironment = { secure: boolean; iframe: boolean; standalone: boolean; microphone: boolean; recording: boolean; analyser: boolean; speech: boolean; recognition: boolean; camera: boolean; online: boolean };
export function audioEnvironment(): AudioEnvironment {
  const w = window as Window & { webkitAudioContext?: typeof AudioContext; SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return { secure: window.isSecureContext, iframe: window.self !== window.top,
    standalone: matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone),
    microphone: Boolean(navigator.mediaDevices?.getUserMedia), camera: Boolean(navigator.mediaDevices?.getUserMedia),
    recording: typeof MediaRecorder !== "undefined", analyser: Boolean(window.AudioContext || w.webkitAudioContext),
    speech: "speechSynthesis" in window, recognition: Boolean(w.SpeechRecognition || w.webkitSpeechRecognition), online: navigator.onLine };
}
export async function permissionState(kind: "microphone" | "camera"): Promise<AccessState> {
  if (!navigator.mediaDevices?.getUserMedia) return "unsupported";
  try { return (await navigator.permissions.query({ name: kind as PermissionName })).state; } catch { return "unknown"; }
}
export function microphoneError(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  if (!window.isSecureContext) return "O microfone precisa de HTTPS. Abra o endereço publicado.";
  if (window.self !== window.top) return "Abra o site em uma aba própria: o editor pode bloquear o microfone.";
  if (name === "NotAllowedError" || name === "SecurityError") return "Microfone bloqueado. No Chrome, abra Configurações > Configurações do site > Microfone e permita este endereço; no Android, confira Aplicativos > Chrome > Permissões > Microfone. No app instalado, a autorização continua vinculada ao navegador e ao site.";
  if (name === "NotFoundError") return "Nenhum microfone disponível neste aparelho.";
  if (name === "NotReadableError" || name === "AbortError") return "Não consegui abrir o microfone. Feche outro aplicativo que esteja usando áudio e tente novamente.";
  return error instanceof Error ? error.message : "Não foi possível abrir o microfone.";
}
export function recordingMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}
export function audioFilename(type: string): string {
  return type.includes("mp4") ? "voz.mp4" : type.includes("ogg") ? "voz.ogg" : type.includes("wav") ? "voz.wav" : type.includes("aac") ? "voz.aac" : "voz.webm";
}
export function newAudioContext(): AudioContext {
  const C = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!C) throw new Error("Este navegador não consegue analisar o som. Use o Chrome atualizado.");
  return new C();
}
let stream: MediaStream | null = null;
let opening: Promise<MediaStream> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let owners = 0;
function idleRelease() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!owners) timer = setTimeout(closeMicrophone, 180_000);
}
export function closeMicrophone() {
  if (timer) clearTimeout(timer);
  timer = null; stream?.getTracks().forEach((t) => t.stop()); stream = null;
}
/** Must be called from the initial user gesture; the permission request happens before any await. */
export function requestMicrophone(): Promise<MediaStream> {
  const env = audioEnvironment();
  if (!env.secure || env.iframe) return Promise.reject(new Error(microphoneError(null)));
  if (!env.microphone || !env.recording) return Promise.reject(new Error("Este navegador não permite gravar áudio. Use o Chrome atualizado."));
  if (stream?.getAudioTracks().some((t) => t.readyState === "live")) { idleRelease(); return Promise.resolve(stream); }
  if (opening) return opening;
  opening = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
    .then((s) => { stream = s; idleRelease(); return s; }).finally(() => { opening = null; });
  return opening;
}
/** Pins the shared capture until its owner finishes; a call cannot be cut by the idle timer. */
export function retainMicrophone() {
  if (owners > 0) throw new Error("O microfone já está em uso na outra conversa. Encerre a gravação ou conversa anterior.");
  owners += 1; if (timer) clearTimeout(timer); timer = null;
  let released = false;
  return (end = false) => { if (released) return; released = true; owners = Math.max(0, owners - 1); if (!owners && end) closeMicrophone(); else idleRelease(); };
}