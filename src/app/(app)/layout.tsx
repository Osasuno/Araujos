import type { Papel } from "@/generated/prisma/enums";
import { exigirLogin } from "@/lib/auth";
import { Nav, type ItemNav } from "@/components/nav";
import { Marca } from "@/components/criaturas";
import { sair } from "../login/actions";

/** Cada item declara quem enxerga. Entregador so ve a propria rota. */
const MENU: (ItemNav & { papeis: Papel[] })[] = [
  { href: "/", rotulo: "Painel", papeis: ["DONO", "ESTAMPADOR", "MARKETING"] },
  { href: "/kanban", rotulo: "Produção", papeis: ["DONO", "ESTAMPADOR", "MARKETING"] },
  { href: "/pedidos", rotulo: "Pedidos", papeis: ["DONO", "ESTAMPADOR", "MARKETING"] },
  { href: "/clientes", rotulo: "Clientes", papeis: ["DONO", "MARKETING"] },
  { href: "/artes", rotulo: "Artes", papeis: ["DONO", "MARKETING", "ESTAMPADOR"] },
  { href: "/blanks", rotulo: "Peças", papeis: ["DONO", "ESTAMPADOR"] },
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
      <header className="sticky top-0 z-20 bg-[#1e1b4b]">
        <div className="flex items-center justify-between gap-3 px-3 pt-3 pb-1 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Marca className="h-8 w-8 shrink-0" aria-hidden />
            <div className="min-w-0">
              <p className="truncate font-semibold tracking-tight text-white">
                Araujos
              </p>
              <p className="truncate text-[11px] text-indigo-300">
                {usuario.nome} · {ROTULO_PAPEL[usuario.papel]}
              </p>
            </div>
          </div>

          <form action={sair}>
            <button
              type="submit"
              className="rounded-lg px-3 py-1.5 text-sm text-indigo-200 transition hover:bg-white/10 hover:text-white"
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
