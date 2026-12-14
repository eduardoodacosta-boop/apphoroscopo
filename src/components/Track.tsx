"use client";

import { useEffect } from "react";
import { track } from "@/lib/track";

/** Marca uma etapa do funil quando a página abre. */
export function Track({ event }: { event: string }) {
  useEffect(() => {
    track(event);
  }, [event]);
  return null;
}
