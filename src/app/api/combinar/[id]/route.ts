import { loadCombo, publicView } from "@/lib/combo";
import { storeEnabled } from "@/lib/store";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!storeEnabled()) return Response.json({ error: "Indisponível." }, { status: 503 });
  const { id } = await params;
  const c = await loadCombo(id);
  if (!c) return Response.json({ error: "Esse convite não existe ou já expirou." }, { status: 404 });
  return Response.json(publicView(c), { headers: { "Cache-Control": "no-store" } });
}
