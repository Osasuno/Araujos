"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Campo de busca que escreve na URL em vez de guardar estado local.
 *
 * Fica na URL para o resultado ser compartilhavel e sobreviver ao F5: "manda
 * o link dos pedidos atrasados da Maria" passa a funcionar. Tambem deixa o
 * filtro no servidor, entao a pagina nao precisa trazer a tabela inteira.
 *
 * O debounce evita um request por tecla.
 */
export function Busca({
  parametro = "q",
  placeholder = "Buscar...",
  rotulo = "Buscar",
}: {
  parametro?: string;
  placeholder?: string;
  rotulo?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pendente, iniciarTransicao] = useTransition();

  const valorUrl = searchParams.get(parametro) ?? "";
  const [valor, setValor] = useState(valorUrl);
  const [urlAnterior, setUrlAnterior] = useState(valorUrl);
  const primeiraRenderizacao = useRef(true);

  // Quando a URL muda por fora (voltar, "limpar filtros"), o campo precisa
  // acompanhar. Ajustar durante a renderizacao e o padrao do React para isso:
  // um useEffect com setState dispararia uma renderizacao em cascata.
  if (valorUrl !== urlAnterior) {
    setUrlAnterior(valorUrl);
    setValor(valorUrl);
  }

  useEffect(() => {
    if (primeiraRenderizacao.current) {
      primeiraRenderizacao.current = false;
      return;
    }
    if (valor === valorUrl) return;

    const tempo = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      if (valor) params.set(parametro, valor);
      else params.delete(parametro);

      iniciarTransicao(() => {
        // replace, nao push: digitar nao deve encher o historico do navegador
        router.replace(`${pathname}?${params}`, { scroll: false });
      });
    }, 300);

    return () => clearTimeout(tempo);
  }, [valor, valorUrl, parametro, pathname, router, searchParams]);

  return (
    <div className="relative w-full sm:max-w-xs">
      <label htmlFor={`busca-${parametro}`} className="sr-only">
        {rotulo}
      </label>
      <input
        id={`busca-${parametro}`}
        type="search"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-16 text-sm outline-none transition focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
      />
      {pendente ? (
        <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-slate-400">
          ...
        </span>
      ) : valor ? (
        <button
          type="button"
          onClick={() => setValor("")}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          limpar
        </button>
      ) : null}
    </div>
  );
}

/** Filtro de uma escolha so, tambem sincronizado com a URL. */
export function FiltroSelecao({
  parametro,
  rotulo,
  opcoes,
}: {
  parametro: string;
  rotulo: string;
  opcoes: { valor: string; rotulo: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <div>
      <label htmlFor={`filtro-${parametro}`} className="sr-only">
        {rotulo}
      </label>
      <select
        id={`filtro-${parametro}`}
        value={searchParams.get(parametro) ?? ""}
        onChange={(e) => {
          const params = new URLSearchParams(searchParams);
          if (e.target.value) params.set(parametro, e.target.value);
          else params.delete(parametro);
          router.replace(`${pathname}?${params}`, { scroll: false });
        }}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
      >
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    </div>
  );
}
