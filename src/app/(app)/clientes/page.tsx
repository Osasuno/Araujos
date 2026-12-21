import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Tabela, Titulo, Vazio } from "@/components/ui";
import { FormularioCliente } from "./formulario";

const ROTULO_CANAL: Record<string, string> = {
  WHATSAPP: "WhatsApp",
  INSTAGRAM: "Instagram",
  LOJA_VIRTUAL: "Loja virtual",
  MARKETPLACE: "Marketplace",
  ATACADO: "Atacado",
  PRESENCIAL: "Presencial",
  INDICACAO: "Indicacao",
};

export default async function ClientesPage() {
  await exigirPapel("DONO", "MARKETING");

  const clientes = await prisma.cliente.findMany({
    where: { ativo: true },
    orderBy: { nome: "asc" },
    select: {
      id: true,
      nome: true,
      telefone: true,
      cidade: true,
      uf: true,
      canalOrigem: true,
      _count: { select: { pedidos: true } },
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Titulo descricao="Quem compra, por qual canal chegou e quanto ja pediu.">
        Clientes
      </Titulo>

      <FormularioCliente />

      {clientes.length === 0 ? (
        <Vazio>Nenhum cliente cadastrado ainda.</Vazio>
      ) : (
        <Tabela colunas={["Nome", "Contato", "Cidade", "Canal", "Pedidos"]}>
          {clientes.map((c) => (
            <tr key={c.id} className="hover:bg-slate-50">
              <td className="px-4 py-2.5 font-medium">{c.nome}</td>
              <td className="px-4 py-2.5 text-slate-600">{c.telefone ?? "--"}</td>
              <td className="px-4 py-2.5 text-slate-600">
                {c.cidade ? `${c.cidade}${c.uf ? `/${c.uf}` : ""}` : "--"}
              </td>
              <td className="px-4 py-2.5 text-slate-600">
                {ROTULO_CANAL[c.canalOrigem] ?? c.canalOrigem}
              </td>
              <td className="px-4 py-2.5 tabular-nums">{c._count.pedidos}</td>
            </tr>
          ))}
        </Tabela>
      )}
    </div>
  );
}
