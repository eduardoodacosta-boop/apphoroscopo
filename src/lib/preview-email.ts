import { randomUUID } from "crypto";
import { esc, layout, SITE } from "./email";
import type { Preview } from "./reading";
import { redis, storeEnabled } from "./store";

// Prévia grátis guardada por 7 dias (só o texto, nunca a foto) para a pessoa receber por e-mail.
export type SavedPreview = {
  name: string;
  topic: string;
  title: string;
  wow?: { see: string; reveal: string };
  hook: string;
  signsTotal: number;
  locked: string[];
};

const key = (id: string) => `previa:${id}`;
const TTL = 7 * 24 * 60 * 60;

export async function savePreview(p: SavedPreview): Promise<string | null> {
  if (!storeEnabled()) return null;
  const id = randomUUID();
  await redis().set(key(id), p, { ex: TTL });
  return id;
}

export async function loadPreview(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id) || !storeEnabled()) return null;
  return (await redis().get<SavedPreview>(key(id))) ?? null;
}

/** Só um envio por prévia (evita usar o site para mandar e-mail em massa). */
export async function claimPreviewSend(id: string) {
  return (await redis().set(`previa-enviada:${id}`, 1, { nx: true, ex: TTL })) === "OK";
}

export async function releasePreviewSend(id: string) {
  await redis().del(`previa-enviada:${id}`);
}

export function fromPreview(name: string, topic: string, p: Preview): SavedPreview {
  return { name, topic, title: p.title, wow: p.wow, hook: p.hook, signsTotal: p.signsTotal, locked: p.locked };
}

export function previewEmail(p: SavedPreview) {
  const link = `${SITE}/leitura?utm_source=email&utm_medium=previa`;
  const first = p.name.split(" ")[0];
  const wow = p.wow
    ? `<p style="margin:0 0 6px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#7d6f66">O sinal mais forte da sua mão</p>
<p style="margin:0 0 8px">${esc(p.wow.see)}</p>
<p style="margin:0 0 18px;padding-left:12px;border-left:3px solid #c9a15a;font-size:19px;line-height:1.4;color:#2b2320">${esc(p.wow.reveal)}</p>`
    : "";
  const locked = p.locked.map((t) => `<li style="margin:0 0 6px">🔒 ${esc(t)}</li>`).join("");
  const html = layout(`
<p style="margin:0 0 6px;font-size:14px;color:#7d6f66">A prévia da mão de ${esc(first || "você")}</p>
<p style="margin:0 0 16px;font-size:23px;line-height:1.3;color:#2b2320">${esc(p.title)}</p>
${wow}
<p style="margin:0 0 18px">${esc(p.hook)}</p>
<p style="margin:0 0 8px;font-weight:bold">Ainda bloqueados na sua mão (${p.locked.length} de ${p.signsTotal} sinais):</p>
<ul style="margin:0 0 18px;padding-left:4px;list-style:none">${locked}</ul>
<p style="margin:0 0 20px"><a href="${link}" style="display:inline-block;background:#7a3e2c;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-family:Arial,sans-serif;font-weight:bold">Abrir a leitura completa · R$ 9,90</a></p>
<p style="margin:0 0 8px;font-size:14px;color:#5c4f47">Por privacidade, a foto da sua mão não é guardada por nós. Para abrir a leitura completa, é só mandar a foto de novo no site: leva 1 minuto.</p>
<p style="margin:0;font-size:13px;color:#7d6f66">Você recebeu este e-mail porque pediu a sua prévia no site. Não enviamos ofertas sem a sua permissão.</p>`);
  const text = [
    `A prévia da mão de ${first || "você"}`,
    p.title,
    p.wow ? `O sinal mais forte da sua mão: ${p.wow.see}\n${p.wow.reveal}` : "",
    p.hook,
    `Ainda bloqueados (${p.locked.length} de ${p.signsTotal} sinais):\n${p.locked.map((t) => `- ${t}`).join("\n")}`,
    `Abrir a leitura completa (R$ 9,90): ${link}`,
    "Por privacidade, a foto da sua mão não é guardada por nós. Para abrir a leitura completa, é só mandar a foto de novo no site.",
    "Um Sinal · CNPJ 70.538.690/0001-12",
  ]
    .filter(Boolean)
    .join("\n\n");
  return { subject: `Sua prévia: ${p.title}`, html, text };
}
