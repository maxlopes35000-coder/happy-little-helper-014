/**
 * Painel lateral da extensão "NINJA Disparadora (assistente)".
 *
 * O que ela faz: lê a fila de uma sessão já autenticada no app (RLS do dono),
 * abre o compositor OFICIAL do canal e copia a descrição. Quem escolhe a mídia
 * e confirma o "publicar" é o dono. Nada de login automático, clique automático,
 * scraping ou pedido de entrada em grupo.
 */

const APP_MATCHES = [
  "https://happy-little-helper-014.vercel.app/*",
  "http://localhost/*",
];

const CHANNELS = {
  tiktok: { label: "TikTok", composer: "https://www.tiktok.com/upload" },
  instagram: { label: "Instagram", composer: "https://www.instagram.com/" },
  facebook_page: { label: "Página do Facebook", composer: "https://www.facebook.com/" },
  facebook_group: { label: "Grupo do Facebook", composer: "https://www.facebook.com/groups/" },
  youtube: { label: "YouTube", composer: "https://studio.youtube.com/" },
  kwai: { label: "Kwai", composer: null },
};

const STATUS_LABEL = { draft: "Rascunho", running: "Rodando", paused: "Pausada", stopped: "Parada" };
const ITEM_LABEL = { pending: "Na fila", published: "Publicado", skipped: "Pulado", failed: "Falhou" };

const state = {
  conn: null,
  appUrl: "",
  sessions: [],
  sessionId: "",
  session: null,
  items: [],
  runs: [],
  nextAllowedAt: 0,
  busy: false,
  error: "",
  note: "",
};

