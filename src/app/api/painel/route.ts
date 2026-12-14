import { report } from "@/lib/metrics";
import { storeEnabled } from "@/lib/store";
import { validTestCode } from "@/lib/test-mode";

// Números do funil para o dono do site (protegido pelo código secreto TESTE_CODIGO).
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (!validTestCode(body.code)) return Response.json({ error: "Código inválido." }, { status: 403 });
  if (!storeEnabled()) return Response.json({ error: "Banco de dados indisponível." }, { status: 503 });
  return Response.json({ rows: await report(14) }, { headers: { "Cache-Control": "no-store" } });
}
