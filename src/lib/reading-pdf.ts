import PDFDocument from "pdfkit";
import type { FullReading } from "./full-reading";

// PDF da leitura completa: capa escura com a mão e as linhas douradas, páginas claras com o texto.
// Só roda no servidor. A foto (se vier) é usada só na memória, para montar o arquivo.

export type PdfFonts = { serif: Buffer; sans: Buffer; sansBold: Buffer };

const C = {
  night: "#17111c",
  night2: "#241a2c",
  cream: "#f7f1ea",
  card: "#fffaf4",
  ink: "#241a2c",
  muted: "#6a5e72",
  line: "#e5d9cc",
  gold: "#b98a3a",
  goldLight: "#e3bd74",
  henna: "#9e4325",
};

const PAGE = { w: 595.28, h: 841.89 };
const M = 56;
const W = PAGE.w - M * 2;

function dateBR(d = new Date()) {
  return d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
}

function splitLead(text: string): [string, string] {
  const m = text.match(/^([\s\S]+?[.!?…])\s+([\s\S]+)$/);
  if (!m || m[1].length < 20) return [text, ""];
  return [m[1], m[2]];
}

export async function readingPdf(opts: {
  name: string;
  reading: FullReading;
  question?: string | null;
  sign?: string | null;
  image?: Buffer | null;
  fonts: PdfFonts;
}): Promise<Buffer> {
  const { name, reading: r, fonts } = opts;
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: M, bottom: M, left: M, right: M },
    autoFirstPage: false,
    bufferPages: true,
    info: { Title: `Leitura de mão de ${name} · Um Sinal`, Author: "Um Sinal", Subject: r.title },
  });
  doc.registerFont("serif", fonts.serif);
  doc.registerFont("sans", fonts.sans);
  doc.registerFont("bold", fonts.sansBold);

  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))));

  // ---------- Capa ----------
  doc.addPage();
  doc.rect(0, 0, PAGE.w, PAGE.h).fill(C.night);
  // brilho suave atrás da mão
  const glow = doc.radialGradient(PAGE.w / 2, 380, 10, PAGE.w / 2, 380, 300);
  glow.stop(0, C.goldLight, 0.18).stop(1, C.night, 0);
  doc.rect(0, 80, PAGE.w, 600).fill(glow);
  stars(doc);

  doc.font("bold").fontSize(9).fillColor(C.goldLight).text("UM SINAL  ·  LEITURA DE MÃO", M, 52, { width: W, align: "center", characterSpacing: 2.5 });

  let y = 92;
  doc.font("sans").fontSize(12).fillColor("#c9bccf").text(`A leitura completa da mão de ${name}`, M, y, { width: W, align: "center" });
  y += 26;
  doc.font("serif").fontSize(28).fillColor("#f6ede2");
  doc.text(r.title, M + 20, y, { width: W - 40, align: "center", lineGap: 2 });
  y = doc.y + 14;

  if (r.essence?.length) {
    doc.font("serif").fontSize(14).fillColor(C.goldLight).text(r.essence.join("   ·   "), M, y, { width: W, align: "center" });
    y = doc.y + 18;
  }

  const imgTop = y;
  const imgH = Math.min(380, PAGE.h - imgTop - 210);
  const imgW = imgH * 0.75;
  if (opts.image) {
    const x = (PAGE.w - imgW) / 2;
    doc.save();
    doc.roundedRect(x, imgTop, imgW, imgH, 18).clip();
    doc.rect(x, imgTop, imgW, imgH).fill(C.night2);
    try {
      doc.image(opts.image, x, imgTop, { cover: [imgW, imgH], align: "center", valign: "center" });
    } catch {
      // imagem inválida: a capa segue sem a foto
    }
    doc.restore();
    doc.roundedRect(x, imgTop, imgW, imgH, 18).lineWidth(1).strokeColor(C.gold).strokeOpacity(0.6).stroke();
    doc.strokeOpacity(1);
    y = imgTop + imgH + 24;
  } else {
    y = imgTop + 10;
  }

  doc.font("sans").fontSize(11.5).fillColor("#e6dbe9").text(r.intro, M + 30, y, { width: W - 60, align: "center", lineGap: 3 });

  doc.page.margins.bottom = 0;
  doc.font("sans").fontSize(9).fillColor("#a99bb2");
  const meta = [dateBR(), opts.sign ? `Signo: ${opts.sign}` : "", "umsinal.com.br"].filter(Boolean).join("   ·   ");
  doc.text(meta, M, PAGE.h - 62, { width: W, align: "center" });

  // ---------- Páginas de conteúdo ----------
  const cur = { name: "sans", size: 11 };
  const F = (name: string, size?: number) => {
    cur.name = name;
    if (size !== undefined) cur.size = size;
    return doc.font(name).fontSize(cur.size);
  };
  const newPage = () => {
    const keep = { ...cur };
    doc.addPage();
    doc.rect(0, 0, PAGE.w, PAGE.h).fill(C.cream);
    doc.font("bold").fontSize(8).fillColor(C.gold).text(`UM SINAL  ·  A MÃO DE ${name.toUpperCase()}`, M, 28, { width: W, characterSpacing: 1.8 });
    doc.y = M + 6;
    F(keep.name, keep.size);
  };
  const bottom = PAGE.h - M - 10;
  const ensure = (h: number) => {
    if (doc.y + h > bottom) newPage();
  };
  const body = (t: string, opt: { x?: number; w?: number; size?: number; color?: string; gap?: number } = {}) => {
    const x = opt.x ?? M;
    const w = opt.w ?? W;
    F("sans", opt.size ?? 11);
    const h = doc.heightOfString(t, { width: w, lineGap: 3.2 });
    ensure(h);
    doc.fillColor(opt.color ?? C.ink).text(t, x, doc.y, { width: w, lineGap: 3.2 });
    doc.y += opt.gap ?? 8;
  };
  const kicker = (t: string) => {
    ensure(70);
    F("bold", 8.5).fillColor(C.gold).text(t.toUpperCase(), M, doc.y, { width: W, characterSpacing: 2 });
    doc.y += 4;
  };
  const h2 = (t: string) => {
    F("serif", 22);
    ensure(doc.heightOfString(t, { width: W }) + 40);
    doc.fillColor(C.ink).text(t, M, doc.y, { width: W });
    doc.y += 12;
  };
  const highlight = (t: string, x = M, w = W) => {
    F("serif", 15);
    const h = doc.heightOfString(t, { width: w - 16, lineGap: 2 });
    ensure(h + 16);
    const top = doc.y;
    doc.rect(x, top + 1, 2.2, h - 2).fill(C.gold);
    doc.fillColor(C.ink).text(t, x + 14, top, { width: w - 16, lineGap: 2 });
    doc.y = top + h + 10;
  };

  newPage();

  if (r.questionAnswer) {
    kicker("Você perguntou");
    if (opts.question) {
      F("serif", 16).fillColor(C.ink).text(`“${opts.question}”`, M, doc.y, { width: W });
      doc.y += 8;
    }
    body(r.questionAnswer, { gap: 22 });
  }

  if (r.signs.length) {
    kicker(`${r.signs.length} sinais`);
    h2("O que só a sua mão mostra");
    r.signs.forEach((g, i) => {
      const [lead, rest] = splitLead(g.text);
      F("serif", 14);
      const leadH = doc.heightOfString(lead, { width: W - 34, lineGap: 2 });
      F("sans", 10.5);
      const restH = rest ? doc.heightOfString(rest, { width: W - 34, lineGap: 3 }) : 0;
      F("bold", 8.5);
      const titleH = doc.heightOfString(g.title, { width: W - 34 });
      ensure(titleH + leadH + restH + 26);
      const top = doc.y;
      doc.circle(M + 10, top + 7, 10).fill("#efe2cf");
      F("serif", 10).fillColor(C.gold).text(String(i + 1), M, top + 1.5, { width: 20, align: "center" });
      F("bold", 8.5).fillColor(C.muted).text(g.title, M + 34, top, { width: W - 34 });
      doc.y += 5;
      F("serif", 14).fillColor(C.ink).text(lead, M + 34, doc.y, { width: W - 34, lineGap: 2 });
      if (rest) {
        doc.y += 4;
        F("sans", 10.5).fillColor(C.ink).text(rest, M + 34, doc.y, { width: W - 34, lineGap: 3 });
      }
      doc.y += 16;
    });
    doc.y += 8;
  }

  kicker("Linha por linha");
  h2("O mapa da sua mão");
  for (const s of r.sections) {
    F("serif", 18);
    ensure(140);
    doc.fillColor(C.ink).text(s.heading, M, doc.y, { width: W });
    doc.y += 2;
    F("bold", 9.5).fillColor(C.gold).text("Na sua mão: ", M, doc.y, { continued: true, width: W });
    F("sans").fillColor(C.muted).text(s.seen, { width: W });
    doc.y += 8;
    if (s.highlight) highlight(s.highlight);
    s.reading.forEach((p, i) => {
      // O último parágrafo vai junto com o "Seu dom", para a caixa não ficar sozinha no topo da página.
      if (i === s.reading.length - 1 && s.gift) {
        F("sans", 11);
        const ph = doc.heightOfString(p, { width: W, lineGap: 3.2 });
        F(cur.name, 10.5);
        const gh = doc.heightOfString(`Seu dom: ${s.gift}`, { width: W - 40 });
        ensure(ph + gh + 34);
      }
      body(p);
    });
    if (s.gift) {
      F("sans", 10.5);
      const t = `Seu dom: ${s.gift}`;
      const h = doc.heightOfString(t, { width: W - 40 });
      ensure(h + 18);
      const top = doc.y;
      doc.roundedRect(M, top, W, h + 14, 8).fill(C.card);
      star(doc, M + 14, top + 7 + h / 2, 4.5, C.gold);
      F("bold", 10.5).fillColor(C.ink).text("Seu dom: ", M + 26, top + 7, { continued: true, width: W - 40 });
      F("sans").text(s.gift, { width: W - 40 });
      doc.y = top + h + 14 + 6;
    }
    doc.moveTo(M, doc.y + 8).lineTo(M + W, doc.y + 8).lineWidth(0.6).strokeColor(C.line).stroke();
    doc.y += 22;
  }

  kicker("O seu tema");
  h2(r.topicTitle);
  if (r.topicHighlight) highlight(r.topicHighlight);
  r.topic.forEach((p) => body(p));
  doc.y += 14;

  // Conselho final, em caixa dourada
  {
    F("sans", 11.5);
    const advH = doc.heightOfString(r.advice, { width: W - 60, lineGap: 3, align: "center" });
    F("sans", 10.5);
    const ritH = r.ritual ? doc.heightOfString(r.ritual, { width: W - 80, lineGap: 3 }) + 34 : 0;
    const boxH = 58 + advH + (r.ritual ? ritH + 16 : 0) + 22;
    ensure(boxH + 10);
    const top = doc.y;
    doc.roundedRect(M, top, W, boxH, 14).fill(C.card);
    doc.roundedRect(M, top, W, boxH, 14).lineWidth(1).strokeColor(C.gold).stroke();
    star(doc, PAGE.w / 2, top + 22, 6, C.gold);
    F("serif", 17).fillColor(C.ink).text("Um conselho da sua mão", M, top + 34, { width: W, align: "center" });
    F("sans", 11.5).fillColor(C.ink).text(r.advice, M + 30, doc.y + 8, { width: W - 60, lineGap: 3, align: "center" });
    if (r.ritual) {
      const rt = doc.y + 14;
      doc.roundedRect(M + 24, rt, W - 48, ritH, 10).fill(C.cream);
      F("bold", 8).fillColor(C.gold).text("UM GESTO PARA ESTA SEMANA", M + 40, rt + 12, { width: W - 80, characterSpacing: 1.6 });
      F("sans", 10.5).fillColor(C.ink).text(r.ritual, M + 40, doc.y + 4, { width: W - 80, lineGap: 3 });
    }
    doc.y = top + boxH + 24;
  }

  body(
    "Leitura de entretenimento e autoconhecimento, escrita por inteligência artificial a partir dos traços da sua mão e da tradição da quiromancia. Não substitui orientação médica, psicológica, jurídica ou financeira.",
    { size: 8.5, color: C.muted },
  );

  // Rodapé com número da página (menos na capa)
  const range = doc.bufferedPageRange();
  for (let i = 1; i < range.count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0;
    doc.font("sans").fontSize(8.5).fillColor(C.muted);
    doc.text(`umsinal.com.br   ·   ${i + 1}`, M, PAGE.h - 34, { width: W, align: "right", lineBreak: false });
  }

  doc.end();
  return done;
}

function star(doc: PDFKit.PDFDocument, cx: number, cy: number, r: number, color: string) {
  const k = r * 0.32;
  doc
    .moveTo(cx, cy - r)
    .lineTo(cx + k, cy - k)
    .lineTo(cx + r, cy)
    .lineTo(cx + k, cy + k)
    .lineTo(cx, cy + r)
    .lineTo(cx - k, cy + k)
    .lineTo(cx - r, cy)
    .lineTo(cx - k, cy - k)
    .closePath()
    .fill(color);
}

function stars(doc: PDFKit.PDFDocument) {
  // Estrelas fixas (sem aleatoriedade: o mesmo PDF sai sempre igual).
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * PAGE.w;
    const y = rnd() * PAGE.h;
    const r = 0.4 + rnd() * 0.9;
    doc.circle(x, y, r).fillOpacity(0.25 + rnd() * 0.5).fill("#f3e6cf");
  }
  doc.fillOpacity(1);
}
