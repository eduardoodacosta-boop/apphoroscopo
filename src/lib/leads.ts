import { redis } from "./store";

// Base de e-mails com consentimento (LGPD): quem pediu para receber dicas e novidades de horóscopo e tarô.
// Guarda o texto exato que a pessoa aceitou e quando.

export const OPT_IN_TEXT =
  "Quero receber por e-mail dicas e novidades sobre horóscopo e tarô do Um Sinal. Posso cancelar quando quiser.";

export type Lead = {
  email: string;
  name?: string;
  sign?: string;
  source: string;
  consentText: string;
  consentAt: string;
};

export async function saveLead(l: Omit<Lead, "consentText" | "consentAt">) {
  const key = `lead:${l.email}`;
  const old = await redis().get<Lead>(key);
  const lead: Lead = {
    ...old,
    ...Object.fromEntries(Object.entries(l).filter(([, v]) => v)),
    email: l.email,
    source: old?.source ?? l.source,
    consentText: OPT_IN_TEXT,
    consentAt: new Date().toISOString(),
  } as Lead;
  await redis().set(key, lead);
  await redis().sadd("leads", l.email);
}
