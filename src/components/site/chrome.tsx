"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { ApiceSymbol } from "@/components/brand";
import { LEGAL_LINKS } from "@/lib/legal-links";

const NAV = [["/produto", "Produto"], ["/produto#verificacoes", "Verificações"], ["/seguranca", "Segurança"], ["/changelog", "Mudanças"]] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true }); return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`sticky top-0 z-40 bg-black transition-[border-color] ${scrolled ? "border-b border-[#1f1f1f]" : "border-b border-transparent"}`}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-5 lg:px-6">
        <Link href="/" aria-label="Ápice, início" className="text-[#ededed]"><ApiceSymbol className="size-[26px]" /></Link>
        <nav className="hidden items-center gap-7 text-[14.5px] text-[#a1a1a1] md:flex">
          {NAV.map(([h, l]) => <Link key={h} href={h} className="transition hover:text-[#ededed]">{l}</Link>)}
        </nav>
        <div className="ml-auto hidden items-center gap-2.5 md:flex">
          <Link href="/seguranca" className="pill pill-d pill-sm">Como protegemos</Link>
          <a href="/login" className="pill pill-w pill-sm">Entrar</a>
        </div>
        <button className="ml-auto rounded p-1.5 text-[#ededed] md:hidden" onClick={() => setOpen(!open)} aria-label={open ? "Fechar menu" : "Abrir menu"} aria-expanded={open}>
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-[#1f1f1f] bg-black px-5 pb-6 pt-3 md:hidden">
          {NAV.map(([h, l]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="block border-b border-[#1a1a1a] py-3.5 text-[16px] text-[#ededed]">{l}</Link>)}
          <a href="/login" className="pill pill-w mt-5 w-full justify-center">Entrar no painel</a>
        </nav>
      )}
    </header>
  );
}

const COLS = [
  ["Painel", [["/produto#projetos", "Projetos e deploys"], ["/produto#dominios", "Domínios e aliases"], ["/produto#variaveis", "Variáveis"], ["/produto#times", "Times e logins"]]],
  ["Verificações", [["/produto#verificacoes", "Site fora do ar"], ["/produto#verificacoes", "Alias atrasado"], ["/produto#verificacoes", "Projeto sem Git"], ["/produto#verificacoes", "Variável faltando"]]],
  ["Segurança", [["/seguranca#leitura", "Só leitura"], ["/seguranca#valores", "Valores nunca lidos"], ["/seguranca#acesso", "Acesso ao painel"]]],
  ["Sobre", [["/changelog", "Mudanças"], ["/login", "Entrar"]]],
  ["Documentos", LEGAL_LINKS],
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-[#1a1a1a] bg-black">
      <div className="mx-auto max-w-[1200px] px-5 pb-10 pt-16 lg:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-5">
          {COLS.map(([t, links]) => (
            <div key={t}>
              <p className="text-[14px] font-medium text-[#ededed]">{t}</p>
              <ul className="mt-4 space-y-3 text-[14px] text-[#8f8f8f]">
                {links.map(([h, l]) => <li key={l}>{h === "/login" ? <a href={h} className="transition hover:text-[#ededed]">{l}</a> : <Link href={h} className="transition hover:text-[#ededed]">{l}</Link>}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-wrap items-end justify-between gap-6">
          <div>
            <ApiceSymbol className="size-6 text-[#ededed]" />
            <p className="mt-5 flex items-center gap-2 font-mono text-[12.5px] uppercase tracking-wide text-[#3291ff]"><span className="pulse-dot size-2 rounded-full bg-[#3291ff]" />leitura a cada 6 horas</p>
          </div>
          <p className="max-w-[520px] text-[12.5px] leading-5 text-[#6b6b6b]">
            Ápice é uma ferramenta independente de uso interno, sem cadastro aberto. Não é um produto da Vercel. Vercel é marca da Vercel Inc.
          </p>
        </div>
      </div>
    </footer>
  );
}
