import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paraNumero } from "@/lib/dominio";
import { Alerta, Titulo } from "@/components/ui";
import { FormularioBlank } from "../formulario";

export default async function EditarBlankPage({
  params,
}: PageProps<"/blanks/[id]">) {
  await exigirPapel("DONO", "ESTAMPADOR");
  const { id } = await params;

  const blank = await prisma.blank.findUnique({
    where: { id },
    include: { _count: { select: { itens: true } } },
  });

  if (!blank) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link
          href="/blanks"
          className="text-sm text-marca-700 hover:underline"
        >
          ← Pecas
        </Link>
      </div>

      <Titulo descricao={`${blank.modelo} · ${blank.cor} · ${blank.tamanho}`}>
        Editar peca
      </Titulo>

      {blank._count.itens > 0 ? (
        <Alerta tom="aviso">
          Esta peca aparece em {blank._count.itens} item(ns) de pedido. Mudar
          nome, cor ou custo nao altera pedido antigo: cada item guarda o custo
          praticado no fechamento, entao margem e historico continuam corretos.
        </Alerta>
      ) : null}

      <FormularioBlank
        aberto
        blank={{
          id: blank.id,
          modelo: blank.modelo,
          composicao: blank.composicao,
          percentualPoliester: blank.percentualPoliester,
          cor: blank.cor,
          corClara: blank.corClara,
          tamanho: blank.tamanho,
          custoUnit: paraNumero(blank.custoUnit),
          fornecedor: blank.fornecedor,
          qtdEstoque: blank.qtdEstoque,
          estoqueMinimo: blank.estoqueMinimo,
        }}
      />
    </div>
  );
}
