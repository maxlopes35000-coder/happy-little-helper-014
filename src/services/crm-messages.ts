/**
 * CRM messages (pure). The app has no e-mail/WhatsApp sending: it prepares the text per contact and opens
 * the person's own e-mail app or WhatsApp; the person sends and marks it as sent (logged as an interaction).
 * Only contacts with consent granted are listed. WhatsApp links need the country code — never guessed.
 */
export type MsgChannel = "email" | "whatsapp";
export type Recipient = { id: string; name: string | null; email: string | null; phone: string | null; consent_status: string; tags: string[] };

export const PLACEHOLDERS = ["{nome}", "{primeiro_nome}", "{email}"] as const;

export function fillTemplate(body: string, c: Pick<Recipient, "name" | "email">): { text: string; missing: string[] } {
  const missing: string[] = [];
  const name = c.name?.trim() || null;
  const text = body
    .replaceAll("{primeiro_nome}", () => { if (!name) { missing.push("nome"); return ""; } return name.split(/\s+/)[0] ?? name; })
    .replaceAll("{nome}", () => { if (!name) { missing.push("nome"); return ""; } return name; })
    .replaceAll("{email}", () => { if (!c.email) { missing.push("e-mail"); return ""; } return c.email; })
    .replace(/[ \t]+([,.!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  return { text, missing: [...new Set(missing)] };
}

/** Digits with country code: "+55 11 91234-5678" → "5511912345678". Null when the country code is missing/unclear. */
export function internationalDigits(phone: string | null): string | null {
  if (!phone) return null;
  const raw = phone.trim();
  const digits = raw.replace(/\D/g, "");
  const hasPlus = raw.startsWith("+") || raw.startsWith("00");
  const d = raw.startsWith("00") ? digits.slice(2) : digits;
  if (!hasPlus) return null;
  if (d.length < 8 || d.length > 15) return null;
  return d;
}

export function whatsappLink(phone: string | null, text: string): string | null {
  const d = internationalDigits(phone);
  return d ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : null;
}

export function mailtoLink(email: string | null, subject: string | null, body: string): string | null {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  const params = [subject ? `subject=${encodeURIComponent(subject)}` : null, `body=${encodeURIComponent(body)}`].filter(Boolean).join("&");
  return `mailto:${email}?${params}`;
}

export type Eligibility = { recipient: Recipient; ok: boolean; reason: string | null };

export function eligibility(c: Recipient, channel: MsgChannel): Eligibility {
  if (c.consent_status !== "granted") return { recipient: c, ok: false, reason: "Não aceitou receber mensagens" };
  if (channel === "email" && !mailtoLink(c.email, null, "")) return { recipient: c, ok: false, reason: "Sem e-mail válido" };
  if (channel === "whatsapp" && !internationalDigits(c.phone)) return { recipient: c, ok: false, reason: c.phone ? "Telefone sem código do país (+55…)" : "Sem telefone" };
  return { recipient: c, ok: true, reason: null };
}

export function validateTemplate(t: { name: string; channel: MsgChannel; subject: string; body: string }): Partial<Record<"name" | "subject" | "body", string>> {
  const e: Partial<Record<"name" | "subject" | "body", string>> = {};
  if (!t.name.trim() || t.name.trim().length > 80) e.name = "Nome de 1 a 80 caracteres.";
  if (!t.body.trim()) e.body = "Escreva a mensagem.";
  else if (t.body.trim().length > 2000) e.body = "Use até 2.000 caracteres.";
  if (t.channel === "email" && t.subject.trim().length > 150) e.subject = "Assunto com até 150 caracteres.";
  return e;
}
