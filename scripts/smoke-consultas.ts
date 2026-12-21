/**
 * Roda contra o banco real a consulta de cada tela autenticada.
 *
 * Existe porque um `select` cru no painel usava `saldo_minimo` enquanto a
 * coluna real e `saldoMinimo`. O `next build` nao pega isso: pagina dinamica
 * so executa a consulta quando alguem logado abre a tela. Sondar as rotas por
 * HTTP tambem nao pega, porque sem sessao elas respondem 307 antes de tocar o
 * banco.
 *
 * Uso: npm run smoke
 */
import { existsSync } from "node:fs";

for (const arquivo of [".env.local", ".env"]) {
  if (existsSync(arquivo)) {
    process.loadEnvFile(arquivo);
    break;
  }
}

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL }),
});

import { contem } from "../src/lib/busca";

const hoje = new Date();
hoje.setHours(0, 0, 0, 0);
const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);

/** Termo qualquer: o objetivo e a consulta rodar, nao achar resultado. */
const TERMO = "camiseta";

const consultas: { tela: string; executar: () => Promise<unknown> }[] = [
  {
    tela: "painel: em producao",
    executar: () =>
      prisma.pedido.count({
        where: { status: { in: ["CONFIRMADO", "EM_PRODUCAO"] } },
      }),
  },
  {
    tela: "painel: atrasados",
    executar: () =>
      prisma.pedido.count({
        where: {
          prazoEntrega: { lt: hoje },
          status: { in: ["CONFIRMADO", "EM_PRODUCAO", "PRONTO"] },
        },
      }),
  },
  {
    tela: "painel: faturamento do mes",
    executar: () =>
      prisma.pedido.findMany({
        where: { dataPedido: { gte: inicioMes }, status: { not: "CANCELADO" } },
        select: { valorTotal: true, custoTotal: true },
      }),
  },
  {
    tela: "painel: insumos no minimo",
    executar: () =>
      prisma.insumo.findMany({
        where: { ativo: true },
        select: { saldo: true, saldoMinimo: true },
      }),
  },
  {
    tela: "painel: pecas no minimo",
    executar: () =>
      prisma.blank.findMany({
        where: { ativo: true },
        select: { qtdEstoque: true, estoqueMinimo: true },
      }),
  },
  {
    tela: "kanban: cards + itens + arte",
    executar: () =>
      prisma.ordemProducao.findMany({
        where: { pedido: { status: { not: "CANCELADO" } } },
        orderBy: [{ posicaoKanban: "asc" }, { criadoEm: "asc" }],
        select: {
          id: true,
          etapa: true,
          posicaoKanban: true,
          observacoes: true,
          pedido: {
            select: {
              id: true,
              numero: true,
              prazoEntrega: true,
              observacoes: true,
              cliente: { select: { nome: true, telefone: true } },
              itens: {
                orderBy: { id: "asc" },
                select: {
                  id: true,
                  tecnica: true,
                  posicao: true,
                  quantidade: true,
                  larguraEstampaCm: true,
                  alturaEstampaCm: true,
                  arte: {
                    select: {
                      nome: true,
                      arquivoPath: true,
                      arquivoNome: true,
                      status: true,
                    },
                  },
                  blank: { select: { modelo: true, cor: true, tamanho: true } },
                },
              },
            },
          },
          responsavel: { select: { nome: true } },
        },
      }),
  },
  {
    tela: "artes: lista com miniatura",
    executar: () =>
      prisma.arte.findMany({
        where: { status: { not: "ARQUIVADA" } },
        orderBy: { criadoEm: "desc" },
        take: 100,
        select: {
          id: true,
          nome: true,
          status: true,
          arquivoNome: true,
          arquivoPath: true,
          larguraCm: true,
          alturaCm: true,
          tecnicasCompativeis: true,
          cliente: { select: { nome: true } },
        },
      }),
  },
  {
    tela: "kanban: quadro livre",
    executar: () =>
      prisma.tarefa.findMany({
        orderBy: [{ posicaoKanban: "asc" }, { criadoEm: "desc" }],
        select: {
          id: true,
          titulo: true,
          descricao: true,
          coluna: true,
          prioridade: true,
          prazo: true,
          responsavelId: true,
          responsavel: { select: { nome: true } },
        },
      }),
  },
  {
    tela: "kanban: posicao no backlog",
    executar: () =>
      prisma.tarefa.aggregate({
        where: { coluna: "BACKLOG" },
        _min: { posicaoKanban: true },
      }),
  },
  {
    tela: "equipe: pessoas ativas",
    executar: () =>
      prisma.usuario.findMany({
        where: { ativo: true },
        orderBy: { nome: "asc" },
        select: { id: true, nome: true },
      }),
  },
  {
    tela: "pedidos: lista",
    executar: () =>
      prisma.pedido.findMany({
        orderBy: { numero: "desc" },
        take: 100,
        select: {
          id: true,
          numero: true,
          status: true,
          dataPedido: true,
          prazoEntrega: true,
          valorTotal: true,
          custoTotal: true,
          cliente: { select: { nome: true } },
          itens: { select: { quantidade: true } },
        },
      }),
  },
  {
    tela: "pedidos/novo: artes disponiveis",
    executar: () =>
      prisma.arte.findMany({
        where: { status: { in: ["APROVADA", "ENVIADA_CLIENTE", "RASCUNHO"] } },
        orderBy: { nome: "asc" },
        select: {
          id: true,
          nome: true,
          status: true,
          tecnicasCompativeis: true,
          larguraCm: true,
          alturaCm: true,
        },
      }),
  },
  {
    tela: "clientes: lista",
    executar: () =>
      prisma.cliente.findMany({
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
      }),
  },
  {
    tela: "artes: lista",
    executar: () =>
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
  },
  {
    tela: "pecas: lista",
    executar: () =>
      prisma.blank.findMany({
        where: { ativo: true },
        orderBy: [{ modelo: "asc" }, { cor: "asc" }, { custoUnit: "asc" }],
      }),
  },
  {
    tela: "insumos: lista",
    executar: () =>
      prisma.insumo.findMany({
        where: { ativo: true },
        orderBy: [{ tipo: "asc" }, { nome: "asc" }],
      }),
  },
  {
    tela: "entregas: a agendar",
    executar: () =>
      prisma.pedido.findMany({
        where: { status: "PRONTO", entrega: { is: null } },
        orderBy: { numero: "asc" },
        select: {
          id: true,
          numero: true,
          cliente: { select: { nome: true, cidade: true, uf: true } },
        },
      }),
  },
  {
    tela: "entregas: em aberto",
    executar: () =>
      prisma.entrega.findMany({
        where: { status: { in: ["PENDENTE", "EM_ROTA"] } },
        orderBy: { criadoEm: "asc" },
        select: {
          id: true,
          tipo: true,
          status: true,
          logradouro: true,
          pedido: {
            select: {
              numero: true,
              cliente: { select: { nome: true, telefone: true, cidade: true } },
            },
          },
          entregador: { select: { nome: true } },
        },
      }),
  },
  {
    tela: "custos: configuracao",
    executar: () => prisma.configuracaoCusto.findUnique({ where: { id: 1 } }),
  },
  // Os where de busca usam OR com mode "insensitive" em campos anulaveis.
  // Nem build nem typecheck pegam erro de coluna ou de relacao aqui.
  {
    tela: "busca: pedidos",
    executar: () =>
      prisma.pedido.findMany({
        where: {
          OR: [
            { cliente: { nome: contem(TERMO) } },
            { observacoes: contem(TERMO) },
            { numero: 1 },
          ],
        },
        select: { numero: true },
      }),
  },
  {
    tela: "busca: clientes",
    executar: () =>
      prisma.cliente.findMany({
        where: {
          OR: [
            { nome: contem(TERMO) },
            { telefone: contem(TERMO) },
            { documento: contem(TERMO) },
            { cidade: contem(TERMO) },
            { email: contem(TERMO) },
          ],
        },
        select: { id: true },
      }),
  },
  {
    tela: "busca: pecas",
    executar: () =>
      prisma.blank.findMany({
        where: {
          OR: [
            { modelo: contem(TERMO) },
            { cor: contem(TERMO) },
            { tamanho: contem(TERMO) },
            { composicao: contem(TERMO) },
            { fornecedor: contem(TERMO) },
          ],
        },
        select: { id: true },
      }),
  },
  {
    tela: "busca: insumos",
    executar: () =>
      prisma.insumo.findMany({
        where: { OR: [{ nome: contem(TERMO) }, { fornecedor: contem(TERMO) }] },
        select: { id: true },
      }),
  },
  {
    tela: "busca: artes",
    executar: () =>
      prisma.arte.findMany({
        where: {
          status: { not: "ARQUIVADA" },
          OR: [
            { nome: contem(TERMO) },
            { arquivoNome: contem(TERMO) },
            { cliente: { nome: contem(TERMO) } },
          ],
        },
        select: { id: true },
      }),
  },
  // As telas de detalhe usam findUnique por id. Aqui usamos findFirst com o
  // MESMO include/select: o que importa e exercitar os joins e os nomes de
  // coluna, nao achar um registro especifico.
  {
    tela: "peca: detalhe",
    executar: () =>
      prisma.blank.findFirst({ include: { _count: { select: { itens: true } } } }),
  },
  {
    tela: "cliente: detalhe",
    executar: () =>
      prisma.cliente.findFirst({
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
      }),
  },
  {
    tela: "insumo: detalhe + movimentos",
    executar: () =>
      prisma.insumo.findFirst({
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
      }),
  },
  {
    tela: "pedido: detalhe + itens",
    executar: () =>
      prisma.pedido.findFirst({
        include: {
          cliente: { select: { id: true, nome: true, telefone: true } },
          itens: { orderBy: { id: "asc" }, include: { arte: true, blank: true } },
          ordens: { select: { id: true, etapa: true } },
        },
      }),
  },
];

async function main() {
  const falhas: string[] = [];

  for (const { tela, executar } of consultas) {
    try {
      const r = await executar();
      const tamanho = Array.isArray(r)
        ? `${r.length} linha(s)`
        : r === null
          ? "nulo"
          : typeof r === "number"
            ? String(r)
            : "ok";
      console.log(`ok    ${tela.padEnd(34)} ${tamanho}`);
    } catch (erro) {
      falhas.push(tela);
      const detalhe =
        erro instanceof Error
          ? (erro.message.split("\n").find((l) => l.trim()) ?? erro.message)
          : String(erro);
      console.error(`FALHA ${tela.padEnd(34)} ${detalhe}`);
    }
  }

  await prisma.$disconnect();

  if (falhas.length > 0) {
    console.error(`\n${falhas.length} consulta(s) com falha.`);
    process.exit(1);
  }
  console.log("\ntodas as consultas passaram.");
}

main();