const root = document.getElementById("app");

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value !== null && value !== undefined && value !== false) {
      node.setAttribute(key, value === true ? "" : String(value));
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function messageOf(error) {
  if (!error) return "Falha inesperada.";
  return String(error.message || error);
}

function nextGapMs(minSeconds, maxSeconds) {
  const min = Math.max(10, Math.floor(Number(minSeconds) || 10));
  const max = Math.max(min, Math.floor(Number(maxSeconds) || min));
  return (min + Math.floor(Math.random() * (max - min + 1))) * 1000;
}

function channelInfo(id) {
  return CHANNELS[id] || { label: id, composer: null };
}

function nextItem() {
  const pending = state.items.filter((item) => item.status === "pending");
  if (!pending.length) return null;
  return pending.reduce((best, item) => (item.position < best.position ? item : best), pending[0]);
}

function when(iso) {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return "agora";
  if (diff < 3_600_000) return `há ${Math.floor(diff / 60_000)} min`;
  if (diff < 86_400_000) return `há ${Math.floor(diff / 3_600_000)} h`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

async function api(path, options = {}) {
  if (!state.conn) throw new Error("Conecte ao app primeiro.");
  const res = await fetch(`${state.conn.url}${path}`, {
    ...options,
    headers: {
      apikey: state.conn.key,
      Authorization: `Bearer ${state.conn.token}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(options.headers || {}),
    },
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error("Login expirado. Recarregue o app, entre de novo e clique em Conectar.");
  }
  if (!res.ok) {
    const text = (await res.text()).slice(0, 200);
    throw new Error(text || `Erro ${res.status}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function loadSessions() {
  const rows = await api("/rest/v1/disparadora_sessions?select=*&order=updated_at.desc&limit=50");
  state.sessions = Array.isArray(rows) ? rows : [];
  if (!state.sessions.length) {
    state.sessionId = "";
    state.session = null;
    state.items = [];
    state.runs = [];
    state.note = "Nenhuma sessão ainda. Crie a primeira na aba Sessão Disparadora do app.";
    return;
  }
  const pick = state.sessions.find((s) => s.id === state.sessionId) || state.sessions[0];
  state.sessionId = pick.id;
  await chrome.storage.local.set({ sessionId: pick.id });
  await loadDetail();
}

async function loadDetail() {
  if (!state.sessionId) return;
  const [items, runs] = await Promise.all([
    api(`/rest/v1/disparadora_items?select=*&session_id=eq.${state.sessionId}&order=position.asc`),
    api(`/rest/v1/disparadora_runs?select=*&session_id=eq.${state.sessionId}&order=created_at.desc&limit=15`),
  ]);
  state.items = Array.isArray(items) ? items : [];
  state.runs = Array.isArray(runs) ? runs : [];
  state.session = state.sessions.find((s) => s.id === state.sessionId) || state.session || null;
}

/** Lê o endereço público do backend e o token da sessão já logada (roda na aba do app). */
function readAppSession() {
  const backend = window.__NINJA_DISPARADORA__ || null;
  let auth = null;
  try {
    const keys = Object.keys(window.localStorage).filter(
      (key) => key.startsWith("sb-") && key.endsWith("-auth-token"),
    );
    for (const key of keys) {
      try {
        const value = JSON.parse(window.localStorage.getItem(key));
        if (value && value.access_token) {
          auth = value;
          break;
        }
      } catch {
        /* ignora chaves inválidas */
      }
    }
  } catch {
    auth = null;
  }
  return {
    backend: backend ? { url: backend.url, key: backend.key } : null,
    auth,
  };
}

async function connect() {
  state.error = "";
  state.note = "";
  state.busy = true;
  render();
  try {
    const tabs = await chrome.tabs.query({ url: APP_MATCHES });
    const tab = tabs.find((candidate) => candidate.id);
    if (!tab) {
      throw new Error(
        "Abra o app NINJA PROMAX no navegador (Campanhas → Central de disparo → Sessão Disparadora) e tente de novo.",
      );
    }
    const [injected] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      func: readAppSession,
    });
    const data = injected && injected.result;
    if (!data || !data.backend || !data.backend.url || !data.backend.key) {
      throw new Error(
        "Não achei o backend na página. Abra a aba Sessão Disparadora no app, recarregue e tente de novo.",
      );
    }
    if (!data.auth || !data.auth.access_token) {
      throw new Error("Você precisa estar logado no app. Entre, recarregue e clique em Conectar.");
    }
    if (data.auth.expires_at && data.auth.expires_at * 1000 < Date.now() + 30_000) {
      throw new Error("Seu login do app expirou. Recarregue o app, entre de novo e tente outra vez.");
    }
    state.conn = {
      url: String(data.backend.url).replace(/\/+$/, ""),
      key: data.backend.key,
      token: data.auth.access_token,
    };
    state.appUrl = tab.url || "";
    await chrome.storage.local.set({ conn: state.conn });
    await loadSessions();
    state.note = "Conectado. A fila veio do app com o seu login (RLS do dono).";
  } catch (error) {
    state.error = messageOf(error);
  } finally {
    state.busy = false;
    render();
  }
}

async function disconnect() {
  state.conn = null;
  state.sessions = [];
  state.session = null;
  state.items = [];
  state.runs = [];
  state.error = "";
  state.note = "";
  await chrome.storage.local.remove(["conn", "sessionId", "nextAllowedAt"]);
  render();
}

async function chooseSession(id) {
  if (!id || id === state.sessionId) return;
  state.sessionId = id;
  state.session = state.sessions.find((s) => s.id === id) || null;
  state.items = [];
  state.runs = [];
  state.error = "";
  state.note = "";
  await chrome.storage.local.set({ sessionId: id });
  render();
  try {
    await loadDetail();
  } catch (error) {
    state.error = messageOf(error);
  }
  render();
}

async function setSessionStatus(status) {
  if (!state.session) return;
  state.busy = true;
  state.error = "";
  try {
    await api(`/rest/v1/disparadora_sessions?id=eq.${state.session.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    state.session = { ...state.session, status };
    state.sessions = state.sessions.map((s) => (s.id === state.session.id ? state.session : s));
    state.note = status === "running" ? "Sessão rodando." : status === "paused" ? "Sessão pausada." : "Sessão parada.";
  } catch (error) {
    state.error = messageOf(error);
  } finally {
    state.busy = false;
    render();
  }
}

async function mark(status) {
  const item = nextItem();
  if (!item || !state.session) return;
  state.busy = true;
  state.error = "";
  try {
    await api(`/rest/v1/disparadora_items?id=eq.${item.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        status,
        post_count: (item.post_count || 0) + (status === "published" ? 1 : 0),
        last_published_at: status === "published" ? new Date().toISOString() : item.last_published_at,
      }),
    });
    await api("/rest/v1/disparadora_runs", {
      method: "POST",
      body: JSON.stringify({
        session_id: item.session_id,
        item_id: item.id,
        channel: item.channel,
        status,
        note: status === "failed" ? "Falha informada pelo dono" : null,
      }),
    });
    const gap = nextGapMs(state.session.min_gap_seconds, state.session.max_gap_seconds);
    state.nextAllowedAt = Date.now() + gap;
    await chrome.storage.local.set({ nextAllowedAt: state.nextAllowedAt });
    const label = status === "published" ? "Publicação registrada" : status === "skipped" ? "Item pulado" : "Falha registrada";
    await loadDetail();
    let extra = "";
    if (state.session && state.session.loop && state.session.status === "running" && !nextItem()) {
      const ids = state.items.map((row) => row.id);
      if (ids.length) {
        await api(`/rest/v1/disparadora_items?id=in.(${ids.join(",")})`, {
          method: "PATCH",
          body: JSON.stringify({ status: "pending" }),
        });
        await loadDetail();
        extra = " A volta terminou e a fila reiniciou (a sessão repete).";
      }
    }
    state.note = `${label}. Próxima abertura em ${Math.round(gap / 1000)}s.${extra}`;
  } catch (error) {
    state.error = messageOf(error);
  } finally {
    state.busy = false;
    render();
  }
}

async function saveBody(body) {
  const item = nextItem();
  if (!item) return;
  const text = String(body || "").trim();
  if (!text) {
    state.error = "A descrição não pode ficar vazia.";
    render();
    return;
  }
  state.busy = true;
  state.error = "";
  try {
    await api(`/rest/v1/disparadora_items?id=eq.${item.id}`, {
      method: "PATCH",
      body: JSON.stringify({ body: text }),
    });
    state.note = "Descrição salva.";
    await loadDetail();
  } catch (error) {
    state.error = messageOf(error);
  } finally {
    state.busy = false;
    render();
  }
}

async function openComposer() {
  const item = nextItem();
  if (!item) return;
  const info = channelInfo(item.channel);
  if (!info.composer) {
    state.note = "O Kwai não tem envio web nem API aberta. Publique pelo app do Kwai e marque o resultado aqui.";
    render();
    return;
  }
  try {
    await navigator.clipboard.writeText(item.body);
    state.note = "Descrição copiada.";
  } catch {
    state.note = "Não consegui copiar a descrição; selecione o texto abaixo e copie você mesmo.";
  }
  const useTarget =
    Boolean(item.target_url) && (item.channel === "facebook_group" || item.channel === "facebook_page");
  const url = useTarget ? item.target_url : info.composer;
  try {
    await chrome.tabs.create({ url });
    state.note += " Compositor aberto: confirme o publicar e marque o resultado aqui.";
  } catch (error) {
    state.error = messageOf(error);
  }
  render();
}

async function reopenCycle() {
  if (!state.session) return;
  const ids = state.items.filter((item) => item.status !== "pending").map((item) => item.id);
  if (!ids.length) return;
  state.busy = true;
  state.error = "";
  try {
    await api(`/rest/v1/disparadora_items?id=in.(${ids.join(",")})`, {
      method: "PATCH",
      body: JSON.stringify({ status: "pending" }),
    });
    state.note = "Volta reaberta: todos os itens voltaram para a fila.";
    await loadDetail();
  } catch (error) {
    state.error = messageOf(error);
  } finally {
    state.busy = false;
    render();
  }
}

function allowNow() {
  if (!window.confirm("Abrir o próximo antes do intervalo configurado?")) return;
  state.nextAllowedAt = 0;
  void chrome.storage.local.set({ nextAllowedAt: 0 });
  state.note = "Intervalo liberado manualmente.";
  render();
}

function tick() {
  const countdown = document.getElementById("countdown");
  const openButton = document.getElementById("openBtn");
  const remaining = state.nextAllowedAt - Date.now();
  if (countdown) {
    countdown.textContent =
      remaining > 0
        ? `Próxima abertura liberada em ${Math.ceil(remaining / 1000)}s`
        : "Abertura liberada.";
  }
  if (openButton) {
    openButton.disabled = state.busy || remaining > 0 || !nextItem();
  }
}

function banner() {
  const nodes = [];
  if (state.error) {
    nodes.push(
      el("p", { class: "err" }, state.error, " ",
        el("button", {
          class: "ghost",
          type: "button",
          text: "Reconectar",
          onclick: () => void connect(),
        }),
      ),
    );
  }
  if (state.note) nodes.push(el("p", { class: "muted", text: state.note }));
  return nodes;
}

function renderDisconnected() {
  root.replaceChildren(
    el("div", { class: "card" },
      el("p", { class: "warn", text: "Ainda não conectado." }),
      el("p", { class: "muted", text: "1. Abra o app e entre com o seu login. 2. Vá em Campanhas → Central de disparo → Sessão Disparadora. 3. Clique em Conectar." }),
      el("div", { class: "row" },
        el("button", {
          class: "primary",
          type: "button",
          text: state.busy ? "Conectando..." : "Conectar ao app",
          disabled: state.busy,
          onclick: () => void connect(),
        }),
      ),
      ...banner(),
    ),
  );
  tick();
}

function renderConnected() {
  const session = state.session;
  const item = nextItem();
  const total = state.items.length;
  const pending = state.items.filter((i) => i.status === "pending").length;
  const published = state.items.filter((i) => i.status === "published").length;

  const header = el("div", { class: "card" },
    el("div", { class: "row" },
      el("strong", { class: "grow", text: `${state.sessions.length} sessão(ões)` }),
      el("button", { class: "ghost", type: "button", text: "Trocar conta", onclick: () => void disconnect() }),
    ),
    el("select", {
      onchange: (event) => void chooseSession(event.target.value),
    }, state.sessions.map((s) => {
      const option = el("option", { value: s.id, text: `${s.name} · ${STATUS_LABEL[s.status] || s.status}` });
      if (s.id === state.sessionId) option.selected = true;
      return option;
    })),
  );

  if (!session) {
    root.replaceChildren(header, el("p", { class: "muted", text: "Nenhuma sessão nesta conta." }), ...banner());
    tick();
    return;
  }

  const badge = el("span", {
    class: `badge ${session.status}`,
    text: STATUS_LABEL[session.status] || session.status,
  });

  const controls = el("div", { class: "card" },
    el("div", { class: "row" },
      el("strong", { class: "grow", text: session.name }),
      badge,
    ),
    el("p", { class: "muted", text: `Espera de ${session.min_gap_seconds} a ${session.max_gap_seconds}s · ${session.loop ? "repete a fila" : "para no fim"} · ${published}/${total} publicados · ${pending} na fila` }),
    el("div", { class: "row" },
      el("button", { type: "button", text: "Iniciar", disabled: state.busy || session.status === "running", onclick: () => void setSessionStatus("running") }),
      el("button", { type: "button", text: "Pausar", disabled: state.busy || session.status === "paused", onclick: () => void setSessionStatus("paused") }),
      el("button", { type: "button", text: "Parar", disabled: state.busy || session.status === "stopped", onclick: () => void setSessionStatus("stopped") }),
      el("button", { class: "ghost", type: "button", text: "Atualizar", disabled: state.busy, onclick: () => void refresh() }),
    ),
  );

  let itemCard;
  if (!item) {
    itemCard = el("div", { class: "card" },
      el("p", { class: "ok", text: "Nenhum item pendente." }),
      session.loop
        ? el("button", { class: "primary", type: "button", text: "Reabrir a volta", disabled: state.busy, onclick: () => void reopenCycle() })
        : el("p", { class: "muted", text: "A fila terminou e a sessão não repete." }),
    );
  } else {
    const info = channelInfo(item.channel);
    const bodyField = el("textarea", {
      id: "bodyField",
      rows: 6,
      spellcheck: "false",
    });
    bodyField.value = item.body;

    itemCard = el("div", { class: "card" },
      el("p", { class: "muted", text: `${info.label}${item.target_label ? ` · ${item.target_label}` : ""} · ${item.media_type === "none" ? "só texto" : item.media_type}` }),
      bodyField,
      item.media_url
        ? el("p", {}, el("a", { class: "link", href: item.media_url, target: "_blank", rel: "noreferrer", text: "Abrir a mídia" }))
        : el("p", { class: "muted", text: "Sem link de mídia (arquivo do cofre ou mídia manual)." }),
      el("p", { id: "countdown", class: "muted", text: "" }),
      el("div", { class: "row" },
        el("button", {
          id: "openBtn",
          class: "primary",
          type: "button",
          text: "Copiar + abrir compositor",
          disabled: state.busy,
          onclick: () => void openComposer(),
        }),
        el("button", { type: "button", text: "Liberar agora", disabled: state.busy, onclick: allowNow }),
      ),
      el("div", { class: "row" },
        el("button", { type: "button", text: "Salvar descrição", disabled: state.busy, onclick: () => void saveBody(document.getElementById("bodyField").value) }),
        el("button", { type: "button", text: "Publicado", disabled: state.busy, onclick: () => void mark("published") }),
        el("button", { type: "button", text: "Pular", disabled: state.busy, onclick: () => void mark("skipped") }),
        el("button", { class: "ghost", type: "button", text: "Falhou", disabled: state.busy, onclick: () => void mark("failed") }),
      ),
    );
  }

  const history = state.runs.length
    ? el("ul", {}, state.runs.map((run) =>
        el("li", {},
          el("span", { class: "grow truncate", text: `${channelInfo(run.channel).label} · ${ITEM_LABEL[run.status] || run.status}` }),
          el("span", { class: "muted", text: when(run.created_at) }),
        ),
      ))
    : el("p", { class: "muted", text: "Nenhuma execução registrada ainda." });

  root.replaceChildren(
    header,
    controls,
    el("h2", { text: "Próximo item" }),
    itemCard,
    el("h2", { text: "Histórico" }),
    history,
    ...banner(),
  );
  tick();
}

function render() {
  if (!state.conn) {
    renderDisconnected();
    return;
  }
  renderConnected();
}

async function refresh() {
  state.busy = true;
  state.error = "";
  state.note = "";
  try {
    await loadSessions();
  } catch (error) {
    state.error = messageOf(error);
  } finally {
    state.busy = false;
    render();
  }
}

async function boot() {
  try {
    const stored = await chrome.storage.local.get(["conn", "sessionId", "nextAllowedAt"]);
    state.conn = stored.conn || null;
    state.sessionId = stored.sessionId || "";
    state.nextAllowedAt = Number(stored.nextAllowedAt) || 0;
    if (state.conn) {
      try {
        await loadSessions();
      } catch (error) {
        state.error = messageOf(error);
      }
    }
  } catch (error) {
    state.error = messageOf(error);
  }
  render();
  setInterval(tick, 500);
}

void boot();
