import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatarBRL, paraNumero } from "@/lib/dominio";
import { Alerta, Tabela, Titulo, Vazio } from "@/components/ui";

const ROTULO_TIPO: Record<string, string> = {
  FILME_DTF: "Filme DTF",
  PO_ADESIVO: "Po adesivo",
  PAPEL_SUBLIMATICO: "Papel sublimatico",
  TINTA: "Tinta",
  EMBALAGEM: "Embalagem",
  OUTRO: "Outro",
};

const EsquemaEntrada = z.object({
  insumoId: z.uuid(),
  quantidade: z.coerce.number().positive("Quantidade deve ser maior que zero."),
});

/** Entrada de compra: soma no saldo e registra o movimento para auditoria. */
async function registrarEntrada(formData: FormData) {
  "use server";
  const usuario = await exigirPapel("DONO", "ESTAMPADOR");

  const { insumoId, quantidade } = EsquemaEntrada.parse(
    Object.fromEntries(formData),
  );

  const insumo = await prisma.insumo.findUniqueOrThrow({
    where: { id: insumoId },
    select: { custoUnit: true },
  });

  const custoTotal = paraNumero(insumo.custoUnit) * quantidade;

  await prisma.$transaction([
    prisma.insumo.update({
      where: { id: insumoId },
      data: { saldo: { increment: quantidade } },
    }),
    prisma.movimentoInsumo.create({
      data: {
        insumoId,
        tipo: "ENTRADA",
        quantidade: String(quantidade),
        custoTotal: custoTotal.toFixed(2),
        criadoPorId: usuario.id,
        observacoes: "Entrada manual",
      },
    }),
  ]);

  revalidatePath("/insumos");
  revalidatePath("/");
}

export default async function InsumosPage() {
  await exigirPapel("DONO", "ESTAMPADOR");

  const insumos = await prisma.insumo.findMany({
    where: { ativo: true },
    orderBy: [{ tipo: "asc" }, { nome: "asc" }],
  });

  const baixos = insumos.filter(
    (i) => paraNumero(i.saldo) <= paraNumero(i.saldoMinimo),
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Titulo descricao="Filme, papel, tinta e po. O consumo sai da area da estampa de cada pedido.">
        Insumos
      </Titulo>

      {baixos.length > 0 ? (
        <Alerta tom="aviso">
          Repor: {baixos.map((i) => i.nome).join(", ")}.
        </Alerta>
      ) : null}

      {insumos.length === 0 ? (
        <Vazio>Nenhum insumo cadastrado. Rode `npm run db:seed`.</Vazio>
      ) : (
        <Tabela colunas={["Insumo", "Tipo", "Saldo", "Custo unit.", "Entrada"]}>
          {insumos.map((i) => {
            const saldo = paraNumero(i.saldo);
            const minimo = paraNumero(i.saldoMinimo);
            const baixo = saldo <= minimo;

            return (
              <tr key={i.id} className="hover:bg-slate-50">
                <td className="px-4 py-2 font-medium">{i.nome}</td>
                <td className="px-4 py-2 text-slate-600">
                  {ROTULO_TIPO[i.tipo] ?? i.tipo}
                </td>
                <td className="px-4 py-2">
                  <span
                    className={`tabular-nums ${baixo ? "font-semibold text-amber-700" : ""}`}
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
              </tr>
            );
          })}
        </Tabela>
      )}
    </div>
  );
}
