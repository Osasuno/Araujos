import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paraNumero } from "@/lib/dominio";
import { Tabela, Titulo, Vazio } from "@/components/ui";
import { FormularioArte } from "./formulario";
import { mudarStatusArte } from "./actions";

const STATUS = [
  { valor: "RASCUNHO", rotulo: "Rascunho" },
  { valor: "ENVIADA_CLIENTE", rotulo: "Enviada ao cliente" },
  { valor: "APROVADA", rotulo: "Aprovada" },
  { valor: "REPROVADA", rotulo: "Reprovada" },
  { valor: "ARQUIVADA", rotulo: "Arquivada" },
];

const TOM_STATUS: Record<string, string> = {
  RASCUNHO: "bg-slate-100 text-slate-600",
  ENVIADA_CLIENTE: "bg-amber-50 text-amber-700",
  APROVADA: "bg-emerald-50 text-emerald-700",
  REPROVADA: "bg-red-50 text-red-700",
  ARQUIVADA: "bg-slate-100 text-slate-400",
};

export default async function ArtesPage() {
  await exigirPapel("DONO", "MARKETING", "ESTAMPADOR");

  const [artes, clientes] = await Promise.all([
    prisma.arte.findMany({
      where: { status: { not: "ARQUIVADA" } },
      orderBy: { criadoEm: "desc" },
      take: 100,
      select: {
        id: true,
        nome: true,
        status: true,
        arquivoNome: true,
        larguraCm: true,
        alturaCm: true,
        tecnicasCompativeis: true,
        cliente: { select: { nome: true } },
      },
    }),
    prisma.cliente.findMany({
      where: { ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Titulo descricao="So arte APROVADA pode entrar em producao. O pedido fica travado em 'Aguardando arte' ate aprovar.">
        Artes
      </Titulo>

      <FormularioArte clientes={clientes} />

      {artes.length === 0 ? (
        <Vazio>Nenhuma arte enviada ainda.</Vazio>
      ) : (
        <Tabela
          colunas={["Arte", "Cliente", "Medida", "Tecnicas", "Status"]}
        >
          {artes.map((a) => (
            <tr key={a.id} className="hover:bg-slate-50">
              <td className="px-4 py-2 font-medium">
                {a.nome}
                <span className="block truncate text-xs font-normal text-slate-500">
                  {a.arquivoNome}
                </span>
              </td>
              <td className="px-4 py-2 text-slate-600">
                {a.cliente?.nome ?? "Catalogo"}
              </td>
              <td className="px-4 py-2 tabular-nums text-slate-600">
                {paraNumero(a.larguraCm).toFixed(1)} x{" "}
                {paraNumero(a.alturaCm).toFixed(1)} cm
              </td>
              <td className="px-4 py-2 text-xs text-slate-600">
                {a.tecnicasCompativeis
                  .map((t) => (t === "DTF" ? "DTF" : "Subl."))
                  .join(", ")}
              </td>
              <td className="px-4 py-2">
                <form action={mudarStatusArte} className="flex items-center gap-1.5">
                  <input type="hidden" name="id" value={a.id} />
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${TOM_STATUS[a.status]}`}
                  >
                    {STATUS.find((s) => s.valor === a.status)?.rotulo}
                  </span>
                  <select
                    name="status"
                    defaultValue={a.status}
                    aria-label={`Status da arte ${a.nome}`}
                    className="rounded border border-slate-300 px-1.5 py-1 text-xs"
                  >
                    {STATUS.map((s) => (
                      <option key={s.valor} value={s.valor}>
                        {s.rotulo}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
                  >
                    ok
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </Tabela>
      )}
    </div>
  );
}
