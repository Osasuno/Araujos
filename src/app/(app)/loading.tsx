import { Marca } from "@/components/criaturas";

/**
 * Feedback de navegacao.
 *
 * Toda rota autenticada le o banco antes de renderizar, e o plano gratis do
 * Render ainda hiberna. Sem isto, clicar num link e esperar parece travamento.
 */
export default function Carregando() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-3"
    >
      <Marca className="h-10 w-10 animate-pulse" aria-hidden />
      <p className="text-sm text-slate-500">Carregando...</p>
    </div>
  );
}
