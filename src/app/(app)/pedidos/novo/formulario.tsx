"use client";

import { useActionState, useState } from "react";
import {
  CANAIS,
  ListaItens,
  PAGAMENTOS,
  ResumoTotais,
  novaLinha,
  useCalculos,
  type ArteUI,
  type BlankUI,
  type Linha,
} from "../itens-pedido";
import type { TaxasCusto } from "@/lib/dominio";
import { Alerta, Botao, Campo, Painel, Selecao } from "@/components/ui";
import { criarPedido, type EstadoPedido } from "../actions";

export function FormularioPedido({
  clientes,
  artes,
  blanks,
  taxas,
  margemPadrao,
}: {
  clientes: { id: string; nome: string }[];
  artes: ArteUI[];
  blanks: BlankUI[];
  taxas: TaxasCusto;
  margemPadrao: number;
}) {
  const [estado, acao, pendente] = useActionState<EstadoPedido, FormData>(
    criarPedido,
    {},
  );
  const [desconto, setDesconto] = useState(0);
  const [linhas, setLinhas] = useState<Linha[]>(() => [
    novaLinha(artes, blanks),
  ]);

  const calculos = useCalculos(linhas, artes, blanks, taxas, margemPadrao);
  const temImpedimento = calculos.some((c) => c.impedimentos.length > 0);
  const semPreco = linhas.some((l) => l.precoUnit <= 0);

  return (
    <form action={acao} className="space-y-5">
      <input type="hidden" name="itens" value={JSON.stringify(linhas)} />

      <Painel titulo="Dados do pedido">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Selecao
            rotulo="Cliente"
            nome="clienteId"
            required
            opcoes={clientes.map((c) => ({ valor: c.id, rotulo: c.nome }))}
          />
          <Selecao rotulo="Canal" nome="canal" opcoes={CANAIS} />
          <Campo rotulo="Prazo de entrega" nome="prazoEntrega" type="date" />
          <Selecao
            rotulo="Forma de pagamento"
            nome="formaPagamento"
            opcoes={PAGAMENTOS}
          />
          <Campo
            rotulo="Desconto (R$)"
            nome="desconto"
            type="number"
            step="0.01"
            min="0"
            value={desconto || ""}
            onChange={(e) => setDesconto(Number(e.target.value) || 0)}
          />
          <Campo rotulo="Observacoes" nome="observacoes" maxLength={500} />
        </div>
      </Painel>

      <ListaItens
        linhas={linhas}
        setLinhas={setLinhas}
        artes={artes}
        blanks={blanks}
        calculos={calculos}
      />

      <ResumoTotais linhas={linhas} calculos={calculos} desconto={desconto} />

      {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
      {semPreco ? (
        <Alerta tom="aviso">Defina o preco unitario de todos os itens.</Alerta>
      ) : null}

      <Botao type="submit" disabled={pendente || temImpedimento || semPreco}>
        {pendente ? "Criando..." : "Confirmar pedido e enviar para producao"}
      </Botao>
    </form>
  );
}
