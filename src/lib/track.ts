"use client";

// Marca uma etapa do funil, uma vez por visita (sessão). Sem cookies e sem dados pessoais.
// Origem: utm_source do link do anúncio, ou o site de onde a pessoa veio.

const SRC_KEY = "um-sinal-origem";

function source(): string {
  try {
    const saved = sessionStorage.getItem(SRC_KEY);
    if (saved) return saved;
    const url = new URL(window.location.href);
    let s = url.searchParams.get("utm_source") ?? "";
    if (!s && document.referrer) {
      const host = new URL(document.referrer).hostname;
      if (!host.endsWith("umsinal.com.br")) {
        s = /instagram/.test(host) ? "instagram" : /facebook|fb\./.test(host) ? "facebook" : /google/.test(host) ? "google" : /whatsapp|wa\.me/.test(host) ? "whatsapp" : /tiktok/.test(host) ? "tiktok" : /youtube|youtu\.be/.test(host) ? "youtube" : host.replace(/^www\./, "");
      }
    }
    s = s.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 30) || "direto";
    sessionStorage.setItem(SRC_KEY, s);
    return s;
  } catch {
    return "direto";
  }
}

export function track(event: string) {
  try {
    // O aparelho do dono (modo teste ligado) não entra na contagem.
    if (localStorage.getItem("um-sinal-teste")) return;
    const k = `um-sinal-m:${event}`;
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, "1");
    const body = JSON.stringify({ e: event, s: source() });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/m", body);
    else void fetch("/api/m", { method: "POST", body, keepalive: true });
  } catch {
    // medição nunca atrapalha a pessoa
  }
}
