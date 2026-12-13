"use client";

import { palmLines } from "./palm-lines";

// Foto da mão com as quatro linhas em dourado, para a capa do PDF. Feita no navegador, em memória.

const MAX_SIDE = 900;

export async function palmImage(
  photo: string,
  landmarks: { x: number; y: number }[] | undefined,
): Promise<string | null> {
  try {
    const img = new Image();
    img.src = photo;
    await img.decode();
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k);
    const h = Math.round(img.naturalHeight * k);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    // escurece levemente para o dourado aparecer
    ctx.fillStyle = "rgba(15, 10, 24, 0.22)";
    ctx.fillRect(0, 0, w, h);

    const lines = palmLines(landmarks, w, h);
    if (lines) {
      const lw = Math.max(2.5, w / 220);
      ctx.lineCap = "round";
      for (const d of Object.values(lines)) {
        const path = new Path2D(d);
        ctx.save();
        ctx.shadowColor = "rgba(255, 205, 120, 0.95)";
        ctx.shadowBlur = lw * 5;
        ctx.strokeStyle = "rgba(240, 196, 110, 0.55)";
        ctx.lineWidth = lw * 2.4;
        ctx.stroke(path);
        ctx.restore();
        ctx.strokeStyle = "#ffe2a6";
        ctx.lineWidth = lw;
        ctx.stroke(path);
      }
    }
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return null;
  }
}
