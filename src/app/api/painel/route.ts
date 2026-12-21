import { report } from "@/lib/metrics";
import { redis, storeEnabled } from "@/lib/store";
import type { Lead } from "@/lib/leads";
import { validTestCode } from "@/lib/test-mode";

// Números do funil para o dono do site (protegido pelo código secreto TESTE_CODIGO).
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (!validTestCode(body.code)) return Response.json({ error: "Código inválido." }, { status: 403 });
  if (!storeEnabled()) return Response.json({ error: "Banco de dados indisponível." }, { status: 503 });
  const [rows, lista] = await Promise.all([report(14), emailList()]);
  return Response.json({ rows, lista }, { headers: { "Cache-Control": "no-store" } });
}

// Tamanho da base de e-mails: só contagens, nenhum endereço sai daqui.
async function emailList() {
  const r = redis();
  const [emails, clientes, pagantes] = await Promise.all([r.smembers("leads"), r.scard("clientes"), r.scard("pagantes")]);
  const porOrigem: Record<string, number> = {};
  let ultimos7 = 0;
  const desde = Date.now() - 7 * 86400_000;
  const keys = emails.slice(0, 2000).map((e) => `lead:${e}`);
  for (let i = 0; i < keys.length; i += 100) {
    const leads = keys.slice(i, i + 100).length ? await r.mget<(Lead | null)[]>(...keys.slice(i, i + 100)) : [];
    for (const l of leads) {
      if (!l) continue;
      porOrigem[l.source] = (porOrigem[l.source] ?? 0) + 1;
      if (Date.parse(l.consentAt) >= desde) ultimos7++;
    }
  }
  return { total: emails.length, ultimos7, porOrigem, clientes, pagantes };
}
