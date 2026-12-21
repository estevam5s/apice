export function PageHead({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <section className="mx-auto max-w-[1200px] px-5 pb-16 pt-20 sm:pt-28 lg:px-6">
      <p className="font-mono text-[12.5px] uppercase tracking-[0.14em] text-[#8f8f8f]">{eyebrow}</p>
      <h1 className="mt-5 max-w-[900px] text-[42px] font-normal leading-[1.04] tracking-[-0.045em] text-[#ededed] sm:text-[64px]">{title}</h1>
    </section>
  );
}

export function Block({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mx-auto grid max-w-[1200px] scroll-mt-20 gap-6 border-t border-[#1a1a1a] px-5 py-14 lg:grid-cols-[340px_minmax(0,1fr)] lg:px-6 [&>*]:min-w-0">
      <h2 className="text-[24px] font-medium leading-[1.2] tracking-[-0.02em] text-[#ededed]">{title}</h2>
      <div className="space-y-4 text-[16px] leading-7 text-[#a1a1a1] [&_b]:font-medium [&_b]:text-[#ededed] [&_code]:break-all [&_code]:rounded [&_code]:bg-[#1a1a1a] [&_code]:px-1.5 [&_code]:font-mono [&_code]:text-[13.5px] [&_code]:text-[#ededed]">{children}</div>
    </section>
  );
}
