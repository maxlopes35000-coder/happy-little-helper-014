import { NINJA_CONFIG } from "./config.js";

const AUTH_KEY = "ninja_agent_session";
const VERIFIER_KEY = "ninja_agent_pkce_verifier";

function base64Url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function sha256(value) { return crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)); }
async function pkceChallenge(verifier) { return base64Url(await sha256(verifier)); }
function randomString(size = 64) { return base64Url(crypto.getRandomValues(new Uint8Array(size))); }
async function getSession() { const stored = await chrome.storage.local.get(AUTH_KEY); return stored[AUTH_KEY] ?? null; }
async function saveSession(session) { await chrome.storage.local.set({ [AUTH_KEY]: session }); }

async function login() {
  const redirectUri = chrome.identity.getRedirectURL("supabase");
  const verifier = randomString();
  const challenge = await pkceChallenge(verifier);
  const state = randomString(24);
  await chrome.storage.local.set({ [VERIFIER_KEY]: verifier, ninja_agent_state: state });
  const authUrl = new URL(NINJA_CONFIG.supabaseUrl + "/auth/v1/authorize");
  authUrl.searchParams.set("provider", "google");
  authUrl.searchParams.set("redirect_to", redirectUri);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("state", state);
  const callbackUrl = await chrome.identity.launchWebAuthFlow({ url: authUrl.toString(), interactive: true });
  const callback = new URL(callbackUrl);
  if (callback.searchParams.get("error")) throw new Error(callback.searchParams.get("error_description") || "Falha no login.");
  const code = callback.searchParams.get("code");
  const returnedState = callback.searchParams.get("state");
  const stored = await chrome.storage.local.get([VERIFIER_KEY, "ninja_agent_state"]);
  if (!code || !stored[VERIFIER_KEY] || returnedState !== stored.ninja_agent_state) throw new Error("Resposta OAuth inválida.");
  const exchange = await fetch(NINJA_CONFIG.supabaseUrl + "/auth/v1/token?grant_type=pkce", {
    method: "POST",
    headers: {"apikey": NINJA_CONFIG.supabasePublishableKey, "Content-Type": "application/json"},
    body: JSON.stringify({ auth_code: code, code_verifier: stored[VERIFIER_KEY] }),
  });
  if (!exchange.ok) throw new Error("Não foi possível concluir a autenticação.");
  const session = await exchange.json();
  await saveSession(session);
  await chrome.storage.local.remove([VERIFIER_KEY, "ninja_agent_state"]);
  return session;
}
async function api(path, init = {}) {
  const session = await getSession();
  if (!session?.access_token) throw new Error("AUTH_REQUIRED");
  const headers = new Headers(init.headers || {});
  headers.set("Authorization", "Bearer " + session.access_token);
  headers.set("Content-Type", "application/json");
  const response = await fetch(NINJA_CONFIG.platformOrigin + path, {...init, headers});
  if (response.status === 401) { await chrome.storage.local.remove(AUTH_KEY); throw new Error("AUTH_REQUIRED"); }
  if (!response.ok) throw new Error((await response.text()) || "API_ERROR");
  return response.json();
}
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    try {
      if (message.type === "login") sendResponse({ok: true, session: await login()});
      else if (message.type === "session") sendResponse({ok: true, session: await getSession()});
      else if (message.type === "logout") { await chrome.storage.local.remove(AUTH_KEY); sendResponse({ok: true}); }
      else if (message.type === "activate-current-tab") {
        const tabs = await chrome.tabs.query({active: true, currentWindow: true});
        const tabId = tabs[0]?.id;
        if (!tabId) throw new Error("NO_ACTIVE_TAB");
        await chrome.scripting.insertCSS({target: {tabId}, files: ["src/content.css"]});
        await chrome.scripting.executeScript({target: {tabId}, files: ["src/content.js"]});
        sendResponse({ok: true});
      } else if (message.type === "analyze") sendResponse({ok: true, result: await api("/api/extension/analyze", {method: "POST", body: JSON.stringify({url: message.url})})});
      else if (message.type === "tracking") sendResponse({ok: true, result: await api("/api/extension/tracking-debug", {method: "POST", body: JSON.stringify({pageUrl: message.url})})});
      else sendResponse({ok: false, error: "UNKNOWN_MESSAGE"});
    } catch (error) { sendResponse({ok: false, error: error instanceof Error ? error.message : "UNKNOWN_ERROR"}); }
  })();
  return true;
});