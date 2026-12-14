"use client";

// Guarda no aparelho o código do modo de teste, vindo de umsinal.com.br/leitura?teste=CODIGO.
// ?teste=sair desliga. O código é conferido no servidor; aqui só decide se o botão de teste aparece.

const KEY = "um-sinal-teste";

export function captureTestCode() {
  try {
    const url = new URL(window.location.href);
    const v = url.searchParams.get("teste");
    if (v === null) return;
    if (v === "sair") localStorage.removeItem(KEY);
    else if (v.trim().length >= 12) localStorage.setItem(KEY, v.trim());
    url.searchParams.delete("teste");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  } catch {
    // sem armazenamento
  }
}

export function getTestCode(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setTestCode(code: string | null) {
  try {
    if (code && code.trim().length >= 12) localStorage.setItem(KEY, code.trim());
    else localStorage.removeItem(KEY);
  } catch {
    // sem armazenamento
  }
}
