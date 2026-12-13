// Envio de e-mail pelo Resend (https://resend.com). Só roda no servidor (usa RESEND_API_KEY).
// Sem a chave, nada é enviado e o site segue funcionando.

export const SITE = "https://www.umsinal.com.br";
const FROM = process.env.EMAIL_FROM ?? "Um Sinal <leitura@umsinal.com.br>";
const REPLY_TO = process.env.EMAIL_REPLY_TO ?? "contato@umsinal.com.br";

export function emailEnabled() {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

type Mail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey: string;
  /** Anexos em base64 (ex.: o PDF da leitura). */
  attachments?: { filename: string; content: string }[];
};

export async function sendEmail(mail: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        // O mesmo pedido não gera e-mail repetido (o Resend guarda a chave por 24 h).
        "Idempotency-Key": mail.idempotencyKey,
      },
      body: JSON.stringify({
        from: FROM,
        to: [mail.to],
        reply_to: REPLY_TO,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        ...(mail.attachments?.length ? { attachments: mail.attachments } : {}),
      }),
      signal: AbortSignal.timeout(mail.attachments?.length ? 20000 : 8000),
    });
    if (!res.ok) {
      console.error("resend", res.status, (await res.text().catch(() => "")).slice(0, 300));
      return false;
    }
    return true;
  } catch (e) {
    console.error("resend falhou", (e as Error).message);
    return false;
  }
}

export function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Moldura simples, legível em qualquer app de e-mail (tabelas e estilos inline). */
export function layout(inner: string) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f6f1ea;font-family:Georgia,'Times New Roman',serif;color:#2b2320">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1ea"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf9;border-radius:16px;border:1px solid #eadfd2">
<tr><td style="padding:28px 28px 8px;font-size:20px;font-weight:bold;color:#7a3e2c">Um Sinal</td></tr>
<tr><td style="padding:8px 28px 28px;font-size:16px;line-height:1.6">${inner}</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid #eadfd2;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:#7d6f66">
Leitura de mão para autoconhecimento e entretenimento, feita com inteligência artificial a partir da tradição da quiromancia. Não substitui orientação médica, psicológica, jurídica ou financeira.<br>
Um Sinal · CNPJ 70.538.690/0001-12 · <a href="${SITE}" style="color:#7a3e2c">umsinal.com.br</a> · Dúvidas? Responda este e-mail.
</td></tr></table></td></tr></table></body></html>`;
}
