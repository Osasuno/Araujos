"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type ItemNav = { href: string; rotulo: string };

export function Nav({ itens }: { itens: ItemNav[] }) {
  const pathname = usePathname();

  return (
    <nav className="rolagem-suave flex gap-1 overflow-x-auto px-3 pb-2 sm:px-6">
      {itens.map((item) => {
        const ativo =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={ativo ? "page" : undefined}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              ativo
                ? "bg-marca-50 text-marca-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {item.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
