// Pedido de Pix em andamento, guardado só no aparelho da pessoa (localStorage) por até 24 h,
// para a leitura continuar se a página fechar ou recarregar durante o pagamento.
// Apagado assim que a leitura completa é entregue ou a pessoa troca de foto.

export const ORDER_KEY = "um-sinal-pedido";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function loadPending<T>(): T | null {
  try {
    const raw = localStorage.getItem(ORDER_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as T & { savedAt?: number };
    if (!v.savedAt || Date.now() - v.savedAt > MAX_AGE_MS) {
      localStorage.removeItem(ORDER_KEY);
      return null;
    }
    return v;
  } catch {
    return null;
  }
}

export function storePending(v: object | null) {
  try {
    if (v) localStorage.setItem(ORDER_KEY, JSON.stringify({ ...v, savedAt: Date.now() }));
    else localStorage.removeItem(ORDER_KEY);
  } catch {
    // sem armazenamento (modo anônimo, espaço cheio): o pagamento segue só nesta página
  }
}

export function hasPending() {
  return loadPending() !== null;
}
