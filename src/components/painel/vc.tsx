import Link from "next/link";
import { GitBranch, ExternalLink } from "lucide-react";
import { stateOf, ago } from "@/lib/format";

/** Bolinha de estado de deploy, como na Vercel. */
export function StateDot({ state, label = true }: { state?: string | null; label?: boolean }) {
  const s = stateOf(state);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px]">
      <span className={`size-2 rounded-full ${state === "BUILDING" ? "pulse-dot" : ""}`} style={{ background: s.dot }} />
      {label && <span className="text-ink-2">{s.label}</span>}
    </span>
  );
}

export function LiveCode({ code }: { code?: number | null }) {
  if (code == null) return <span className="text-[12.5px] text-faint">não verificado</span>;
  const ok = code >= 200 && code < 400;
  return <span className={`font-mono text-[12.5px] ${ok ? "text-ok" : "text-bad"}`}>{code === 0 ? "sem resposta" : `HTTP ${code}`}</span>;
}

export function Commit({ msg, branch, at }: { msg?: string | null; branch?: string | null; at?: string | null }) {
  return (
    <span className="block min-w-0">
      <span className="block truncate text-[13px] text-ink-2">{msg || <span className="text-faint">deploy pelo CLI, sem commit</span>}</span>
      <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted">
        {branch && <><GitBranch className="size-3" /><span className="font-mono">{branch}</span><span>·</span></>}
        {ago(at)}
      </span>
    </span>
  );
}

export function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 truncate text-[13px] text-slate hover:text-ink hover:underline">
      <span className="truncate">{children}</span><ExternalLink className="size-3 shrink-0" />
    </Link>
  );
}
