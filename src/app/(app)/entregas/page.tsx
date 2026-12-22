import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirLogin, exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { linkMapa, linkWhatsApp } from "@/lib/kanban";
import { Alerta, Botao, Painel, Titulo, Vazio } from "@/components/ui";

const ROTULO_TIPO: Record<string, string> = {
  RETIRADA: "Retirada na loja",
  MOTOBOY: "Motoboy",
  CORREIOS: "Correios",
  TRANSPORTADORA: "Transportadora",
};

const EsquemaAgendar = z.object({
  pedidoId: z.uuid(),
  tipo: z.enum(["RETIRADA", "MOTOBOY", "CORREIOS", "TRANSPORTADORA"]),
  entregadorId: z.string(),
  endereco: z.string().trim().max(200),
});

async function agendarEntrega(formData: FormData) {
  "use server";
  await exigirPapel("DONO", "MARKETING");

  const d = EsquemaAgendar.parse(Object.fromEntries(formData));

  await prisma.entrega.upsert({
    where: { pedidoId: d.pedidoId },
    update: {
      tipo: d.tipo,
      entregadorId: d.entregadorId || null,
      logradouro: d.endereco || null,
    },
    create: {
      pedidoId: d.pedidoId,
      tipo: d.tipo,
      entregadorId: d.entregadorId || null,
      logradouro: d.endereco || null,
    },
  });

  revalidatePath("/entregas");
}

async function concluirEntrega(formData: FormData) {
  "use server";
  const usuario = await exigirPapel("DONO", "ENTREGADOR", "MARKETING");
  const id = z.uuid().parse(formData.get("id"));

  const entrega = await prisma.entrega.findUniqueOrThrow({
    where: { id },
    select: { pedidoId: true, entregadorId: true },
  });

  // Entregador so dá baixa na propria entrega.
  if (
    usuario.papel === "ENTREGADOR" &&
    entrega.entregadorId !== usuario.id
  ) {
    throw new Error("Essa entrega está atribuída a outra pessoa.");
  }

  await prisma.$transaction([
    prisma.entrega.update({
      where: { id },
      data: { status: "ENTREGUE", dataEntrega: new Date() },
    }),
    prisma.pedido.update({
      where: { id: entrega.pedidoId },
      data: { status: "ENTREGUE" },
    }),
    prisma.ordemProducao.updateMany({
      where: { pedidoId: entrega.pedidoId },
      data: { etapa: "ENTREGUE", concluidaEm: new Date() },
    }),
  ]);

  revalidatePath("/entregas");
  revalidatePath("/kanban");
  revalidatePath("/pedidos");
}

