import { Plus } from "lucide-react";
export function Perguntas({ itens }: { itens: [string, string][] }) {
  return <div className="border-t border-[#1a1a1a]">{itens.map(([p, r]) => (
    <details key={p} className="vperg group border-b border-[#1a1a1a]"><summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[19px] font-medium tracking-[-0.01em] text-[#ededed] [&::-webkit-details-marker]:hidden">{p}<Plus className="size-5 shrink-0 text-[#8f8f8f] transition-transform duration-300 group-open:rotate-45" /></summary><p className="max-w-[720px] pb-7 text-[16px] leading-7 text-[#a1a1a1]">{r}</p></details>))}</div>;
}
