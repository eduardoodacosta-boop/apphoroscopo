import { sendEmail, emailEnabled } from "@/lib/email";
import { validEmail } from "@/lib/mercadopago";
import { claimPreviewSend, loadPreview, previewEmail, releasePreviewSend } from "@/lib/preview-email";

// Manda a prévia grátis para o e-mail da pessoa (uma vez por prévia). Não entra na lista de novidades:
// isso só acontece com a caixinha marcada, por /api/inscrever.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const id = typeof body.previewId === "string" ? body.previewId : "";
  if (!validEmail(email)) return Response.json({ error: "Confira o e-mail." }, { status: 400 });
  if (!emailEnabled()) return Response.json({ error: "O envio de e-mail está desligado agora." }, { status: 503 });
  const p = await loadPreview(id);
  if (!p) return Response.json({ error: "Essa prévia expirou. Faça uma nova." }, { status: 404 });
  if (!(await claimPreviewSend(id))) return Response.json({ ok: true, already: true });
  const ok = await sendEmail({ to: email, ...previewEmail(p), idempotencyKey: `previa-${id}` });
  if (!ok) await releasePreviewSend(id).catch(() => undefined);
  if (!ok) return Response.json({ error: "Não consegui enviar agora. Tente de novo." }, { status: 502 });
  return Response.json({ ok: true });
}
