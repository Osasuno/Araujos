/**
 * Miniatura de uma arte do bucket privado.
 *
 * Usa <img> em vez de next/image de proposito: as URLs sao assinadas e expiram,
 * entao nao ha ganho em otimizar, e servir SVG pelo otimizador exigiria
 * `dangerouslyAllowSVG`, que valeria para o projeto inteiro.
 *
 * PDF e EPS nao renderizam no navegador, entao viram selo com a extensao.
 */
export function MiniaturaArte({
  url,
  visualizavel,
  extensao,
  nome,
  className = "h-10 w-10",
}: {
  url: string | null;
  visualizavel: boolean;
  extensao: string;
  nome: string;
  className?: string;
}) {
  if (url && visualizavel) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={`Arte ${nome}`}
        loading="lazy"
        className={`${className} shrink-0 rounded border border-slate-200 bg-[linear-gradient(45deg,#f1f5f9_25%,transparent_25%,transparent_75%,#f1f5f9_75%),linear-gradient(45deg,#f1f5f9_25%,transparent_25%,transparent_75%,#f1f5f9_75%)] bg-[length:10px_10px] bg-[position:0_0,5px_5px] object-contain`}
      />
    );
  }

  return (
    <span
      aria-label={`Arquivo ${extensao} sem previa`}
      className={`${className} flex shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-50 text-[9px] font-semibold text-slate-500`}
    >
      {extensao}
    </span>
  );
}
