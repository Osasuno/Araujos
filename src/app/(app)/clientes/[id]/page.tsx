import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatarBRL, paraNumero } from "@/lib/dominio";
import { Painel, Tabela, Titulo } from "@/components/ui";
import { FormularioCliente } from "../formulario";

export default async function EditarClientePage({
  params,
}: PageProps<"/clientes/[id]">) {
  await exigirPapel("DONO", "MARKETING");
  const { id } = await params;

  const cliente = await prisma.cliente.findUnique({
    where: { id },
    include: {
      pedidos: {
        orderBy: { numero: "desc" },
        take: 10,
        select: {
          id: true,
          numero: true,
          status: true,
          dataPedido: true,
          valorTotal: true,
        },
      },
    },
  });

  if (!cliente) notFound();

  const total = cliente.pedidos.reduce(
    (s, p) => s + paraNumero(p.valorTotal),
    0,
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link href="/clientes" className="text-sm text-marca-700 hover:underline">
          ← Clientes
        </Link>
      </div>

      <Titulo
        descricao={
          cliente.pedidos.length > 0
            ? `${cliente.pedidos.length} pedido(s) recentes, ${formatarBRL(total)}`
            : "Ainda sem pedidos"
        }
      >
        {cliente.nome}
      </Titulo>

      <FormularioCliente
        aberto
        cliente={{
          id: cliente.id,
          nome: cliente.nome,
          tipo: cliente.tipo,
          documento: cliente.documento,
          telefone: cliente.telefone,
          email: cliente.email,
          canalOrigem: cliente.canalOrigem,
          cep: cliente.cep,
          logradouro: cliente.logradouro,
          numero: cliente.numero,
          complemento: cliente.complemento,
          bairro: cliente.bairro,
          cidade: cliente.cidade,
          uf: cliente.uf,
          observacoes: cliente.observacoes,
        }}
      />

      {cliente.pedidos.length > 0 ? (
        <Painel titulo="Últimos pedidos">
          <Tabela colunas={["#", "Data", "Status", "Valor"]}>
            {cliente.pedidos.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-2 font-semibold tabular-nums">
                  <Link href={`/pedidos/${p.id}`} className="hover:underline">
                    {p.numero}
                  </Link>
                </td>
                <td className="px-4 py-2 text-slate-600">
                  {p.dataPedido.toLocaleDateString("pt-BR")}
                </td>
                <td className="px-4 py-2 text-slate-600">{p.status}</td>
                <td className="px-4 py-2 tabular-nums">
                  {formatarBRL(paraNumero(p.valorTotal))}
                </td>
              </tr>
            ))}
          </Tabela>
        </Painel>
      ) : null}
    </div>
  );
}
