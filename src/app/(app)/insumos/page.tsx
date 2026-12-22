import Link from "next/link";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatarBRL, paraNumero } from "@/lib/dominio";
import { contem, termoDe } from "@/lib/busca";
import { Alerta, Tabela, Titulo, Vazio } from "@/components/ui";
import { Busca } from "@/components/busca";
import { FormularioInsumo } from "./formulario";
import { alternarAtivoInsumo, registrarEntrada } from "./actions";

const ROTULO_TIPO: Record<string, string> = {
  FILME_DTF: "Filme DTF",
  PO_ADESIVO: "Po adesivo",
  PAPEL_SUBLIMATICO: "Papel sublimatico",
  TINTA: "Tinta",
  EMBALAGEM: "Embalagem",
  OUTRO: "Outro",
};

export default async function InsumosPage({
  searchParams,
}: PageProps<"/insumos">) {
  await exigirPapel("DONO", "ESTAMPADOR");

  const termo = termoDe((await searchParams).q);

  const insumos = await prisma.insumo.findMany({
    where: termo
      ? { OR: [{ nome: contem(termo) }, { fornecedor: contem(termo) }] }
      : {},
    orderBy: [{ ativo: "desc" }, { tipo: "asc" }, { nome: "asc" }],
  });

  const baixos = insumos.filter(
    (i) => i.ativo && paraNumero(i.saldo) <= paraNumero(i.saldoMinimo),
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Titulo descricao="Filme, papel, tinta e po. O consumo sai da área da estampa de cada pedido.">
        Insumos
      </Titulo>

      <FormularioInsumo />

      <Busca placeholder="Nome ou fornecedor" rotulo="Buscar insumo" />

      {baixos.length > 0 ? (
        <Alerta tom="aviso">Repor: {baixos.map((i) => i.nome).join(", ")}.</Alerta>
      ) : null}

      {insumos.length === 0 ? (
        <Vazio criatura="kraken">
          {termo
            ? `Nenhum insumo encontrado para "${termo}".`
            : "Nenhum insumo cadastrado. Use o botao acima para criar o primeiro."}
        </Vazio>
      ) : (
        <Tabela
          colunas={["Insumo", "Tipo", "Saldo", "Custo unit.", "Entrada", ""]}
        >
          {insumos.map((i) => {
            const saldo = paraNumero(i.saldo);
            const minimo = paraNumero(i.saldoMinimo);
            const baixo = saldo <= minimo;

            return (
              <tr
                key={i.id}
                className={`hover:bg-slate-50 ${i.ativo ? "" : "opacity-50"}`}
              >
                <td className="px-4 py-2 font-medium">
                  {i.nome}
                  {i.ativo ? null : (
                    <span className="block text-xs font-normal text-slate-500">
                      inativo
                    </span>
                  )}
                </td>
                <td className="px-4 py-2 text-slate-600">
                  {ROTULO_TIPO[i.tipo] ?? i.tipo}
                </td>
                <td className="px-4 py-2">
                  <span
                    className={`tabular-nums ${baixo && i.ativo ? "font-semibold text-amber-700" : ""}`}
                  >
                    {saldo.toLocaleString("pt-BR")} {i.unidade}
                  </span>
                  <span className="block text-[11px] text-slate-400">
                    min {minimo.toLocaleString("pt-BR")}
                  </span>
                </td>
                <td className="px-4 py-2 tabular-nums text-slate-600">
                  {formatarBRL(paraNumero(i.custoUnit))}
                </td>
                <td className="px-4 py-2">
                  <form action={registrarEntrada} className="flex gap-1.5">
                    <input type="hidden" name="insumoId" value={i.id} />
                    <input
                      name="quantidade"
                      type="number"
                      step="0.001"
                      min="0"
                      placeholder={i.unidade}
                      aria-label={`Entrada de ${i.nome}`}
                      className="w-24 rounded border border-slate-300 px-2 py-1 text-sm tabular-nums"
                    />
                    <button
                      type="submit"
                      className="rounded border border-slate-300 px-2 text-xs text-slate-600 hover:bg-slate-100"
                    >
                      somar
                    </button>
                  </form>
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/insumos/${i.id}`}
                      className="rounded px-2 py-1 text-xs text-marca-700 hover:bg-marca-50"
                    >
                      editar
                    </Link>
                    <form action={alternarAtivoInsumo}>
                      <input type="hidden" name="id" value={i.id} />
                      <button
                        type="submit"
                        className="rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                      >
                        {i.ativo ? "inativar" : "reativar"}
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            );
          })}
        </Tabela>
      )}
    </div>
  );
}
