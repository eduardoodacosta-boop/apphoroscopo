// Utilidades do navegador para a combinação de mãos.

export const RELATION_TEXT: Record<string, { em: string; emoji: string }> = {
  Amor: { em: "no amor", emoji: "💞" },
  Trabalho: { em: "no trabalho", emoji: "🤝" },
  Amizade: { em: "na amizade", emoji: "✨" },
  Família: { em: "em família", emoji: "🏡" },
};

export const comboLink = (id: string) => `${window.location.origin}/c/${id}`;

export function whatsappText(aName: string, relation: string, id: string) {
  const r = RELATION_TEXT[relation] ?? { em: "", emoji: "✨" };
  return `${aName} leu a própria mão no Um Sinal e quer saber se as mãos de vocês combinam ${r.em} ${r.emoji} Leva 1 minuto: ${comboLink(id)}`;
}

const MINE = "um-sinal-convites";

/** Convites criados neste aparelho (para reconhecer quem convidou). */
export function rememberInvite(id: string) {
  try {
    const list = JSON.parse(localStorage.getItem(MINE) ?? "[]") as string[];
    localStorage.setItem(MINE, JSON.stringify([id, ...list.filter((x) => x !== id)].slice(0, 20)));
  } catch {
    // sem armazenamento
  }
}
export function isMyInvite(id: string) {
  try {
    return (JSON.parse(localStorage.getItem(MINE) ?? "[]") as string[]).includes(id);
  } catch {
    return false;
  }
}
