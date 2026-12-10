"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hasPending } from "@/lib/pending-order";

/** Na página inicial: avisa que há uma leitura paga ou em pagamento para continuar neste aparelho. */
export function ResumeBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(hasPending());
  }, []);
  if (!show) return null;
  return (
    <Link
      href="/leitura"
      className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-gold bg-card px-5 py-4"
    >
      <span>Você tem uma leitura em andamento neste aparelho.</span>
      <span className="font-semibold text-henna">Continuar</span>
    </Link>
  );
}
