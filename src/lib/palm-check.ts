"use client";

import type { HandLandmarker } from "@mediapipe/tasks-vision";
import { handProblems, imageStats, qualityProblems } from "./palm-rules";

// O modelo é baixado pelo navegador da pessoa direto do Google; o runtime (wasm) é servido pelo próprio site.
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const WASM_PATH = "/mediapipe/wasm";
const MAX_SIDE = 1280;
const STATS_SIDE = 256;

export type CheckResult = {
  ok: boolean;
  problems: string[];
  /** Foto redimensionada em JPEG, pronta para a leitura. */
  dataUrl?: string;
  /** Largura e altura da foto em dataUrl, em pixels. */
  size?: { w: number; h: number };
  /** Os 21 pontos da mão detectada (0 a 1), para desenhar as linhas sobre a foto. */
  landmarks?: { x: number; y: number }[];
  /** false quando o detector de mão não carregou e só a qualidade da imagem foi conferida. */
  handChecked: boolean;
};

let detectorPromise: Promise<HandLandmarker | null> | null = null;

/** Começa a carregar o detector de mão antes de a pessoa escolher a foto. */
export function preloadDetector() {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      try {
        const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
        const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
        return await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
          runningMode: "IMAGE",
          numHands: 2,
          minHandDetectionConfidence: 0.5,
        });
      } catch (e) {
        console.warn("Detector de mão indisponível; conferindo só a qualidade da foto.", e);
        detectorPromise = null;
        return null;
      }
    })();
  }
  return detectorPromise;
}

function drawScaled(bitmap: ImageBitmap, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas indisponível");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
}

export async function checkPalmPhoto(file: File): Promise<CheckResult> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return {
      ok: false,
      problems: ["Não consegui abrir essa imagem. Envie uma foto em JPG ou PNG."],
      handChecked: false,
    };
  }

  const small = drawScaled(bitmap, STATS_SIDE);
  const { data } = small.ctx.getImageData(0, 0, small.canvas.width, small.canvas.height);
  const gray = new Uint8ClampedArray(data.length / 4);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }
  const problems = qualityProblems(imageStats(gray, small.canvas.width, small.canvas.height));

  const full = drawScaled(bitmap, MAX_SIDE);
  bitmap.close();

  const detector = await preloadDetector();
  let landmarks: { x: number; y: number }[] | undefined;
  if (detector) {
    const result = detector.detect(full.canvas);
    problems.push(...handProblems(result.landmarks));
    if (result.landmarks.length === 1) landmarks = result.landmarks[0].map(({ x, y }) => ({ x, y }));
  }

  return {
    ok: problems.length === 0,
    problems,
    dataUrl: full.canvas.toDataURL("image/jpeg", 0.85),
    size: { w: full.canvas.width, h: full.canvas.height },
    landmarks,
    handChecked: detector !== null,
  };
}
