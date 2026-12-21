import Link from "next/link";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatarBRL, paraNumero, MIN_POLIESTER_SUBLIMACAO } from "@/lib/dominio";
import { contem, termoDe } from "@/lib/busca";
import { Alerta, Tabela, Titulo, Vazio } from "@/components/ui";
import { Busca } from "@/components/busca";
import { FormularioBlank } from "./formulario";
import { alternarAtivoBlank } from "./actions";

export default async function BlanksPage({
  searchParams,
}: PageProps<"/blanks">) {
  await exigirPapel("DONO", "ESTAMPADOR");

  const termo = termoDe((await searchParams).q);

  const blanks = await prisma.blank.findMany({
    where: termo
      ? {
          OR: [
            { modelo: contem(termo) },
            { cor: contem(termo) },
            { tamanho: contem(termo) },
            { composicao: contem(termo) },
            { fornecedor: contem(termo) },
          ],
        }
      : {},
    orderBy: [{ ativo: "desc" }, { modelo: "asc" }, { cor: "asc" }, { tamanho: "asc" }],
  });

  const abaixoMinimo = blanks.filter(
    (b) => b.ativo && b.qtdEstoque <= b.estoqueMinimo,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Titulo descricao="Pecas cruas: camiseta, caneca, almofada, o que for. A composicao e o tom da cor definem se aceita sublimacao.">
        Pecas em branco
      </Titulo>

      <FormularioBlank />

      <Busca
        placeholder="Modelo, cor, tamanho ou composicao"
        rotulo="Buscar peca"
      />

      {abaixoMinimo.length > 0 ? (
        <Alerta tom="aviso">
          {abaixoMinimo.length} item(ns) no estoque minimo ou abaixo. Repor antes
          de aceitar encomenda.
        </Alerta>
      ) : null}

      {blanks.length === 0 ? (
        <Vazio criatura="minotauro">
          {termo
            ? `Nenhuma peca encontrada para "${termo}".`
            : "Nenhuma peca cadastrada. Use o botao acima para criar a primeira."}
        </Vazio>
      ) : (
        <Tabela
          colunas={["Modelo", "Cor", "Tam.", "Custo", "Sublima?", "Estoque", ""]}
        >
          {blanks.map((b) => {
            const sublima =
              b.percentualPoliester >= MIN_POLIESTER_SUBLIMACAO && b.corClara;
            const baixo = b.qtdEstoque <= b.estoqueMinimo;

            return (
              <tr
                key={b.id}
                className={`hover:bg-slate-50 ${b.ativo ? "" : "opacity-50"}`}
              >
                <td className="px-4 py-2 font-medium">
                  {b.modelo}
                  <span className="block text-xs font-normal text-slate-500">
                    {b.composicao}
                    {b.ativo ? "" : " · inativa"}
                  </span>
                </td>
                <td className="px-4 py-2 text-slate-600">
                  {b.cor}
                  <span className="block text-[11px] text-slate-400">
                    {b.corClara ? "clara" : "escura"}
                  </span>
                </td>
                <td className="px-4 py-2 text-slate-600">{b.tamanho}</td>
                <td className="px-4 py-2 tabular-nums">
                  {formatarBRL(paraNumero(b.custoUnit))}
                </td>
                <td className="px-4 py-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                      sublima
                        ? "bg-teal-50 text-teal-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {sublima ? "sim" : "so DTF"}
                  </span>
                </td>
                <td className="px-4 py-2">
                  <span
                    className={`tabular-nums ${baixo && b.ativo ? "font-semibold text-amber-700" : ""}`}
                  >
                    {b.qtdEstoque}
                  </span>
                  <span className="block text-[11px] text-slate-400">
                    min {b.estoqueMinimo}
                  </span>
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/blanks/${b.id}`}
                      className="rounded px-2 py-1 text-xs text-marca-700 hover:bg-marca-50"
                    >
                      editar
                    </Link>
                    <form action={alternarAtivoBlank}>
                      <input type="hidden" name="id" value={b.id} />
                      <button
                        type="submit"
                        className="rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                      >
                        {b.ativo ? "inativar" : "reativar"}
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
