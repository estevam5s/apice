"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { ApiceSymbol } from "@/components/brand";
import { LEGAL_LINKS } from "@/lib/legal-links";

const NAV = [["/produto", "Produto"], ["/recursos", "Recursos"], ["/verificacoes", "Verificações"], ["/comandos", "Comandos"], ["/seguranca", "Segurança"], ["/perguntas", "Perguntas"]] as const;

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
        <nav className="hidden items-center gap-6 text-[14.5px] text-[#a1a1a1] lg:flex">
          {NAV.map(([h, l]) => <Link key={h} href={h} className="transition hover:text-[#ededed]">{l}</Link>)}
        </nav>
        <div className="ml-auto hidden items-center gap-2.5 lg:flex">
          <Link href="/seguranca" className="pill pill-d pill-sm">Como protegemos</Link>
          <a href="/login" className="pill pill-w pill-sm">Entrar</a>
        </div>
        <button className="ml-auto rounded p-1.5 text-[#ededed] lg:hidden" onClick={() => setOpen(!open)} aria-label={open ? "Fechar menu" : "Abrir menu"} aria-expanded={open}>
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-[#1f1f1f] bg-black px-5 pb-6 pt-3 lg:hidden">
          {NAV.map(([h, l]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="block border-b border-[#1a1a1a] py-3.5 text-[16px] text-[#ededed]">{l}</Link>)}
          <a href="/login" className="pill pill-w mt-5 w-full justify-center">Entrar no painel</a>
        </nav>
      )}
    </header>
  );
}

const COLS: [string, readonly (readonly [string, string])[]][] = [
  ["Produto", [["/produto", "Visão geral"], ["/recursos", "Todas as telas"], ["/produto#projetos", "Projetos e deploys"], ["/produto#dominios", "Domínios e aliases"], ["/produto#variaveis", "Variáveis"], ["/produto#times", "Times e logins"]]],
  ["Verificações", [["/verificacoes#site-fora", "Site fora do ar"], ["/verificacoes#producao-erro", "Produção com erro"], ["/verificacoes#alias-atrasado", "Alias atrasado"], ["/verificacoes#variavel", "Variável faltando"], ["/verificacoes#dominio-vence", "Domínio perto de vencer"], ["/verificacoes", "Ver as doze"]]],
  ["Ajuda", [["/comandos", "Comandos da Vercel"], ["/perguntas", "Perguntas"], ["/changelog", "Mudanças"], ["https://sistemas.estevamsouza.com.br/sla", "Situação dos sistemas"], ["/login", "Entrar"]]],
  ["Segurança", [["/seguranca#leitura", "Só leitura"], ["/seguranca#valores", "Valores nunca lidos"], ["/seguranca#mac", "Leitura no Mac"], ["/seguranca#acesso", "Acesso ao painel"]]],
  ["Documentos", LEGAL_LINKS],
];

function Elo({ h, children }: { h: string; children: React.ReactNode }) {
  const c = "inline-block py-[5px] leading-5 transition-colors hover:text-[#ededed]";
  return h.startsWith("/") && h !== "/login" ? <Link href={h} className={c}>{children}</Link> : <a href={h} className={c} {...(h.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}>{children}</a>;
}

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-[#1a1a1a] bg-black">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-6">
        <div className="flex flex-col gap-8 py-16 md:flex-row md:items-end md:justify-between">
          <p className="max-w-[560px] text-[30px] font-medium leading-[1.12] tracking-[-0.035em] text-[#ededed] sm:text-[38px]">O deploy terminou. <span className="text-[#8f8f8f]">O endereço certo já abre a versão nova?</span></p>
          <div className="flex shrink-0 flex-wrap gap-3"><a href="/login" className="pill pill-w">Entrar no painel</a><Link href="/comandos" className="pill pill-d">Montar um comando</Link></div>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-11 border-t border-[#1a1a1a] py-14 md:grid-cols-3 lg:grid-cols-[1fr_1.15fr_1fr_1fr_1.5fr]">
          {COLS.map(([t, links]) => (
            <nav key={t} aria-label={t} className="min-w-0">
              <h2 className="text-[14px] font-medium text-[#ededed]">{t}</h2>
              <ul className="mt-3 text-[14px] text-[#8f8f8f]">{links.map(([h, l]) => <li key={l}><Elo h={h}>{l}</Elo></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
      {/* a montanha da marca, cortada pela borda, com a luz subindo por trás */}
      <div className="rodape-cume" aria-hidden><span className="rodape-luz" /><ApiceSymbol className="relative mb-[-6px] h-[82%] w-auto" /></div>
      <div className="relative border-t border-[#1a1a1a] bg-black">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-10 gap-y-3 px-5 py-6 text-[13px] leading-5 text-[#8f8f8f] lg:px-6">
          <p className="max-w-[640px]">Ápice é uma ferramenta independente de uso interno, sem cadastro aberto. Não é um produto da Vercel. Vercel é marca da Vercel Inc.</p>
          <p className="flex items-center gap-2 text-[#3291ff]"><span className="pulse-dot size-2 rounded-full bg-[#3291ff]" />Leitura a cada 6 horas</p>
        </div>
      </div>
    </footer>
  );
}
