"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { entrar, type EstadoLogin } from "./actions";
import { Vitrine } from "./vitrine";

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
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200 lg:grid-cols-[1.1fr_1fr]">
        <Vitrine />

        <div className="flex flex-col justify-center p-8 lg:p-10">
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
