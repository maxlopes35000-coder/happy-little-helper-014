// Product Factory — interactive version (pure). Builds ONE self-contained HTML file from the same
// ProductDoc as the PDF: clickable summary, chapter illustrations, answerable exercises and
// tickable lists saved only in the buyer's own browser (localStorage). No network, no tracking.
import { parseBody, themeById, type Block, type ProductDoc } from "./product-doc";

export type InteractiveInput = { title: string; productType: string; doc: ProductDoc; themeId?: string; buildId: string; images?: Record<string, string> };

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Only embedded raster data URLs are allowed as images (no remote loads from the buyer's file). */
export const safeImageSrc = (v: string | undefined): string | null => (v && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : null);

function blocksHtml(bs: Block[], key: string, checklist: boolean): string {
  let n = 0;
  return bs.map((b) => {
    if (b.t === "p") return `<p>${escapeHtml(b.text)}</p>`;
    if (b.t === "note") return `<aside class="note"><strong>Atenção</strong>${escapeHtml(b.text)}</aside>`;
    if (b.t === "li") {
      const id = `${key}-li-${n++}`;
      return checklist
        ? `<label class="li check"><input type="checkbox" data-save="${id}"> <span>${escapeHtml(b.text)}</span></label>`
        : `<div class="li"><span class="dot"></span>${escapeHtml(b.text)}</div>`;
    }
    const [head, ...rows] = b.rows;
    return `<div class="tbl"><table>${head ? `<thead><tr>${head.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr></thead>` : ""}<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }).join("\n");
}

/** Counts what the buyer can interact with (shown in the app before download). */
export function interactiveStats(doc: ProductDoc, productType: string) {
  const checklist = productType === "checklist";
  const exercises = doc.chapters.reduce((n, c) => n + c.exercises.length, 0);
  const checks = checklist ? doc.chapters.reduce((n, c) => n + c.sections.reduce((k, s) => k + parseBody(s.body).filter((b) => b.t === "li").length, 0), 0) : 0;
  return { chapters: doc.chapters.length, exercises, checks, illustrations: doc.chapters.filter((c) => c.illustration).length };
}

export function renderInteractiveHtml(input: InteractiveInput): string {
  const { doc } = input;
  const theme = themeById(input.themeId);
  const checklist = input.productType === "checklist";
  const storeKey = `ninja-produto-${input.buildId.replace(/[^\w-]/g, "").slice(0, 60)}`;
  const toc: string[] = [];
  const parts: string[] = [];
  if (doc.intro.trim()) { toc.push(`<a href="#intro">Introdução</a>`); parts.push(`<section id="intro"><h2>Introdução</h2>${blocksHtml(parseBody(doc.intro), "intro", false)}</section>`); }
  doc.chapters.forEach((c, i) => {
    const title = c.title || `Capítulo ${i + 1}`;
    const id = `cap-${i + 1}`;
    toc.push(`<a href="#${id}">${i + 1}. ${escapeHtml(title)}</a>`);
    const src = c.illustration ? safeImageSrc(input.images?.[c.id]) : null;
    const img = src && c.illustration ? `<figure><img src="${src}" alt="${escapeHtml(c.illustration.alt)}"><figcaption>${escapeHtml(c.illustration.alt)}</figcaption></figure>` : "";
    const secs = c.sections.map((s, k) => `${s.heading.trim() ? `<h3>${escapeHtml(s.heading)}</h3>` : ""}${blocksHtml(parseBody(s.body), `${id}-s${k}`, checklist)}`).join("\n");
    const ex = c.exercises.length
      ? `<div class="ex"><h3>Exercícios</h3>${c.exercises.map((e, k) => `<label class="q"><span>${k + 1}. ${escapeHtml(e)}</span><textarea rows="3" data-save="${id}-ex-${k}" data-ex placeholder="Escreva sua resposta…"></textarea></label>`).join("")}</div>`
      : "";
    parts.push(`<section id="${id}"><p class="kicker">Capítulo ${i + 1}</p><h2>${escapeHtml(title)}</h2>${c.objective.trim() ? `<p class="obj">${escapeHtml(c.objective)}</p>` : ""}${img}${secs}${ex}</section>`);
  });
  if (doc.conclusion.trim()) { toc.push(`<a href="#conclusao">Conclusão</a>`); parts.push(`<section id="conclusao"><h2>Conclusão</h2>${blocksHtml(parseBody(doc.conclusion), "conc", false)}</section>`); }
  if (doc.references.length) {
    toc.push(`<a href="#refs">Referências e créditos</a>`);
    const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? escapeHtml(u) : "");
    parts.push(`<section id="refs"><h2>Referências e créditos</h2><ol>${doc.references.map((r) => `<li>[${r.id}] ${escapeHtml(r.name)}${r.author ? ` — ${escapeHtml(r.author)}` : ""}. ${safeUrl(r.url) ? `<a href="${safeUrl(r.url)}" target="_blank" rel="noopener noreferrer">${safeUrl(r.url)}</a>` : escapeHtml(r.url)}</li>`).join("")}</ol></section>`);
  }
  const font = theme.serif ? "Georgia, 'Noto Serif', serif" : "system-ui, 'Noto Sans', sans-serif";
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${escapeHtml(input.title)}</title>
<style>
:root{--p:${theme.primary};--a:${theme.accent};--c:${theme.coverText}}
*{box-sizing:border-box}body{margin:0;font-family:${font};color:#1c1c21;background:#f7f7f8;line-height:1.65}
header{background:var(--p);color:var(--c);padding:56px 24px 40px;border-top:10px solid var(--a)}
header .t{font-size:12px;letter-spacing:.12em;color:var(--a);font-weight:700}header h1{font-size:clamp(28px,5vw,44px);margin:.3em 0}
.wrap{max-width:760px;margin:0 auto;padding:0 20px}nav{background:#fff;border:1px solid #e3e3e7;border-radius:12px;padding:16px 20px;margin:24px 0}
nav a{display:block;color:#1c1c21;text-decoration:none;padding:4px 0}nav a:hover{color:var(--a)}
section{background:#fff;border:1px solid #e3e3e7;border-radius:12px;padding:28px 24px;margin:20px 0;scroll-margin-top:70px}
.kicker{color:var(--a);font-weight:700;font-size:12px;letter-spacing:.1em;margin:0}.obj{color:#6b6b75;font-style:italic}
figure{margin:20px 0;text-align:center}figure img{max-width:100%;border-radius:10px}figcaption{font-size:13px;color:#6b6b75;font-style:italic}
.note{display:block;background:color-mix(in srgb,var(--a) 10%,#fff);border-left:4px solid var(--a);padding:12px 16px;border-radius:6px;margin:12px 0}.note strong{display:block;color:var(--a)}
.li{display:flex;gap:10px;margin:6px 0}.dot{width:6px;height:6px;border-radius:50%;background:var(--a);margin-top:.65em;flex:none}.check{cursor:pointer}.check input{accent-color:var(--a);width:18px;height:18px;margin-top:.25em}
.tbl{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}th{background:color-mix(in srgb,var(--a) 15%,#fff);text-align:left}th,td{padding:8px;border-bottom:1px solid #ddd}
.q{display:block;margin:14px 0}.q textarea{display:block;width:100%;margin-top:6px;padding:10px;border:1px solid #ccc;border-radius:8px;font:inherit}
.bar{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid #e3e3e7;padding:8px 20px;display:flex;gap:12px;align-items:center;font-size:13px}
.bar .track{flex:1;height:6px;background:#eee;border-radius:3px;overflow:hidden}.bar .fill{height:100%;width:0;background:var(--a)}
.bar button{border:1px solid #ccc;background:#fff;border-radius:6px;padding:4px 10px;cursor:pointer;font:inherit}
footer{text-align:center;font-size:12px;color:#6b6b75;padding:30px}
@media print{.bar,nav{display:none}section{break-inside:avoid-page;border:none}}
</style></head><body>
<div class="bar"><span id="prog">Progresso</span><div class="track"><div class="fill" id="fill"></div></div><button type="button" onclick="window.print()">Imprimir</button><button type="button" id="clear">Limpar respostas</button></div>
<header><div class="wrap"><div class="t">${escapeHtml(input.productType.toUpperCase().replace(/_/g, " "))}</div><h1>${escapeHtml(input.title)}</h1>${doc.subtitle ? `<p>${escapeHtml(doc.subtitle)}</p>` : ""}<p><strong>${escapeHtml(doc.author || "NINJA PROMAX")}</strong></p></div></header>
<main class="wrap">${toc.length ? `<nav><strong>Sumário</strong>${toc.join("")}</nav>` : ""}
${parts.join("\n")}
</main>
<footer>Suas respostas ficam salvas apenas neste navegador. Nada é enviado para a internet.</footer>
<script>
(function(){var K=${JSON.stringify(storeKey)},d={};try{d=JSON.parse(localStorage.getItem(K)||"{}")}catch(e){}
var els=document.querySelectorAll("[data-save]");
function prog(){var t=0,f=0;els.forEach(function(el){t++;if(el.type==="checkbox"?el.checked:el.value.trim())f++});document.getElementById("prog").textContent=t?("Progresso "+f+"/"+t):"Leitura";document.getElementById("fill").style.width=(t?Math.round(f/t*100):0)+"%"}
els.forEach(function(el){var k=el.getAttribute("data-save");if(k in d){if(el.type==="checkbox")el.checked=!!d[k];else el.value=d[k]}
el.addEventListener(el.type==="checkbox"?"change":"input",function(){d[k]=el.type==="checkbox"?el.checked:el.value;try{localStorage.setItem(K,JSON.stringify(d))}catch(e){}prog()})});
document.getElementById("clear").addEventListener("click",function(){if(confirm("Apagar todas as suas respostas deste material?")){d={};try{localStorage.removeItem(K)}catch(e){}els.forEach(function(el){if(el.type==="checkbox")el.checked=false;else el.value=""});prog()}});prog()})();
</script></body></html>`;
}
