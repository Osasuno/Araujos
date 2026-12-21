import Link from "next/link";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { contem, termoDe } from "@/lib/busca";
import { Tabela, Titulo, Vazio } from "@/components/ui";
import { Busca } from "@/components/busca";
import { FormularioCliente } from "./formulario";
import { alternarAtivoCliente } from "./actions";

const ROTULO_CANAL: Record<string, string> = {
  WHATSAPP: "WhatsApp",
  INSTAGRAM: "Instagram",
  LOJA_VIRTUAL: "Loja virtual",
  MARKETPLACE: "Marketplace",
  ATACADO: "Atacado",
  PRESENCIAL: "Presencial",
  INDICACAO: "Indicacao",
};

export default async function ClientesPage({
  searchParams,
}: PageProps<"/clientes">) {
  await exigirPapel("DONO", "MARKETING");

  const termo = termoDe((await searchParams).q);

  const clientes = await prisma.cliente.findMany({
    where: termo
      ? {
          OR: [
            { nome: contem(termo) },
            { telefone: contem(termo) },
            { documento: contem(termo.replace(/\D/g, "")) },
            { cidade: contem(termo) },
            { email: contem(termo) },
          ],
        }
      : {},
    orderBy: [{ ativo: "desc" }, { nome: "asc" }],
    select: {
      id: true,
      nome: true,
      telefone: true,
      cidade: true,
      uf: true,
      canalOrigem: true,
      ativo: true,
      _count: { select: { pedidos: true } },
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Titulo descricao="Quem compra, por qual canal chegou e quanto ja pediu.">
        Clientes
      </Titulo>

      <FormularioCliente />

      <Busca
        placeholder="Nome, telefone, documento ou cidade"
        rotulo="Buscar cliente"
      />

      {clientes.length === 0 ? (
        <Vazio criatura="fenix">
          {termo
            ? `Nenhum cliente encontrado para "${termo}".`
            : "Nenhum cliente cadastrado. Use o botao acima para criar o primeiro."}
        </Vazio>
      ) : (
        <Tabela
          colunas={["Nome", "Contato", "Cidade", "Canal", "Pedidos", ""]}
        >
          {clientes.map((c) => (
            <tr
              key={c.id}
              className={`hover:bg-slate-50 ${c.ativo ? "" : "opacity-50"}`}
            >
              <td className="px-4 py-2.5 font-medium">
                {c.nome}
                {c.ativo ? null : (
                  <span className="block text-xs font-normal text-slate-500">
                    inativo
                  </span>
                )}
              </td>
              <td className="px-4 py-2.5 text-slate-600">
                {c.telefone ?? "--"}
              </td>
              <td className="px-4 py-2.5 text-slate-600">
                {c.cidade ? `${c.cidade}${c.uf ? `/${c.uf}` : ""}` : "--"}
              </td>
              <td className="px-4 py-2.5 text-slate-600">
                {ROTULO_CANAL[c.canalOrigem] ?? c.canalOrigem}
              </td>
              <td className="px-4 py-2.5 tabular-nums">{c._count.pedidos}</td>
              <td className="px-4 py-2.5">
                <div className="flex items-center gap-1">
                  <Link
                    href={`/clientes/${c.id}`}
                    className="rounded px-2 py-1 text-xs text-marca-700 hover:bg-marca-50"
                  >
                    editar
                  </Link>
                  <form action={alternarAtivoCliente}>
                    <input type="hidden" name="id" value={c.id} />
                    <button
                      type="submit"
                      className="rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                    >
                      {c.ativo ? "inativar" : "reativar"}
                    </button>
                  </form>
                </div>
              </td>
            </tr>
          ))}
        </Tabela>
      )}
    </div>
  );
}
