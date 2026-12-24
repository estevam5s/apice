import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Card } from "@/components/painel/ui";
import { ProjectForm } from "@/components/painel/project-form";

export const metadata: Metadata = { title: "Novo projeto" };

export default function Novo() {
  return (
    <>
      <div className="mb-3 text-[13px] text-muted"><Link href="/painel/projetos" className="hover:text-ink">Projetos</Link> / Novo</div>
      <PageHeader title="Novo projeto" desc="Cadastre a pasta do HD e o site. A ligação com a Vercel é feita na tela do projeto da Vercel." />
      <Card><ProjectForm /></Card>
    </>
  );
}
