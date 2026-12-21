/**
 * Helpers de busca compartilhados pelas listas.
 *
 * Limitacao conhecida: `mode: "insensitive"` do Prisma ignora maiuscula, mas
 * nao ignora acento. Buscar "jose" nao acha "José". Resolver isso exige a
 * extensao `unaccent` no Postgres e uma coluna normalizada; com o volume atual
 * nao se paga, mas fica registrado.
 */

/** Le e normaliza um termo de busca vindo da URL. */
export function termoDe(valor: string | string[] | undefined): string {
  const bruto = typeof valor === "string" ? valor.trim() : "";
  // 2 caracteres ou menos filtra quase nada e so gera consulta a toa
  return bruto.length >= 2 ? bruto : "";
}

/** Le um filtro de valor unico vindo da URL, validando contra a lista aceita. */
export function filtroDe<T extends string>(
  valor: string | string[] | undefined,
  aceitos: readonly T[],
): T | null {
  if (typeof valor !== "string") return null;
  return (aceitos as readonly string[]).includes(valor) ? (valor as T) : null;
}

/** `contains` sem diferenciar maiuscula, para montar OR de varios campos. */
export function contem(termo: string) {
  return { contains: termo, mode: "insensitive" as const };
}
