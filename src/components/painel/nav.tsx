import { LayoutDashboard, Users, Boxes, Rocket, Globe, FolderGit2, KeyRound, RefreshCw, ShieldCheck, Terminal, TriangleAlert, Timer, GitCompareArrows, History, FileDown, Activity, CalendarDays, Megaphone, Layers } from "lucide-react";
export { ApiceSymbol as Simbolo } from "@/components/brand";

export const NAV = [
  { href: "/painel", label: "Visão geral", icon: LayoutDashboard },
  { href: "/painel/pendencias", label: "Pendências", icon: TriangleAlert },
  { href: "/painel/no-ar", label: "Sites no ar", icon: Activity },
  { section: "Vercel" },
  { href: "/painel/times", label: "Times e logins", icon: Users },
  { href: "/painel/projetos-vercel", label: "Projetos na Vercel", icon: Boxes },
  { href: "/painel/deploys", label: "Deploys", icon: Rocket },
  { href: "/painel/novidades", label: "O que foi ao ar", icon: Megaphone },
  { href: "/painel/calendario", label: "Calendário", icon: CalendarDays },
  { href: "/painel/desempenho", label: "Desempenho", icon: Timer },
  { href: "/painel/comparar", label: "Comparar", icon: GitCompareArrows },
  { href: "/painel/versoes", label: "Versões e idade", icon: Layers },
  { href: "/painel/dominios", label: "Domínios", icon: Globe },
  { href: "/painel/variaveis", label: "Variáveis", icon: KeyRound },
  { section: "HD" },
  { href: "/painel/projetos", label: "Projetos do HD", icon: FolderGit2 },
  { section: "Operação" },
  { href: "/painel/sincronizacao", label: "Leituras", icon: RefreshCw },
  { href: "/painel/importar", label: "Ler pelo Mac", icon: Terminal },
  { href: "/painel/atividade", label: "Atividade", icon: History },
  { href: "/painel/relatorios", label: "Relatórios", icon: FileDown },
  { href: "/painel/seguranca", label: "Segurança", icon: ShieldCheck },
] as const;

export const NAVEGACAO = {
  marca: "apice", nome: "Ápice", param: "time", todos: "Todos os times", um: "time da Vercel", varios: "times da Vercel",
  busca: "Buscar projetos, deploys, domínios",
  detalhe: ["/painel/times/", "/painel/projetos-vercel/"],
  levaConta: (h: string) => ["/painel", "/painel/pendencias", "/painel/projetos-vercel", "/painel/deploys", "/painel/desempenho", "/painel/dominios", "/painel/no-ar", "/painel/novidades", "/painel/calendario", "/painel/versoes"].includes(h),
};
