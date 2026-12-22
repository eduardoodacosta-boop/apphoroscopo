import { redis, storeEnabled } from "./store";

// Medição do funil sem cookies e sem dados pessoais: só contadores por dia, etapa e origem.

export const EVENTS = [
  "visita", // abriu a página inicial
  "inicio", // abriu o questionário (/leitura)
  "foto", // mandou a foto
  "previa", // viu a prévia
  "pix", // gerou o código Pix
  "pago", // pagamento confirmado
  "completa", // viu a leitura completa
  "pdf", // pediu o PDF por e-mail
  "baixou", // baixou o PDF
  "indicar", // tocou em mandar para alguém
  "pergunta", // usou a pergunta bônus depois da leitura
  "convite", // criou convite de combinação
  "convidado", // abriu um convite de combinação
  // Detalhe do caminho até a foto (questionário individual)
  "q_name", // viu a pergunta do nome
  "q_birth", // viu a pergunta da data de nascimento
  "q_hand", // viu a pergunta da mão
  "q_heart", // viu a pergunta do coração
  "q_topic", // viu a pergunta do tema
  "q_moment", // viu a pergunta do momento
  "q_fim", // viu a tela final do questionário
  "tela_foto", // chegou na tela da foto
  "foto_enviada", // escolheu ou tirou uma foto
  "foto_recusada", // a foto não passou na conferência
  // Motivo principal da recusa
  "recusa_escura",
  "recusa_clara",
  "recusa_tremida",
  "recusa_sem_mao",
  "recusa_duas_maos",
  "recusa_cortada",
  "recusa_longe",
  "recusa_dedos",
  "recusa_outra",
  "exemplo", // abriu o exemplo de leitura completa antes do Pix
  "previa_email", // pediu a prévia grátis por e-mail
] as const;

export type MetricEvent = (typeof EVENTS)[number];

const TTL = 180 * 24 * 60 * 60;

export function today(d = new Date()) {
  return d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }); // AAAA-MM-DD
}

export function cleanSource(s: unknown) {
  const v = typeof s === "string" ? s.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 30) : "";
  return v || "direto";
}

export async function track(event: MetricEvent, source: string) {
  if (!storeEnabled()) return;
  const day = today();
  const r = redis();
  await Promise.all([
    r.hincrby(`m:${day}`, event, 1),
    r.hincrby(`m:${day}:origem`, `${source}|${event}`, 1),
  ]);
  await Promise.all([r.expire(`m:${day}`, TTL), r.expire(`m:${day}:origem`, TTL)]);
}

export async function report(days = 14) {
  const r = redis();
  const list: string[] = [];
  for (let i = 0; i < days; i++) list.push(today(new Date(Date.now() - i * 864e5)));
  const rows = await Promise.all(
    list.map(async (day) => {
      const [counts, origem] = await Promise.all([
        r.hgetall<Record<string, number>>(`m:${day}`),
        r.hgetall<Record<string, number>>(`m:${day}:origem`),
      ]);
      return { day, counts: counts ?? {}, origem: origem ?? {} };
    }),
  );
  return rows;
}
