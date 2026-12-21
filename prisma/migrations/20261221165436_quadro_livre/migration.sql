-- CreateEnum
CREATE TYPE "ColunaTarefa" AS ENUM ('BACKLOG', 'A_FAZER', 'FAZENDO', 'TRAVADA', 'FEITA');

-- CreateEnum
CREATE TYPE "Prioridade" AS ENUM ('BAIXA', 'MEDIA', 'ALTA', 'URGENTE');

-- CreateTable
CREATE TABLE "tarefa" (
    "id" UUID NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "coluna" "ColunaTarefa" NOT NULL DEFAULT 'BACKLOG',
    "posicaoKanban" INTEGER NOT NULL DEFAULT 0,
    "prioridade" "Prioridade" NOT NULL DEFAULT 'MEDIA',
    "prazo" TIMESTAMP(3),
    "responsavelId" UUID,
    "criadoPorId" UUID,
    "concluidaEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tarefa_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tarefa_coluna_posicaoKanban_idx" ON "tarefa"("coluna", "posicaoKanban");

-- CreateIndex
CREATE INDEX "tarefa_responsavelId_idx" ON "tarefa"("responsavelId");

-- AddForeignKey
ALTER TABLE "tarefa" ADD CONSTRAINT "tarefa_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefa" ADD CONSTRAINT "tarefa_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
