import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatarBRL, paraNumero, MIN_POLIESTER_SUBLIMACAO } from "@/lib/dominio";
import { Alerta, Tabela, Titulo, Vazio } from "@/components/ui";

const EsquemaEstoque = z.object({
  id: z.uuid(),
  qtdEstoque: z.coerce.number().int().min(0),
});

async function ajustarEstoque(formData: FormData) {
  "use server";
  await exigirPapel("DONO", "ESTAMPADOR");

  const { id, qtdEstoque } = EsquemaEstoque.parse(
    Object.fromEntries(formData),
  );

  await prisma.blank.update({ where: { id }, data: { qtdEstoque } });
  revalidatePath("/blanks");
  revalidatePath("/");
}

export default async function BlanksPage() {
  await exigirPapel("DONO", "ESTAMPADOR");

  const blanks = await prisma.blank.findMany({
    where: { ativo: true },
    orderBy: [{ modelo: "asc" }, { cor: "asc" }, { custoUnit: "asc" }],
  });

  const abaixoMinimo = blanks.filter((b) => b.qtdEstoque <= b.estoqueMinimo);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Titulo descricao="Pecas cruas. A composicao e a cor definem se a peca aceita sublimacao.">
        Pecas em branco
      </Titulo>

      {abaixoMinimo.length > 0 ? (
        <Alerta tom="aviso">
          {abaixoMinimo.length} item(ns) no estoque minimo ou abaixo. Repor antes
          de aceitar encomenda.
        </Alerta>
      ) : null}

      {blanks.length === 0 ? (
        <Vazio>Nenhuma peca cadastrada. Rode `npm run db:seed`.</Vazio>
      ) : (
        <Tabela
          colunas={["Modelo", "Cor", "Tam.", "Custo", "Sublima?", "Estoque"]}
        >
          {blanks.map((b) => {
            const sublima =
              b.percentualPoliester >= MIN_POLIESTER_SUBLIMACAO && b.corClara;
            const baixo = b.qtdEstoque <= b.estoqueMinimo;

            return (
              <tr key={b.id} className="hover:bg-slate-50">
                <td className="px-4 py-2 font-medium">
                  {b.modelo}
                  <span className="block text-xs font-normal text-slate-500">
                    {b.composicao}
                  </span>
                </td>
                <td className="px-4 py-2 text-slate-600">{b.cor}</td>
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
                  <form action={ajustarEstoque} className="flex gap-1.5">
                    <input type="hidden" name="id" value={b.id} />
                    <input
                      name="qtdEstoque"
                      type="number"
                      min="0"
                      defaultValue={b.qtdEstoque}
                      aria-label={`Estoque de ${b.modelo} ${b.cor} ${b.tamanho}`}
                      className={`w-16 rounded border px-2 py-1 text-sm tabular-nums ${
                        baixo ? "border-amber-400 bg-amber-50" : "border-slate-300"
                      }`}
                    />
                    <button
                      type="submit"
                      className="rounded border border-slate-300 px-2 text-xs text-slate-600 hover:bg-slate-100"
                    >
                      ok
                    </button>
                  </form>
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    min {b.estoqueMinimo}
                  </span>
                </td>
              </tr>
            );
          })}
        </Tabela>
      )}
    </div>
  );
}
