import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sem conexao · Estamparia Araujos",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-sm text-center">
        <h1 className="text-xl font-semibold">Sem conexao</h1>
        <p className="mt-2 text-sm text-slate-600">
          O app precisa de internet para mostrar pedidos e producao. Dado de
          pedido nao fica salvo no aparelho de proposito: trabalhar com
          informacao vencida na oficina sai mais caro que esperar a rede voltar.
        </p>
        <p className="mt-4 text-sm text-slate-500">
          Assim que o sinal voltar, recarregue a pagina.
        </p>
      </div>
    </main>
  );
}
