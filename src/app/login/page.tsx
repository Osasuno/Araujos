"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { entrar, type EstadoLogin } from "./actions";

const SERVICOS = [
  {
    titulo: "Camisetas e moletons",
    tecnica: "DTF",
    detalhe:
      "Qualquer tecido e qualquer cor, inclusive peca escura. Sem limite de cor na arte.",
  },
  {
    titulo: "Canecas, almofadas e azulejos",
    tecnica: "Sublimacao",
    detalhe:
      "Superficie com revestimento poliester. Estampa entra na fibra, nao descasca.",
  },
  {
    titulo: "Uniformes e times",
    tecnica: "DTF",
    detalhe: "Numeracao e nome por peca, do P ao GG, na mesma encomenda.",
  },
  {
    titulo: "Brindes e acao promocional",
    tecnica: "Sublimacao",
    detalhe: "Tiragem pequena, sem pedido minimo alto.",
  },
];

function Vitrine() {
  return (
    <div className="flex flex-col justify-between gap-8 bg-marca-700 p-8 text-white lg:p-12">
      <div>
        <p className="text-sm font-medium text-marca-100">Estamparia</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Araujos</h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-marca-100">
          Producao sob encomenda em DTF e sublimacao. Cada peca nasce de um
          pedido, passa pela fila da oficina e sai com prazo registrado.
        </p>
      </div>

      <ul className="space-y-4">
        {SERVICOS.map((s) => (
          <li key={s.titulo} className="flex gap-3">
            <span
              aria-hidden
              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-marca-100"
            />
            <div>
              <p className="text-sm font-medium">
                {s.titulo}
                <span className="ml-2 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                  {s.tecnica}
                </span>
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-marca-100">
                {s.detalhe}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <p className="text-xs text-marca-100">
        Orcamento e prazo pelo WhatsApp. Este painel e de uso interno da equipe.
      </p>
    </div>
  );
}

function Formulario() {
  const params = useSearchParams();
  const proximo = params.get("proximo") ?? "/";
  const [estado, acao, pendente] = useActionState<EstadoLogin, FormData>(
    entrar,
    {},
  );

  return (
    <form action={acao} className="space-y-4">
      <input type="hidden" name="proximo" value={proximo} />

      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
        />
      </div>

      <div>
        <label htmlFor="senha" className="mb-1 block text-sm font-medium">
          Senha
        </label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
        />
      </div>

      {estado.erro ? (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {estado.erro}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pendente}
        className="w-full rounded-lg bg-marca-600 px-4 py-2.5 font-medium text-white transition hover:bg-marca-700 disabled:opacity-60"
      >
        {pendente ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 lg:grid-cols-2">
        <Vitrine />

        <div className="flex flex-col justify-center p-8 lg:p-12">
          <h2 className="text-xl font-semibold">Entrar</h2>
          <p className="mt-1 mb-6 text-sm text-slate-500">
            Acesso restrito a equipe. O que voce enxerga depende do seu papel.
          </p>

          <Suspense fallback={null}>
            <Formulario />
          </Suspense>

          <p className="mt-6 text-xs text-slate-400">
            Perdeu o acesso? Fale com um dos donos para reativar seu email.
          </p>
        </div>
      </div>
    </main>
  );
}
