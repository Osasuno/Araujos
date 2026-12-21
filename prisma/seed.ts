import { existsSync } from "node:fs";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
    break;
  }
}

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL }),
});

async function main() {
  // ---------- taxas de custo ----------
  // Valores de partida, baseados em preco de rolo/resma do mercado BR.
  // Ajustar em /configuracao conforme a nota fiscal do fornecedor.
  await prisma.configuracaoCusto.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      custoFilmeDtfCm2: "0.001170", // rolo 60cm x 100m ~ R$ 700
      custoPapelSubCm2: "0.000960", // resma A4 100fl ~ R$ 60
      custoTintaDtfCm2: "0.000800",
      custoTintaSubCm2: "0.000500",
      custoPoAdesivoCm2: "0.000400",
      maoDeObraPorPeca: "3.50",
      margemPadraoPct: "120",
    },
  });

  // ---------- equipe ----------
  const equipe = [
    { nome: "Leonardo Araujo", email: "leo.araujo2002.laas@gmail.com", papel: "DONO" },
    { nome: "Estampador", email: "estampador@araujos.local", papel: "ESTAMPADOR" },
    { nome: "Marketing", email: "marketing@araujos.local", papel: "MARKETING" },
    { nome: "Entregador", email: "entregador@araujos.local", papel: "ENTREGADOR" },
  ] as const;

  for (const u of equipe) {
    await prisma.usuario.upsert({
      where: { email: u.email },
      update: { nome: u.nome, papel: u.papel },
      create: u,
    });
  }

  // ---------- blanks ----------
  // corClara e percentualPoliester governam a validacao de sublimacao.
  const tamanhos = ["P", "M", "G", "GG"];
  const modelos = [
    {
      modelo: "Camiseta Basica Algodao 30.1",
      composicao: "100% algodao",
      percentualPoliester: 0,
      cores: [
        { cor: "Branca", corClara: true, custo: "18.00" },
        { cor: "Preta", corClara: false, custo: "20.00" },
      ],
    },
    {
      modelo: "Camiseta Poliester Sublimacao",
      composicao: "100% poliester",
      percentualPoliester: 100,
      cores: [{ cor: "Branca", corClara: true, custo: "22.00" }],
    },
    {
      modelo: "Moletom Careca",
      composicao: "50% algodao / 50% poliester",
      percentualPoliester: 50,
      cores: [
        { cor: "Cinza Mescla", corClara: true, custo: "62.00" },
        { cor: "Preto", corClara: false, custo: "65.00" },
      ],
    },
  ];

  for (const m of modelos) {
    for (const c of m.cores) {
      for (const tamanho of tamanhos) {
        await prisma.blank.upsert({
          where: {
            modelo_cor_tamanho: { modelo: m.modelo, cor: c.cor, tamanho },
          },
          update: {},
          create: {
            modelo: m.modelo,
            composicao: m.composicao,
            percentualPoliester: m.percentualPoliester,
            cor: c.cor,
            corClara: c.corClara,
            tamanho,
            custoUnit: c.custo,
            fornecedor: "A definir",
            qtdEstoque: 0,
            estoqueMinimo: 3,
          },
        });
      }
    }
  }

  // caneca so faz sentido em sublimacao
  await prisma.blank.upsert({
    where: {
      modelo_cor_tamanho: {
        modelo: "Caneca Ceramica 325ml",
        cor: "Branca",
        tamanho: "Unico",
      },
    },
    update: {},
    create: {
      modelo: "Caneca Ceramica 325ml",
      composicao: "Ceramica com revestimento poliester",
      percentualPoliester: 100,
      cor: "Branca",
      corClara: true,
      tamanho: "Unico",
      custoUnit: "12.00",
      qtdEstoque: 0,
      estoqueMinimo: 6,
    },
  });

  // ---------- insumos ----------
  const insumos = [
    { nome: "Filme DTF 60cm", tipo: "FILME_DTF", unidade: "cm2", custoUnit: "0.001170", saldoMinimo: "60000" },
    { nome: "Po adesivo DTF", tipo: "PO_ADESIVO", unidade: "g", custoUnit: "0.090000", saldoMinimo: "500" },
    { nome: "Papel sublimatico A4", tipo: "PAPEL_SUBLIMATICO", unidade: "cm2", custoUnit: "0.000960", saldoMinimo: "30000" },
    { nome: "Tinta DTF (CMYK + branco)", tipo: "TINTA", unidade: "ml", custoUnit: "0.350000", saldoMinimo: "250" },
    { nome: "Tinta sublimatica", tipo: "TINTA", unidade: "ml", custoUnit: "0.180000", saldoMinimo: "250" },
    { nome: "Embalagem saco plastico", tipo: "EMBALAGEM", unidade: "un", custoUnit: "0.350000", saldoMinimo: "50" },
  ] as const;

  for (const i of insumos) {
    const existente = await prisma.insumo.findFirst({ where: { nome: i.nome } });
    if (!existente) {
      await prisma.insumo.create({ data: i });
    }
  }

  const totais = {
    blanks: await prisma.blank.count(),
    insumos: await prisma.insumo.count(),
    usuarios: await prisma.usuario.count(),
  };
  console.log("seed concluido:", totais);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
