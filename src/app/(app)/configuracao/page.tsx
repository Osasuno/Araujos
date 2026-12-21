import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  calcularCustoItem,
  formatarBRL,
  paraNumero,
  sugerirPreco,
} from "@/lib/dominio";
import { Botao, Campo, Painel, Titulo } from "@/components/ui";

const CAMPOS = [
  { nome: "custoFilmeDtfCm2", rotulo: "Filme DTF (R$/cm2)", dica: "preco do rolo dividido pela area total" },
  { nome: "custoTintaDtfCm2", rotulo: "Tinta DTF (R$/cm2)" },
  { nome: "custoPoAdesivoCm2", rotulo: "Po adesivo (R$/cm2)" },
  { nome: "custoPapelSubCm2", rotulo: "Papel sublimatico (R$/cm2)", dica: "preco da resma dividido pela area total" },
  { nome: "custoTintaSubCm2", rotulo: "Tinta sublimatica (R$/cm2)" },
  { nome: "maoDeObraPorPeca", rotulo: "Mao de obra (R$/peca)", dica: "quanto custa prensar uma peca" },
  { nome: "margemPadraoPct", rotulo: "Margem padrao (%)", dica: "sobre o custo, usada para sugerir preco" },
] as const;

const naoNegativo = z.coerce.number().min(0, "Valor nao pode ser negativo.");

const Esquema = z.object({
  custoFilmeDtfCm2: naoNegativo,
  custoTintaDtfCm2: naoNegativo,
  custoPoAdesivoCm2: naoNegativo,
  custoPapelSubCm2: naoNegativo,
  custoTintaSubCm2: naoNegativo,
  maoDeObraPorPeca: naoNegativo,
  margemPadraoPct: naoNegativo,
});

async function salvar(formData: FormData) {
  "use server";
  await exigirPapel("DONO");

  const dados = Esquema.parse(Object.fromEntries(formData));

  await prisma.configuracaoCusto.upsert({
    where: { id: 1 },
    update: Object.fromEntries(
      Object.entries(dados).map(([k, v]) => [k, String(v)]),
    ),
    create: {
      id: 1,
      ...Object.fromEntries(
        Object.entries(dados).map(([k, v]) => [k, String(v)]),
      ),
    },
  });

  revalidatePath("/configuracao");
  revalidatePath("/pedidos");
}

export default async function ConfiguracaoPage() {
  await exigirPapel("DONO");

  const config =
    (await prisma.configuracaoCusto.findUnique({ where: { id: 1 } })) ??
    (await prisma.configuracaoCusto.create({ data: { id: 1 } }));

  const taxas = {
    custoFilmeDtfCm2: paraNumero(config.custoFilmeDtfCm2),
    custoPapelSubCm2: paraNumero(config.custoPapelSubCm2),
    custoTintaDtfCm2: paraNumero(config.custoTintaDtfCm2),
    custoTintaSubCm2: paraNumero(config.custoTintaSubCm2),
    custoPoAdesivoCm2: paraNumero(config.custoPoAdesivoCm2),
    maoDeObraPorPeca: paraNumero(config.maoDeObraPorPeca),
  };
  const margem = paraNumero(config.margemPadraoPct);

  // Exemplo concreto: camiseta R$ 18 com estampa A4 (21 x 29,7 cm)
  const exemploDtf = calcularCustoItem({
    tecnica: "DTF",
    custoBlank: 18,
    larguraEstampaCm: 21,
    alturaEstampaCm: 29.7,
    taxas,
  });
  const exemploSub = calcularCustoItem({
    tecnica: "SUBLIMACAO",
    custoBlank: 22,
    larguraEstampaCm: 21,
    alturaEstampaCm: 29.7,
    taxas,
  });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Titulo descricao="Essas taxas alimentam o calculo de custo de cada peca. Atualize quando o fornecedor mudar de preco.">
        Custos e precificacao
      </Titulo>

      <Painel titulo="Taxas">
        <form action={salvar} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {CAMPOS.map((c) => (
              <Campo
                key={c.nome}
                rotulo={c.rotulo}
                nome={c.nome}
                dica={"dica" in c ? c.dica : undefined}
                type="number"
                step="0.000001"
                min="0"
                defaultValue={String(
                  paraNumero(config[c.nome as keyof typeof config]),
                )}
                required
              />
            ))}
          </div>
          <Botao type="submit">Salvar taxas</Botao>
        </form>
      </Painel>

      <Painel titulo="Conferencia: estampa A4 (21 x 29,7 cm)">
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { nome: "DTF em camiseta de R$ 18", calc: exemploDtf },
            { nome: "Sublimacao em camiseta de R$ 22", calc: exemploSub },
          ].map(({ nome, calc }) => (
            <div key={nome} className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="font-medium">{nome}</p>
              <dl className="mt-2 space-y-1 text-slate-600">
                <div className="flex justify-between">
                  <dt>Peca</dt>
                  <dd className="tabular-nums">{formatarBRL(calc.custoBlank)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Insumo ({calc.areaComSobraCm2.toFixed(0)} cm2 c/ sobra)</dt>
                  <dd className="tabular-nums">{formatarBRL(calc.custoInsumo)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Mao de obra</dt>
                  <dd className="tabular-nums">{formatarBRL(calc.maoDeObra)}</dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1 font-medium text-slate-900">
                  <dt>Custo</dt>
                  <dd className="tabular-nums">{formatarBRL(calc.total)}</dd>
                </div>
                <div className="flex justify-between font-medium text-marca-700">
                  <dt>Preco sugerido ({margem.toFixed(0)}%)</dt>
                  <dd className="tabular-nums">
                    {formatarBRL(sugerirPreco(calc.total, margem))}
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </Painel>
    </div>
  );
}
