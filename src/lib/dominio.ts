import { Tecnica } from "@/generated/prisma/enums";

/**
 * Regras de negocio da estamparia.
 *
 * Valores monetarios circulam como `number` aqui e sao arredondados para
 * centavos na saida. Os campos Decimal do Prisma sao convertidos na borda
 * (ver `paraNumero`), nunca somados como Decimal fora deste modulo.
 */

/** Sublimacao so fixa em tecido com poliester alto. */
export const MIN_POLIESTER_SUBLIMACAO = 50;

/**
 * Sobra de filme/papel por peca: margem de corte, erro de alinhamento e
 * reimpressao. Sem isso o custo calculado fica abaixo do real.
 */
export const FATOR_APROVEITAMENTO = 1.15;

export type BlankParaValidacao = {
  modelo: string;
  composicao: string;
  percentualPoliester: number;
  cor: string;
  corClara: boolean;
};

export function paraNumero(valor: unknown): number {
  if (typeof valor === "number") return valor;
  if (valor == null) return 0;
  return Number(valor.toString());
}

export function arredondarCentavos(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Impede o par tecnica/peca que gera refacao.
 * Retorna a lista de impedimentos; vazia significa combinacao valida.
 */
export function validarTecnicaBlank(
  tecnica: Tecnica,
  blank: BlankParaValidacao,
): string[] {
  const erros: string[] = [];

  if (tecnica === "SUBLIMACAO") {
    if (blank.percentualPoliester < MIN_POLIESTER_SUBLIMACAO) {
      erros.push(
        `Sublimacao exige no minimo ${MIN_POLIESTER_SUBLIMACAO}% de poliester. ` +
          `"${blank.modelo}" tem ${blank.percentualPoliester}% (${blank.composicao}).`,
      );
    }
    if (!blank.corClara) {
      erros.push(
        `Sublimacao nao imprime em peca escura. "${blank.modelo}" e ${blank.cor}. ` +
          `Use DTF para essa peca.`,
      );
    }
  }

  // DTF aceita qualquer tecido e qualquer cor: nao ha impedimento.
  return erros;
}

export type TaxasCusto = {
  custoFilmeDtfCm2: number;
  custoPapelSubCm2: number;
  custoTintaDtfCm2: number;
  custoTintaSubCm2: number;
  custoPoAdesivoCm2: number;
  maoDeObraPorPeca: number;
};

export type EntradaCustoItem = {
  tecnica: Tecnica;
  custoBlank: number;
  larguraEstampaCm: number;
  alturaEstampaCm: number;
  taxas: TaxasCusto;
};

export type DetalheCusto = {
  areaCm2: number;
  areaComSobraCm2: number;
  custoBlank: number;
  custoInsumo: number;
  maoDeObra: number;
  total: number;
};

/**
 * Custo de UMA peca.
 *   DTF         = blank + area*(filme + tinta + po adesivo) + mao de obra
 *   Sublimacao  = blank + area*(papel + tinta)              + mao de obra
 */
export function calcularCustoItem(entrada: EntradaCustoItem): DetalheCusto {
  const { tecnica, custoBlank, larguraEstampaCm, alturaEstampaCm, taxas } =
    entrada;

  const areaCm2 = larguraEstampaCm * alturaEstampaCm;
  const areaComSobraCm2 = areaCm2 * FATOR_APROVEITAMENTO;

  const custoPorCm2 =
    tecnica === "DTF"
      ? taxas.custoFilmeDtfCm2 + taxas.custoTintaDtfCm2 + taxas.custoPoAdesivoCm2
      : taxas.custoPapelSubCm2 + taxas.custoTintaSubCm2;

  const custoInsumo = areaComSobraCm2 * custoPorCm2;
  const total = custoBlank + custoInsumo + taxas.maoDeObraPorPeca;

  return {
    areaCm2: arredondarCentavos(areaCm2),
    areaComSobraCm2: arredondarCentavos(areaComSobraCm2),
    custoBlank: arredondarCentavos(custoBlank),
    custoInsumo: arredondarCentavos(custoInsumo),
    maoDeObra: arredondarCentavos(taxas.maoDeObraPorPeca),
    total: arredondarCentavos(total),
  };
}

/** Preco sugerido a partir do custo e da margem desejada sobre o custo. */
export function sugerirPreco(custo: number, margemPct: number): number {
  return arredondarCentavos(custo * (1 + margemPct / 100));
}

/** Margem percentual efetiva de um preco praticado. */
export function margemEfetivaPct(custo: number, preco: number): number {
  if (custo <= 0) return 0;
  return arredondarCentavos(((preco - custo) / custo) * 100);
}

export function formatarBRL(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor);
}
