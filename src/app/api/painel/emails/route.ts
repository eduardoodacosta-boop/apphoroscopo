import type { Lead } from "@/lib/leads";
import { redis, storeEnabled } from "@/lib/store";
import { validTestCode } from "@/lib/test-mode";
import { buildXlsx } from "@/lib/xlsx";

// Exporta a base de e-mails em planilha Excel (.xlsx), só para o dono (código TESTE_CODIGO).
type Cliente = { email: string; name?: string; source?: string; updatedAt?: string };

async function getMany<T>(keys: string[]) {
  const out: (T | null)[] = [];
  for (let i = 0; i < keys.length; i += 100) {
    const part = keys.slice(i, i + 100);
    if (part.length) out.push(...(await redis().mget<(T | null)[]>(...part)));
  }
  return out;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (!validTestCode(body.code)) return Response.json({ error: "Código inválido." }, { status: 403 });
  if (!storeEnabled()) return Response.json({ error: "Banco de dados indisponível." }, { status: 503 });

  const [leadEmails, clienteEmails, payerEmails] = await Promise.all([
    redis().smembers("leads"),
    redis().smembers("clientes"),
    redis().smembers("pagantes"),
  ]);
  const payers = new Set(payerEmails);
  const [leads, clientes] = await Promise.all([
    getMany<Lead>(leadEmails.map((e) => `lead:${e}`)),
    getMany<Cliente>(clienteEmails.map((e) => `cliente:${e}`)),
  ]);

  const byEmail = new Map<string, { nome?: string; signo?: string; origem?: string; ofertas: boolean; cliente: boolean; data?: string }>();
  for (const l of leads) {
    if (!l) continue;
    byEmail.set(l.email, { nome: l.name, signo: l.sign, origem: l.source, ofertas: true, cliente: false, data: l.consentAt });
  }
  for (const e of payerEmails) {
    if (!byEmail.has(e)) byEmail.set(e, { ofertas: false, cliente: false, origem: "pix" });
  }
  for (const c of clientes) {
    if (!c) continue;
    const old = byEmail.get(c.email);
    byEmail.set(c.email, old ? { ...old, nome: old.nome ?? c.name, cliente: true } : { nome: c.name, origem: c.source, ofertas: false, cliente: true, data: c.updatedAt });
  }

  const header = ["E-mail", "Nome", "Pode receber ofertas?", "Pagou? (registro desde 21/12)", "Pediu o PDF por e-mail?", "Signo", "Origem", "Data"];
  const rows = [...byEmail]
    .sort((a, b) => (b[1].data ?? "").localeCompare(a[1].data ?? ""))
    .map(([email, r]) => [
      email,
      r.nome ?? "",
      r.ofertas ? "Sim" : "Não (só e-mail da compra)",
      payers.has(email) || r.cliente ? "Sim" : "Não registrado",
      r.cliente ? "Sim" : "Não",
      r.signo ?? "",
      r.origem ?? "",
      r.data ? r.data.slice(0, 10).split("-").reverse().join("/") : "",
    ]);
  const file = buildXlsx("E-mails", header, rows, [34, 18, 26, 26, 22, 13, 15, 12]);
  return new Response(file as BodyInit, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="um-sinal-emails.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
