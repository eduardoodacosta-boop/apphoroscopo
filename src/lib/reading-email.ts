import { esc, layout, SITE } from "./email";
import type { FullReading } from "./full-reading";

// E-mails do pós-compra: confirmação do Pix e a leitura completa (para guardar).

export function paidEmail(orderId: string) {
  const link = `${SITE}/leitura`;
  const html = layout(`
<p style="margin:0 0 12px;font-size:22px;color:#2b2320">Pagamento confirmado ✨</p>
<p style="margin:0 0 16px">Recebemos o seu Pix. Sua leitura completa está pronta para ser aberta.</p>
<p style="margin:0 0 20px"><a href="${link}" style="display:inline-block;background:#7a3e2c;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-family:Arial,sans-serif;font-weight:bold">Abrir minha leitura</a></p>
<p style="margin:0 0 8px;font-size:14px;color:#5c4f47">Abra no <b>mesmo celular ou computador</b> em que você tirou a foto. Por privacidade, a foto da sua mão fica só no seu aparelho e não é guardada por nós.</p>
<p style="margin:0;font-size:13px;color:#7d6f66">Se a leitura já apareceu na tela, ela também chega neste e-mail em instantes. Pedido ${esc(orderId)}.</p>`);
  const text = `Pagamento confirmado.\n\nRecebemos o seu Pix. Abra sua leitura completa em ${link}, no mesmo aparelho em que você tirou a foto (por privacidade, a foto fica só no seu aparelho).\n\nPedido ${orderId}.\n\nUm Sinal · CNPJ 70.538.690/0001-12`;
  return { subject: "Pagamento confirmado: sua leitura está pronta", html, text };
}

export function readingEmail(name: string, r: FullReading) {
  const p = (s: string) => `<p style="margin:0 0 12px">${esc(s)}</p>`;
  const h = (s: string) => `<p style="margin:24px 0 8px;font-size:19px;color:#7a3e2c">${esc(s)}</p>`;

  const signs = r.signs.map((s) => `<p style="margin:0 0 4px;font-weight:bold">${esc(s.title)}</p>${p(s.text)}`).join("");
  const quote = (t?: string) =>
    t ? `<p style="margin:4px 0 14px;padding-left:12px;border-left:3px solid #c9a15a;font-size:18px;line-height:1.4;color:#2b2320">${esc(t)}</p>` : "";
  const sections = r.sections
    .map(
      (s) =>
        `${h(s.heading)}<p style="margin:0 0 10px;font-style:italic;color:#5c4f47">${esc(s.seen)}</p>${quote(s.highlight)}${s.reading.map(p).join("")}` +
        (s.gift ? `<p style="margin:0 0 12px;color:#7a3e2c"><b>Seu dom:</b> ${esc(s.gift)}</p>` : ""),
    )
    .join("");
  const essence = r.essence?.length
    ? `<p style="margin:0 0 16px;color:#7a3e2c;font-size:16px">${r.essence.map(esc).join(" · ")}</p>`
    : "";

  const html = layout(`
<p style="margin:0 0 6px;font-size:14px;color:#7d6f66">A leitura completa da mão de ${esc(name)}</p>
<p style="margin:0 0 10px;font-size:24px;line-height:1.3;color:#2b2320">${esc(r.title)}</p>
${essence}
${p(r.intro)}
${h("Os sinais da sua mão")}${signs}
${sections}
${h(r.topicTitle)}${quote(r.topicHighlight)}${r.topic.map(p).join("")}
<div style="margin:24px 0 0;padding:16px;border-radius:12px;background:#f6ece2">${p(r.advice)}${
    r.ritual ? `<p style="margin:0"><b>Um gesto para esta semana:</b> ${esc(r.ritual)}</p>` : ""
  }</div>
<p style="margin:20px 0 0;font-size:14px">Gostou? Leia a mão de alguém especial em <a href="${SITE}" style="color:#7a3e2c">umsinal.com.br</a>.</p>`);

  const text = [
    `A leitura completa da mão de ${name}`,
    r.title,
    r.intro,
    "OS SINAIS DA SUA MÃO",
    ...r.signs.map((s) => `${s.title}\n${s.text}`),
    ...r.sections.map(
      (s) =>
        `${s.heading.toUpperCase()}\n${s.seen}${s.highlight ? `\n\n“${s.highlight}”` : ""}\n\n${s.reading.join("\n\n")}${s.gift ? `\n\nSeu dom: ${s.gift}` : ""}`,
    ),
    `${r.topicTitle.toUpperCase()}${r.topicHighlight ? `\n\n“${r.topicHighlight}”` : ""}\n${r.topic.join("\n\n")}`,
    r.advice + (r.ritual ? `\n\nUm gesto para esta semana: ${r.ritual}` : ""),
    `Um Sinal · ${SITE} · CNPJ 70.538.690/0001-12`,
  ].join("\n\n");

  return { subject: `${name}, sua leitura de mão completa`, html, text };
}

export function pdfEmail(name: string, r: FullReading) {
  const html = layout(`
<p style="margin:0 0 6px;font-size:14px;color:#7d6f66">A leitura da mão de ${esc(name)}</p>
<p style="margin:0 0 14px;font-size:24px;line-height:1.3;color:#2b2320">${esc(r.title)}</p>
${r.essence?.length ? `<p style="margin:0 0 16px;color:#7a3e2c;font-size:16px">${r.essence.map(esc).join(" · ")}</p>` : ""}
<p style="margin:0 0 12px">${esc(name)}, a sua leitura completa está no PDF anexo, para guardar, reler e mostrar para quem você quiser.</p>
${r.advice ? `<div style="margin:16px 0 0;padding:16px;border-radius:12px;background:#f6ece2"><p style="margin:0 0 6px;font-weight:bold">Um conselho da sua mão</p><p style="margin:0">${esc(r.advice)}</p></div>` : ""}
<p style="margin:20px 0 0;font-size:14px">Conhece alguém que ia gostar? A prévia é grátis em <a href="${SITE}/?utm_source=email-pdf" style="color:#7a3e2c">umsinal.com.br</a>.</p>`);
  const text = `${name}, a sua leitura completa está no PDF anexo.\n\n${r.title}\n\n${r.advice}\n\nConhece alguém que ia gostar? A prévia é grátis em ${SITE}\n\nUm Sinal · CNPJ 70.538.690/0001-12`;
  return { subject: `${name}, a sua leitura de mão em PDF`, html, text };
}
