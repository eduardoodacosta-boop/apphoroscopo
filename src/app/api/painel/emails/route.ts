import type { Lead } from "@/lib/leads";
import { redis, storeEnabled } from "@/lib/store";
import { validTestCode } from "@/lib/test-mode";

// Exporta a base de e-mails em CSV, só para o dono (código TESTE_CODIGO).
type Cliente = { email: string; name?: string; source?: string; updatedAt?: string };

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // Evita fórmula ao abrir no Excel/Sheets e escapa aspas.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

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

  const [leadEmails, clienteEmails] = await Promise.all([redis().smembers("leads"), redis().smembers("clientes")]);
  const [leads, clientes] = await Promise.all([
    getMany<Lead>(leadEmails.map((e) => `lead:${e}`)),
    getMany<Cliente>(clienteEmails.map((e) => `cliente:${e}`)),
  ]);

  const byEmail = new Map<string, { nome?: string; signo?: string; origem?: string; ofertas: boolean; cliente: boolean; data?: string }>();
  for (const l of leads) {
    if (!l) continue;
    byEmail.set(l.email, { nome: l.name, signo: l.sign, origem: l.source, ofertas: true, cliente: false, data: l.consentAt });
  }
  for (const c of clientes) {
    if (!c) continue;
    const old = byEmail.get(c.email);
    byEmail.set(c.email, old ? { ...old, nome: old.nome ?? c.name, cliente: true } : { nome: c.name, origem: c.source, ofertas: false, cliente: true, data: c.updatedAt });
  }

  const lines = [["email", "nome", "pode_receber_ofertas", "pagou", "signo", "origem", "data"].join(",")];
  for (const [email, r] of [...byEmail].sort((a, b) => (b[1].data ?? "").localeCompare(a[1].data ?? ""))) {
    lines.push(
      [email, r.nome, r.ofertas ? "sim" : "não (só e-mail da compra)", r.cliente ? "sim" : "não", r.signo, r.origem, r.data?.slice(0, 10)]
        .map(cell)
        .join(","),
    );
  }
  return new Response("\uFEFF" + lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="um-sinal-emails.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