export default async function EntregasPage() {
  const usuario = await exigirLogin();
  const ehEntregador = usuario.papel === "ENTREGADOR";

  const [aAgendar, emAberto, entregadores] = await Promise.all([
    ehEntregador
      ? Promise.resolve([])
      : prisma.pedido.findMany({
          where: { status: "PRONTO", entrega: { is: null } },
          orderBy: { numero: "asc" },
          select: {
            id: true,
            numero: true,
            cliente: { select: { nome: true, cidade: true, uf: true } },
          },
        }),
    prisma.entrega.findMany({
      where: {
        status: { in: ["PENDENTE", "EM_ROTA"] },
        ...(ehEntregador ? { entregadorId: usuario.id } : {}),
      },
      orderBy: { criadoEm: "asc" },
      select: {
        id: true,
        tipo: true,
        status: true,
        logradouro: true,
        pedido: {
          select: {
            numero: true,
            cliente: {
              select: {
                nome: true,
                telefone: true,
                logradouro: true,
                numero: true,
                bairro: true,
                cidade: true,
                uf: true,
              },
            },
          },
        },
        entregador: { select: { nome: true } },
      },
    }),
    ehEntregador
      ? Promise.resolve([])
      : prisma.usuario.findMany({
          where: { ativo: true, papel: { in: ["ENTREGADOR", "DONO"] } },
          orderBy: { nome: "asc" },
          select: { id: true, nome: true },
        }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Titulo
        descricao={
          ehEntregador
            ? "Suas entregas de hoje."
            : "Pedidos prontos para sair e entregas em aberto."
        }
      >
        Entregas
      </Titulo>

      {!ehEntregador && aAgendar.length > 0 ? (
        <Painel titulo="Prontos, falta agendar">
          <div className="space-y-3">
            {aAgendar.map((p) => (
              <form
                key={p.id}
                action={agendarEntrega}
                className="grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-[auto_1fr_1fr_1fr_auto] sm:items-center"
              >
                <input type="hidden" name="pedidoId" value={p.id} />
                <span className="text-sm font-semibold">#{p.numero}</span>
                <span className="truncate text-sm">{p.cliente.nome}</span>
                <select
                  name="tipo"
                  aria-label={`Tipo de entrega do pedido ${p.numero}`}
                  className="rounded border border-slate-300 px-2 py-1 text-sm"
                >
                  {Object.entries(ROTULO_TIPO).map(([v, r]) => (
                    <option key={v} value={v}>
                      {r}
                    </option>
                  ))}
                </select>
                <select
                  name="entregadorId"
                  aria-label={`Entregador do pedido ${p.numero}`}
                  className="rounded border border-slate-300 px-2 py-1 text-sm"
                >
                  <option value="">Sem responsável</option>
                  {entregadores.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nome}
                    </option>
                  ))}
                </select>
                <input
                  type="hidden"
                  name="endereco"
                  value={
                    p.cliente.cidade
                      ? `${p.cliente.cidade}${p.cliente.uf ? `/${p.cliente.uf}` : ""}`
                      : ""
                  }
                />
                <Botao type="submit" variante="secundario">
                  Agendar
                </Botao>
              </form>
            ))}
          </div>
        </Painel>
      ) : null}

      {emAberto.length === 0 ? (
        <Vazio>Nenhuma entrega em aberto.</Vazio>
      ) : (
        <Painel titulo="Em aberto">
          <div className="space-y-2">
            {emAberto.map((e) => (
              <div
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    #{e.pedido.numero} · {e.pedido.cliente.nome}
                  </p>
                  <p className="text-xs text-slate-600">
                    {ROTULO_TIPO[e.tipo]}
                    {e.logradouro ? ` · ${e.logradouro}` : ""}
                    {e.entregador ? ` · ${e.entregador.nome}` : ""}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    {e.pedido.cliente.telefone ? (
                      <a
                        href={`tel:${e.pedido.cliente.telefone}`}
                        className="text-marca-700 underline"
                      >
                        ligar
                      </a>
                    ) : null}
                    {linkWhatsApp(e.pedido.cliente.telefone) ? (
                      <a
                        href={linkWhatsApp(e.pedido.cliente.telefone)!}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-emerald-700 underline"
                      >
                        WhatsApp
                      </a>
                    ) : null}
                    {/* O entregador precisa de rota, nao de endereco escrito. */}
                    {linkMapa([
                      e.logradouro,
                      e.pedido.cliente.logradouro,
                      e.pedido.cliente.numero,
                      e.pedido.cliente.bairro,
                      e.pedido.cliente.cidade,
                      e.pedido.cliente.uf,
                    ]) ? (
                      <a
                        href={
                          linkMapa([
                            e.logradouro,
                            e.pedido.cliente.logradouro,
                            e.pedido.cliente.numero,
                            e.pedido.cliente.bairro,
                            e.pedido.cliente.cidade,
                            e.pedido.cliente.uf,
                          ])!
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-marca-700 underline"
                      >
                        abrir rota no mapa
                      </a>
                    ) : null}
                  </div>
                </div>
                <form action={concluirEntrega}>
                  <input type="hidden" name="id" value={e.id} />
                  <Botao type="submit">Marcar entregue</Botao>
                </form>
              </div>
            ))}
          </div>
        </Painel>
      )}

      {ehEntregador ? (
        <Alerta tom="aviso">
          Confirme a entrega só depois de receber o pedido do cliente.
        </Alerta>
      ) : null}
    </div>
  );
}
