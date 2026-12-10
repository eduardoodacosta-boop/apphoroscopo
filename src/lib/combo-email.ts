import { esc, layout, SITE } from "./email";
import type { Combo } from "./combo";

export function comboReadyEmail(c: Combo) {
  const link = `${SITE}/c/${c.id}`;
  const names = `${c.a.name} e ${c.b?.name ?? ""}`;
  const f = c.full!;
  const p = (s: string) => `<p style="margin:0 0 12px">${esc(s)}</p>`;
  const h = (s: string) => `<p style="margin:22px 0 8px;font-size:19px;color:#7a3e2c">${esc(s)}</p>`;
  const html = layout(`
<p style="margin:0 0 6px;font-size:14px;color:#7d6f66">A combinação das mãos de ${esc(names)} · ${esc(c.relation)}</p>
<p style="margin:0 0 4px;font-size:40px;line-height:1;color:#7a3e2c">${c.preview?.score ?? ""}%</p>
<p style="margin:0 0 16px;font-size:23px;line-height:1.3;color:#2b2320">${esc(f.title)}</p>
${p(f.intro)}
${h("Os sinais dessa combinação")}${f.signs.map((s) => `<p style="margin:0 0 4px;font-weight:bold">${esc(s.title)}</p>${p(s.text)}`).join("")}
${h("Onde as mãos se completam")}${f.strengths.map(p).join("")}
${h("Onde podem se desencontrar")}${f.tensions.map(p).join("")}
<div style="margin:22px 0 0;padding:16px;border-radius:12px;background:#f6ece2">${p(f.advice)}</div>
<p style="margin:20px 0 0"><a href="${link}" style="color:#7a3e2c">Ver a combinação no site</a> (o link fica no ar por 30 dias).</p>`);
  const text = [
    `A combinação das mãos de ${names} (${c.relation}): ${c.preview?.score}%`,
    f.title,
    f.intro,
    ...f.signs.map((s) => `${s.title}\n${s.text}`),
    "ONDE AS MÃOS SE COMPLETAM",
    ...f.strengths,
    "ONDE PODEM SE DESENCONTRAR",
    ...f.tensions,
    f.advice,
    `Ver no site: ${link}`,
  ].join("\n\n");
  return { subject: `${names}: a combinação das suas mãos`, html, text };
}
