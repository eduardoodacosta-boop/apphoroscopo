import { cleanSource, EVENTS, track, type MetricEvent } from "@/lib/metrics";

// Recebe uma etapa do funil (sem dados pessoais).
export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(await request.text()) as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 204 });
  }
  const e = body.e;
  if (typeof e === "string" && (EVENTS as readonly string[]).includes(e)) {
    await track(e as MetricEvent, cleanSource(body.s)).catch(() => undefined);
  }
  return new Response(null, { status: 204 });
}
