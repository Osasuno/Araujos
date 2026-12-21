import Link from "next/link";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paraNumero } from "@/lib/dominio";
import { Alerta, Titulo } from "@/components/ui";
import { FormularioPedido } from "./formulario";

export default async function NovoPedidoPage() {
  await exigirPapel("DONO", "MARKETING");

  const [clientes, artes, blanks, config] = await Promise.all([
    prisma.cliente.findMany({
      where: { ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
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
    prisma.blank.findMany({
      where: { ativo: true },
      orderBy: [{ modelo: "asc" }, { cor: "asc" }, { tamanho: "asc" }],
    }),
    prisma.configuracaoCusto.findUnique({ where: { id: 1 } }),
  ]);

  if (!config) {
    return (
      <div className="mx-auto max-w-2xl">
        <Alerta>
          Configure as taxas de custo em{" "}
          <Link href="/configuracao" className="underline">
            Custos
          </Link>{" "}
          antes de criar pedidos.
        </Alerta>
      </div>
    );
  }

  const faltaCadastro: string[] = [];
  if (clientes.length === 0) faltaCadastro.push("cliente");
  if (artes.length === 0) faltaCadastro.push("arte");

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Titulo descricao="O custo de cada peca e recalculado no servidor a partir da area da estampa.">
        Novo pedido
      </Titulo>

      {faltaCadastro.length > 0 ? (
        <Alerta tom="aviso">
          Cadastre ao menos um(a) {faltaCadastro.join(" e uma ")} antes:{" "}
          {clientes.length === 0 ? (
            <Link href="/clientes" className="underline">
              clientes
            </Link>
          ) : null}
          {faltaCadastro.length === 2 ? " e " : null}
          {artes.length === 0 ? (
            <Link href="/artes" className="underline">
              artes
            </Link>
          ) : null}
          .
        </Alerta>
      ) : (
        <FormularioPedido
          clientes={clientes}
          artes={artes.map((a) => ({
            id: a.id,
            nome: a.nome,
            status: a.status,
            tecnicas: a.tecnicasCompativeis,
            larguraCm: paraNumero(a.larguraCm) || 21,
            alturaCm: paraNumero(a.alturaCm) || 29.7,
          }))}
          blanks={blanks.map((b) => ({
            id: b.id,
            modelo: b.modelo,
            composicao: b.composicao,
            percentualPoliester: b.percentualPoliester,
            cor: b.cor,
            corClara: b.corClara,
            tamanho: b.tamanho,
            custoUnit: paraNumero(b.custoUnit),
          }))}
          taxas={{
            custoFilmeDtfCm2: paraNumero(config.custoFilmeDtfCm2),
            custoPapelSubCm2: paraNumero(config.custoPapelSubCm2),
            custoTintaDtfCm2: paraNumero(config.custoTintaDtfCm2),
            custoTintaSubCm2: paraNumero(config.custoTintaSubCm2),
            custoPoAdesivoCm2: paraNumero(config.custoPoAdesivoCm2),
            maoDeObraPorPeca: paraNumero(config.maoDeObraPorPeca),
          }}
          margemPadrao={paraNumero(config.margemPadraoPct)}
        />
      )}
    </div>
  );
}
