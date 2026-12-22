"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { entrar, type EstadoLogin } from "./actions";
import { CampoCriaturas } from "./campo-criaturas";

const SERVICOS = [
  { nome: "Camisetas e moletons", tecnica: "DTF" },
  { nome: "Canecas, almofadas e azulejos", tecnica: "Sublimacao" },
  { nome: "Uniformes e times", tecnica: "DTF" },
  { nome: "Brindes e acao promocional", tecnica: "Sublimacao" },
];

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
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 outline-none transition focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
        />
      </div>

      <div>
        <label htmlFor="senha" className="mb-1.5 block text-sm font-medium">
          Senha
        </label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 outline-none transition focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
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
        className="w-full rounded-lg bg-marca-600 px-4 py-3 font-medium text-white transition hover:bg-marca-700 disabled:opacity-60"
      >
        {pendente ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#120d30]">
      <CampoCriaturas />

      <div className="relative flex min-h-screen flex-col lg:grid lg:grid-cols-[1fr_minmax(400px,34%)]">
        {/* Arte aparece atras deste bloco: sem fundo proprio, so texto claro */}
        <section className="flex min-h-[34vh] flex-col justify-between gap-8 p-6 sm:p-10 lg:min-h-0 lg:p-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-indigo-300">
              Estamparia
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Araujos
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-indigo-200 sm:text-base">
              DTF e sublimação sob encomenda, a partir de uma peça.
            </p>
          </div>

          <ul className="hidden gap-x-8 gap-y-2.5 lg:grid lg:grid-cols-2">
            {SERVICOS.map((s) => (
              <li key={s.nome} className="flex items-baseline gap-2.5">
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-300"
                />
                <span className="text-sm text-indigo-100">
                  {s.nome}
                  <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    {s.tecnica}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Painel do formulario: altura cheia na coluna da direita */}
        <section className="flex flex-1 flex-col justify-center bg-white px-6 py-10 shadow-2xl sm:px-10 lg:flex-none lg:px-14">
          <div className="mx-auto w-full max-w-sm">
            <h2 className="text-2xl font-semibold">Entrar</h2>
            <p className="mt-1.5 mb-7 text-sm text-slate-500">
              Acesso restrito à equipe. O que você enxerga depende do seu papel.
            </p>

            <Suspense fallback={null}>
              <Formulario />
            </Suspense>

            <p className="mt-7 text-xs text-slate-400">
              Perdeu o acesso? Fale com um dos donos para reativar seu e-mail.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
