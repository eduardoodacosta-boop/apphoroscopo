import { sendEmail } from "@/lib/email";
import { saveLead } from "@/lib/leads";
import { readingPdf, type PdfFonts } from "@/lib/reading-pdf";
import { pdfEmail } from "@/lib/reading-email";
import { loadReading, saveCustomer } from "@/lib/saved-reading";
import { redis, storeEnabled } from "@/lib/store";

export const maxDuration = 60;

// PDF da leitura completa: baixar ou receber por e-mail.
// O texto vem do que o site guardou para o pedido pago; a foto (opcional) só passa por aqui na memória.

const MAX_IMAGE_CHARS = 1_600_000;
const MAX_EMAILS_PER_ORDER = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

let fontsCache: Promise<PdfFonts> | null = null;
function loadFonts(origin: string): Promise<PdfFonts> {
  if (!fontsCache) {
    const get = async (f: string) => {
      const res = await fetch(new URL(`/fonts/${f}`, origin));
      if (!res.ok) throw new Error(`fonte ${f}: ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    };
    fontsCache = Promise.all([get("YoungSerif.ttf"), get("Figtree-500.ttf"), get("Figtree-700.ttf")])
      .then(([serif, sans, sansBold]) => ({ serif, sans, sansBold }))
      .catch((e) => {
        fontsCache = null;
        throw e;
      });
  }
  return fontsCache;
}

function fileName(name: string) {
  const clean = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 _-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return `Leitura-de-mao-${clean || "Um-Sinal"}.pdf`;
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  const action = body.action === "email" ? "email" : "download";

  const saved = await loadReading(orderId).catch(() => null);
  if (!saved) {
    return Response.json(
      { error: "Não encontrei esta leitura. Ela fica disponível para PDF por 30 dias depois da compra." },
      { status: 404 },
    );
  }

  let image: Buffer | null = null;
  if (typeof body.image === "string" && body.image.startsWith("data:image/jpeg;base64,") && body.image.length < MAX_IMAGE_CHARS) {
    image = Buffer.from(body.image.slice("data:image/jpeg;base64,".length), "base64");
  }

  let email = "";
  if (action === "email") {
    email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 120) : "";
    if (!EMAIL_RE.test(email)) return Response.json({ error: "Confira o e-mail." }, { status: 400 });
    if (storeEnabled()) {
      const k = `pdf-envios:${orderId}`;
      const n = await redis().incr(k);
      if (n === 1) await redis().expire(k, 24 * 60 * 60);
      if (n > MAX_EMAILS_PER_ORDER) {
        return Response.json({ error: "Muitos envios desta leitura hoje. Tente de novo amanhã." }, { status: 429 });
      }
    }
  }

  let pdf: Buffer;
  try {
    pdf = await readingPdf({
      name: saved.name,
      reading: saved.reading,
      question: saved.question,
      sign: saved.sign,
      image,
      fonts: await loadFonts(new URL(request.url).origin),
    });
  } catch (e) {
    console.error("pdf", (e as Error).message);
    return Response.json({ error: "Não consegui montar o PDF agora. Tente de novo." }, { status: 500 });
  }

  if (action === "download") {
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName(saved.name)}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const mail = pdfEmail(saved.name, saved.reading);
  const ok = await sendEmail({
    to: email,
    ...mail,
    idempotencyKey: `pdf-${orderId}-${email}`,
    attachments: [{ filename: fileName(saved.name), content: pdf.toString("base64") }],
  });
  if (!ok) return Response.json({ error: "Não consegui enviar o e-mail agora. Tente de novo." }, { status: 502 });

  await saveCustomer({ email, name: saved.name, orderId, source: "pdf" }).catch(() => undefined);
  if (body.optIn === true) {
    await saveLead({ email, name: saved.name, sign: saved.sign ?? undefined, source: "pdf" }).catch(() => undefined);
  }
  return Response.json({ ok: true });
}
