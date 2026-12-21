import type { ReactNode } from "react";
import { CRIATURAS, type IdCriatura } from "@/components/criaturas";

export function Titulo({
  children,
  descricao,
  acao,
}: {
  children: ReactNode;
  descricao?: string;
  acao?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">{children}</h1>
        {descricao ? (
          <p className="text-sm text-slate-500">{descricao}</p>
        ) : null}
      </div>
      {acao}
    </div>
  );
}

export function Painel({
  children,
  titulo,
}: {
  children: ReactNode;
  titulo?: string;
}) {
  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
      {titulo ? (
        <h2 className="mb-3 text-sm font-semibold text-slate-700">{titulo}</h2>
      ) : null}
      {children}
    </section>
  );
}

const CLASSE_CAMPO =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100 disabled:bg-slate-50";

export function Campo({
  rotulo,
  nome,
  dica,
  children,
  ...props
}: {
  rotulo: string;
  nome: string;
  dica?: string;
  children?: ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={nome} className="mb-1 block text-sm font-medium">
        {rotulo}
      </label>
      {children ?? <input id={nome} name={nome} className={CLASSE_CAMPO} {...props} />}
      {dica ? <p className="mt-1 text-xs text-slate-500">{dica}</p> : null}
    </div>
  );
}

export function Selecao({
  rotulo,
  nome,
  opcoes,
  dica,
  ...props
}: {
  rotulo: string;
  nome: string;
  opcoes: { valor: string; rotulo: string }[];
  dica?: string;
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Campo rotulo={rotulo} nome={nome} dica={dica}>
      <select id={nome} name={nome} className={CLASSE_CAMPO} {...props}>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    </Campo>
  );
}

export function Botao({
  children,
  variante = "primario",
  ...props
}: {
  children: ReactNode;
  variante?: "primario" | "secundario";
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const estilo =
    variante === "primario"
      ? "bg-marca-600 text-white hover:bg-marca-700"
      : "bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50";

  return (
    <button
      className={`rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-60 ${estilo}`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Estado vazio com uma das criaturas em marca d'agua. A criatura e escolhida
 * por prop, nao sorteada: sorteio em render quebraria a hidratacao.
 */
export function Vazio({
  children,
  criatura = "dragao",
}: {
  children: ReactNode;
  criatura?: IdCriatura;
}) {
  const Criatura = CRIATURAS[criatura];

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-white px-4 py-12 ring-1 ring-slate-200">
      <Criatura className="h-20 w-20 opacity-15" aria-hidden />
      <p className="max-w-sm text-center text-sm text-slate-500">{children}</p>
    </div>
  );
}

export function Alerta({
  children,
  tom = "erro",
}: {
  children: ReactNode;
  tom?: "erro" | "aviso" | "ok";
}) {
  const estilo = {
    erro: "bg-red-50 text-red-700",
    aviso: "bg-amber-50 text-amber-800",
    ok: "bg-emerald-50 text-emerald-700",
  }[tom];

  return (
    <p role="alert" className={`rounded-lg px-3 py-2 text-sm ${estilo}`}>
      {children}
    </p>
  );
}

export function Tabela({
  colunas,
  children,
}: {
  colunas: string[];
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-slate-200">
      <table className="w-full text-sm">
        <thead className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            {colunas.map((c) => (
              <th key={c} className="px-4 py-2.5 font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}
