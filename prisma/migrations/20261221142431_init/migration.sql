-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('DONO', 'ESTAMPADOR', 'MARKETING', 'ENTREGADOR');

-- CreateEnum
CREATE TYPE "Canal" AS ENUM ('INSTAGRAM', 'WHATSAPP', 'LOJA_VIRTUAL', 'MARKETPLACE', 'ATACADO', 'PRESENCIAL', 'INDICACAO');

-- CreateEnum
CREATE TYPE "Tecnica" AS ENUM ('DTF', 'SUBLIMACAO');

-- CreateEnum
CREATE TYPE "TipoPessoa" AS ENUM ('PF', 'PJ');

-- CreateEnum
CREATE TYPE "StatusArte" AS ENUM ('RASCUNHO', 'ENVIADA_CLIENTE', 'APROVADA', 'REPROVADA', 'ARQUIVADA');

-- CreateEnum
CREATE TYPE "StatusPedido" AS ENUM ('ORCAMENTO', 'CONFIRMADO', 'EM_PRODUCAO', 'PRONTO', 'ENTREGUE', 'CANCELADO');

-- CreateEnum
CREATE TYPE "EtapaProducao" AS ENUM ('AGUARDANDO_ARTE', 'ARTE_APROVADA', 'IMPRESSAO', 'PRENSAGEM', 'CONFERENCIA', 'PRONTO', 'ENTREGUE');

-- CreateEnum
CREATE TYPE "PosicaoEstampa" AS ENUM ('FRENTE', 'COSTAS', 'FRENTE_E_COSTAS', 'MANGA', 'BOLSO', 'BARRA', 'PERSONALIZADA');

-- CreateEnum
CREATE TYPE "TipoInsumo" AS ENUM ('FILME_DTF', 'PO_ADESIVO', 'PAPEL_SUBLIMATICO', 'TINTA', 'EMBALAGEM', 'OUTRO');

-- CreateEnum
CREATE TYPE "TipoMovimento" AS ENUM ('ENTRADA', 'SAIDA', 'AJUSTE', 'PERDA');

-- CreateEnum
CREATE TYPE "TipoEntrega" AS ENUM ('RETIRADA', 'MOTOBOY', 'CORREIOS', 'TRANSPORTADORA');

-- CreateEnum
CREATE TYPE "StatusEntrega" AS ENUM ('PENDENTE', 'EM_ROTA', 'ENTREGUE', 'FALHOU');

-- CreateEnum
CREATE TYPE "FormaPagamento" AS ENUM ('PIX', 'DINHEIRO', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'BOLETO', 'TRANSFERENCIA');

-- CreateEnum
CREATE TYPE "TipoNota" AS ENUM ('NFE', 'NFSE');

