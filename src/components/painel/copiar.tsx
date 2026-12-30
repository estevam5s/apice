"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function Copiar({ texto, rotulo = "Copiar" }: { texto: string; rotulo?: string }) {
  const [msg, setMsg] = useState("");
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setMsg("Copiado"); } catch { setMsg("O navegador não deixou copiar"); }
    setTimeout(() => setMsg(""), 2000);
  };
  return <button type="button" onClick={copiar} className="btn btn-ghost btn-sm" aria-live="polite">{msg === "Copiado" ? <Check className="size-4" /> : <Copy className="size-4" />}{msg || rotulo}</button>;
}
