import type { Metadata } from "next";
import { PageHeader, Card } from "@/components/painel/ui";
import { CopyBlock } from "@/components/painel/client";

export const metadata: Metadata = { title: "Ler pelo Mac" };

const STEPS = `cd /Volumes/Sistemas/Document-macos/sistemas/ferramentas/apice
vercel login                      # entre no login da Vercel que quer ler
node scripts/mac/capturar.mjs > /tmp/vc.json
ssh -i ~/.ssh/nexodesk-vps root@77.216.203.35 \\
  'docker exec -i apice node scripts/importar.mjs /dev/stdin' < /tmp/vc.json
rm /tmp/vc.json`;

export default function Importar() {
  return (
    <>
      <PageHeader title="Ler pelo Mac" desc="Para times sem token: o Mac usa o login do Vercel CLI, monta o inventário e envia para o Ápice." />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px] [&>*]:min-w-0">
        <Card title="Passo a passo"><CopyBlock value={STEPS} label="Copiar comandos" /></Card>
        <Card title="O que é lido">
          <ul className="list-disc space-y-1.5 pl-5 text-[13.5px] text-slate">
            <li>Todos os times do login: projetos, framework, Git ligado e ramo de produção.</li>
            <li>O último deploy de produção e os deploys que a Vercel ainda guarda.</li>
            <li>Domínios dos projetos e dos times, aliases e configuração de DNS.</li>
            <li>Os <b>nomes</b> das variáveis e os ambientes. O valor nunca é pedido à Vercel.</li>
          </ul>
          <p className="mt-4 text-[13.5px] text-slate">Só consultas (GET). O token do CLI não sai do Mac e não é guardado no Ápice.</p>
        </Card>
      </div>
    </>
  );
}