-- CreateTable
CREATE TABLE "usuario" (
    "id" UUID NOT NULL,
    "authId" UUID,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "papel" "Papel" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cliente" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoPessoa" NOT NULL DEFAULT 'PF',
    "documento" TEXT,
    "email" TEXT,
    "telefone" TEXT,
    "canalOrigem" "Canal" NOT NULL,
    "cep" TEXT,
    "logradouro" TEXT,
    "numero" TEXT,
    "complemento" TEXT,
    "bairro" TEXT,
    "cidade" TEXT,
    "uf" CHAR(2),
    "observacoes" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blank" (
    "modelo" TEXT NOT NULL,
    "composicao" TEXT NOT NULL,
    "percentualPoliester" INTEGER NOT NULL DEFAULT 0,
    "cor" TEXT NOT NULL,
    "corClara" BOOLEAN NOT NULL DEFAULT true,
    "tamanho" TEXT NOT NULL,
    "custoUnit" DECIMAL(10,2) NOT NULL,
    "fornecedor" TEXT,
    "qtdEstoque" INTEGER NOT NULL DEFAULT 0,
    "estoqueMinimo" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "id" UUID NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blank_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "arte" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "clienteId" UUID,
    "arquivoPath" TEXT NOT NULL,
    "arquivoNome" TEXT NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "status" "StatusArte" NOT NULL DEFAULT 'RASCUNHO',
    "tecnicasCompativeis" "Tecnica"[],
    "larguraCm" DECIMAL(6,2),
    "alturaCm" DECIMAL(6,2),
    "observacoes" TEXT,
    "criadoPorId" UUID,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "arte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedido" (
    "id" UUID NOT NULL,
    "numero" SERIAL NOT NULL,
    "clienteId" UUID NOT NULL,
    "canal" "Canal" NOT NULL,
    "status" "StatusPedido" NOT NULL DEFAULT 'ORCAMENTO',
    "dataPedido" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "prazoEntrega" TIMESTAMP(3),
    "formaPagamento" "FormaPagamento",
    "pago" BOOLEAN NOT NULL DEFAULT false,
    "desconto" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "valorTotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "custoTotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "tipoNota" "TipoNota",
    "nfNumero" TEXT,
    "nfUrl" TEXT,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_pedido" (
    "id" UUID NOT NULL,
    "pedidoId" UUID NOT NULL,
    "arteId" UUID NOT NULL,
    "blankId" UUID NOT NULL,
    "tecnica" "Tecnica" NOT NULL,
    "posicao" "PosicaoEstampa" NOT NULL DEFAULT 'FRENTE',
    "quantidade" INTEGER NOT NULL,
    "larguraEstampaCm" DECIMAL(6,2) NOT NULL,
    "alturaEstampaCm" DECIMAL(6,2) NOT NULL,
    "precoUnit" DECIMAL(10,2) NOT NULL,
    "custoUnit" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "observacoes" TEXT,

    CONSTRAINT "item_pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ordem_producao" (
    "id" UUID NOT NULL,
    "pedidoId" UUID NOT NULL,
    "etapa" "EtapaProducao" NOT NULL DEFAULT 'AGUARDANDO_ARTE',
    "posicaoKanban" INTEGER NOT NULL DEFAULT 0,
    "responsavelId" UUID,
    "iniciadaEm" TIMESTAMP(3),
    "concluidaEm" TIMESTAMP(3),
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ordem_producao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insumo" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoInsumo" NOT NULL,
    "unidade" TEXT NOT NULL,
    "saldo" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "saldoMinimo" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "custoUnit" DECIMAL(12,6) NOT NULL,
    "fornecedor" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insumo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimento_insumo" (
    "id" UUID NOT NULL,
    "insumoId" UUID NOT NULL,
    "tipo" "TipoMovimento" NOT NULL,
    "quantidade" DECIMAL(12,3) NOT NULL,
    "custoTotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "ordemProducaoId" UUID,
    "observacoes" TEXT,
    "criadoPorId" UUID,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimento_insumo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entrega" (
    "id" UUID NOT NULL,
    "pedidoId" UUID NOT NULL,
    "tipo" "TipoEntrega" NOT NULL,
    "status" "StatusEntrega" NOT NULL DEFAULT 'PENDENTE',
    "entregadorId" UUID,
    "cep" TEXT,
    "logradouro" TEXT,
    "numero" TEXT,
    "complemento" TEXT,
    "bairro" TEXT,
    "cidade" TEXT,
    "uf" CHAR(2),
    "rastreio" TEXT,
    "frete" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "dataPrevista" TIMESTAMP(3),
    "dataEntrega" TIMESTAMP(3),
    "comprovanteUrl" TEXT,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "entrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configuracao_custo" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "custoFilmeDtfCm2" DECIMAL(12,6) NOT NULL DEFAULT 0,
    "custoPapelSubCm2" DECIMAL(12,6) NOT NULL DEFAULT 0,
    "custoTintaDtfCm2" DECIMAL(12,6) NOT NULL DEFAULT 0,
    "custoTintaSubCm2" DECIMAL(12,6) NOT NULL DEFAULT 0,
    "custoPoAdesivoCm2" DECIMAL(12,6) NOT NULL DEFAULT 0,
    "maoDeObraPorPeca" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "margemPadraoPct" DECIMAL(5,2) NOT NULL DEFAULT 100,
    "editadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "configuracao_custo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_authId_key" ON "usuario"("authId");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "cliente_documento_key" ON "cliente"("documento");

-- CreateIndex
CREATE INDEX "cliente_nome_idx" ON "cliente"("nome");

-- CreateIndex
CREATE INDEX "blank_ativo_idx" ON "blank"("ativo");

-- CreateIndex
CREATE UNIQUE INDEX "blank_modelo_cor_tamanho_key" ON "blank"("modelo", "cor", "tamanho");

-- CreateIndex
CREATE INDEX "arte_status_idx" ON "arte"("status");

-- CreateIndex
CREATE INDEX "arte_clienteId_idx" ON "arte"("clienteId");

-- CreateIndex
CREATE UNIQUE INDEX "pedido_numero_key" ON "pedido"("numero");

-- CreateIndex
CREATE INDEX "pedido_status_idx" ON "pedido"("status");

-- CreateIndex
CREATE INDEX "pedido_clienteId_idx" ON "pedido"("clienteId");

-- CreateIndex
CREATE INDEX "pedido_dataPedido_idx" ON "pedido"("dataPedido");

-- CreateIndex
CREATE INDEX "item_pedido_pedidoId_idx" ON "item_pedido"("pedidoId");

-- CreateIndex
CREATE INDEX "ordem_producao_etapa_posicaoKanban_idx" ON "ordem_producao"("etapa", "posicaoKanban");

-- CreateIndex
CREATE INDEX "ordem_producao_pedidoId_idx" ON "ordem_producao"("pedidoId");

-- CreateIndex
CREATE INDEX "insumo_tipo_idx" ON "insumo"("tipo");

-- CreateIndex
CREATE INDEX "movimento_insumo_insumoId_criadoEm_idx" ON "movimento_insumo"("insumoId", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "entrega_pedidoId_key" ON "entrega"("pedidoId");

-- CreateIndex
CREATE INDEX "entrega_status_idx" ON "entrega"("status");

-- CreateIndex
CREATE INDEX "entrega_entregadorId_idx" ON "entrega"("entregadorId");

-- AddForeignKey
ALTER TABLE "arte" ADD CONSTRAINT "arte_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arte" ADD CONSTRAINT "arte_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_pedido" ADD CONSTRAINT "item_pedido_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_pedido" ADD CONSTRAINT "item_pedido_arteId_fkey" FOREIGN KEY ("arteId") REFERENCES "arte"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_pedido" ADD CONSTRAINT "item_pedido_blankId_fkey" FOREIGN KEY ("blankId") REFERENCES "blank"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordem_producao" ADD CONSTRAINT "ordem_producao_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordem_producao" ADD CONSTRAINT "ordem_producao_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimento_insumo" ADD CONSTRAINT "movimento_insumo_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimento_insumo" ADD CONSTRAINT "movimento_insumo_ordemProducaoId_fkey" FOREIGN KEY ("ordemProducaoId") REFERENCES "ordem_producao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimento_insumo" ADD CONSTRAINT "movimento_insumo_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entrega" ADD CONSTRAINT "entrega_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entrega" ADD CONSTRAINT "entrega_entregadorId_fkey" FOREIGN KEY ("entregadorId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
