import type { Papel } from "@/generated/prisma/enums";
import { exigirLogin } from "@/lib/auth";
import { Nav, type ItemNav } from "@/components/nav";
import { sair } from "../login/actions";

/** Cada item declara quem enxerga. Entregador so ve a propria rota. */
const MENU: (ItemNav & { papeis: Papel[] })[] = [
  { href: "/", rotulo: "Painel", papeis: ["DONO", "ESTAMPADOR", "MARKETING"] },
  { href: "/kanban", rotulo: "Producao", papeis: ["DONO", "ESTAMPADOR", "MARKETING"] },
  { href: "/pedidos", rotulo: "Pedidos", papeis: ["DONO", "ESTAMPADOR", "MARKETING"] },
  { href: "/clientes", rotulo: "Clientes", papeis: ["DONO", "MARKETING"] },
  { href: "/artes", rotulo: "Artes", papeis: ["DONO", "MARKETING", "ESTAMPADOR"] },
  { href: "/blanks", rotulo: "Pecas", papeis: ["DONO", "ESTAMPADOR"] },
  { href: "/insumos", rotulo: "Insumos", papeis: ["DONO", "ESTAMPADOR"] },
  { href: "/entregas", rotulo: "Entregas", papeis: ["DONO", "ENTREGADOR", "MARKETING"] },
  { href: "/configuracao", rotulo: "Custos", papeis: ["DONO"] },
];

const ROTULO_PAPEL: Record<Papel, string> = {
  DONO: "Dono",
  ESTAMPADOR: "Estampador",
  MARKETING: "Marketing",
  ENTREGADOR: "Entregador",
};

/**
 * Toda rota aqui dentro le o cookie de sessao antes de renderizar, entao nao
 * existe shell estatico para prerenderizar. `instant = false` declara isso ao
 * Cache Components em vez de deixar o build falhar.
 *
 * Melhoria futura: mover cada bloco de dados para dentro de <Suspense> e
 * devolver o shell instantaneo, removendo este opt-out.
 */
export const instant = false;

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const usuario = await exigirLogin();
  const itens = MENU.filter((m) => m.papeis.includes(usuario.papel));

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="flex items-center justify-between px-3 py-3 sm:px-6">
          <div className="flex items-baseline gap-3">
            <span className="font-semibold">Estamparia Araujos</span>
            <span className="hidden text-xs text-slate-500 sm:inline">
              {usuario.nome} · {ROTULO_PAPEL[usuario.papel]}
            </span>
          </div>
          <form action={sair}>
            <button
              type="submit"
              className="rounded-lg px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-100"
            >
              Sair
            </button>
          </form>
        </div>
        <Nav itens={itens} />
      </header>

      <main className="flex-1 px-3 py-6 sm:px-6">{children}</main>
    </div>
  );
}
