(() => {
  if (document.getElementById("ninja-agent-root")) return;
  const root = document.createElement("aside");
  root.id = "ninja-agent-root";
  const head = document.createElement("div"); head.className = "ninja-agent-head";
  const title = document.createElement("strong"); title.textContent = "NINJA PROMAX";
  const close = document.createElement("button"); close.textContent = "×"; close.setAttribute("aria-label","Fechar");
  head.append(title, close);
  const status = document.createElement("div"); status.id = "ninja-agent-status"; status.textContent = "Verificando sessão…";
  const analyze = document.createElement("button"); analyze.id = "ninja-agent-analyze"; analyze.textContent = "Analisar estrutura";
  const radar = document.createElement("button"); radar.id = "ninja-agent-radar"; radar.textContent = "Abrir Demand Finder / Market Radar";
  const debug = document.createElement("div"); debug.id = "ninja-agent-debug"; debug.textContent = "Debugger: aguardando";
  const result = document.createElement("div"); result.id = "ninja-agent-result";
  root.append(head,status,analyze,radar,debug,result); document.documentElement.appendChild(root);
  const send = (type) => chrome.runtime.sendMessage({type, url: location.href});
  close.onclick = () => root.remove();
  send("session").then(r => { status.textContent = r?.session?.access_token ? "Autenticado" : "Não autenticado"; });
  analyze.onclick = async () => {
    result.textContent = "Enviando somente a URL para a NINJA PROMAX…";
    const r = await send("analyze");
    if (!r?.ok) { result.textContent = r?.error === "AUTH_REQUIRED" ? "Faça login na extensão." : "Falha ao enviar a URL."; return; }
    if (r.result?.reportUrl) window.open(r.result.reportUrl, "_blank", "noopener,noreferrer");
    result.textContent = r.result?.message || "Solicitação recebida.";
  };
  radar.onclick = () => {
    const url = new URL("/demand-finder", "https://happy-little-helper-014.vercel.app");
    url.searchParams.set("sourceUrl", location.href); window.open(url.toString(), "_blank", "noopener,noreferrer");
  };
  if (location.hostname === "happy-little-helper-014.vercel.app") {
    send("tracking").then(r => { debug.textContent = "Debugger: " + (r?.result?.status || "SEM EVIDÊNCIA"); });
  }
})();