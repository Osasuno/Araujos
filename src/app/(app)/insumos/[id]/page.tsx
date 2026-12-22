import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatarBRL, paraNumero } from "@/lib/dominio";
import { Painel, Tabela, Titulo } from "@/components/ui";
import { FormularioInsumo } from "../formulario";

const ROTULO_MOVIMENTO: Record<string, string> = {
  ENTRADA: "Entrada",
  SAIDA: "Saida",
  AJUSTE: "Ajuste",
  PERDA: "Perda",
};

export default async function EditarInsumoPage({
  params,
}: PageProps<"/insumos/[id]">) {
  await exigirPapel("DONO", "ESTAMPADOR");
  const { id } = await params;

  const insumo = await prisma.insumo.findUnique({
    where: { id },
    include: {
      movimentos: {
        orderBy: { criadoEm: "desc" },
        take: 20,
        select: {
          id: true,
          tipo: true,
          quantidade: true,
          custoTotal: true,
          criadoEm: true,
          observacoes: true,
          criadoPor: { select: { nome: true } },
        },
      },
    },
  });

  if (!insumo) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link href="/insumos" className="text-sm text-marca-700 hover:underline">
          ← Insumos
        </Link>
      </div>

      <Titulo descricao={`Saldo ${paraNumero(insumo.saldo).toLocaleString("pt-BR")} ${insumo.unidade}`}>
        {insumo.nome}
      </Titulo>

      <FormularioInsumo
        aberto
        insumo={{
          id: insumo.id,
          nome: insumo.nome,
          tipo: insumo.tipo,
          unidade: insumo.unidade,
          custoUnit: paraNumero(insumo.custoUnit),
          saldo: paraNumero(insumo.saldo),
          saldoMinimo: paraNumero(insumo.saldoMinimo),
          fornecedor: insumo.fornecedor,
        }}
      />

      <Painel titulo="Últimos movimentos">
        {insumo.movimentos.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhum movimento ainda. As entradas de compra aparecem aqui.
          </p>
        ) : (
          <Tabela colunas={["Data", "Tipo", "Qtd", "Valor", "Quem"]}>
            {insumo.movimentos.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-2 text-slate-600">
                  {m.criadoEm.toLocaleDateString("pt-BR")}
                </td>
                <td className="px-4 py-2">
                  {ROTULO_MOVIMENTO[m.tipo] ?? m.tipo}
                  {m.observacoes ? (
                    <span className="block text-[11px] text-slate-400">
                      {m.observacoes}
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-2 tabular-nums">
                  {paraNumero(m.quantidade).toLocaleString("pt-BR")}{" "}
                  {insumo.unidade}
                </td>
                <td className="px-4 py-2 tabular-nums text-slate-600">
                  {formatarBRL(paraNumero(m.custoTotal))}
                </td>
                <td className="px-4 py-2 text-slate-600">
                  {m.criadoPor?.nome ?? "--"}
                </td>
              </tr>
            ))}
          </Tabela>
        )}
      </Painel>
    </div>
  );
}
