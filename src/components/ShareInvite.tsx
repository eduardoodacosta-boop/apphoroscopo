"use client";

import { useState } from "react";
import { comboLink, whatsappText } from "@/lib/combo-client";

/** Botões para mandar o convite: WhatsApp e copiar o link. */
export function ShareInvite({ id, aName, relation }: { id: string; aName: string; relation: string }) {
  const [copied, setCopied] = useState(false);
  const text = whatsappText(aName, relation, id);
  return (
    <div className="mt-4 grid gap-2">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1f9d55] px-6 py-4 text-lg font-semibold text-white transition hover:brightness-110"
      >
        Enviar pelo WhatsApp
      </a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(comboLink(id));
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
          } catch {
            setCopied(false);
          }
        }}
        className="inline-flex w-full items-center justify-center rounded-full border border-line px-6 py-3 font-semibold transition hover:border-muted"
      >
        {copied ? "Link copiado" : "Copiar o link"}
      </button>
    </div>
  );
}
