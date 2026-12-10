import { askClaudeJson } from "./claude";
import {
  FULL_SCHEMA,
  FULL_SYSTEM,
  fullUserText,
  loadCombo,
  lockCombo,
  saveCombo,
  toFull,
  unlockCombo,
  type Combo,
} from "./combo";
import { sendEmail } from "./email";
import { comboReadyEmail } from "./combo-email";

/**
 * Gera a combinação completa (se ainda não existe) e avisa por e-mail quem pagou e quem convidou.
 * Só usa as descrições em texto das mãos. Seguro para chamar mais de uma vez.
 */
export async function ensureComboFull(id: string): Promise<Combo | null> {
  let c = await loadCombo(id);
  if (!c || !c.paid || !c.b || !c.preview) return c;
  if (c.full) return c;
  if (!(await lockCombo(id))) return c;
  try {
    const r = await askClaudeJson({
      system: FULL_SYSTEM,
      schema: FULL_SCHEMA,
      text: fullUserText(c),
      maxTokens: 7000,
      label: "combinacao-completa",
    });
    const full = r.ok ? toFull(r.json) : null;
    if (!full) return c;
    c = { ...c, full };
    await saveCombo(c);
    const mail = comboReadyEmail(c);
    const to = new Set([c.paid?.email, c.a.email].filter((e): e is string => Boolean(e)));
    for (const email of to) {
      await sendEmail({ to: email, ...mail, idempotencyKey: `combo-${id}-${email}` });
    }
    return c;
  } finally {
    await unlockCombo(id);
  }
}
