"use client";

import { useActionState, useState } from "react";
import type { TaxasCusto } from "@/lib/dominio";
import { Alerta, Botao, Campo, Painel, Selecao } from "@/components/ui";
import {
  CANAIS,
  ListaItens,
  PAGAMENTOS,
  ResumoTotais,
  useCalculos,
  type ArteUI,
  type BlankUI,
  type Linha,
} from "../itens-pedido";
import {
  editarItensPedido,
  editarPedido,
  type EstadoPedido,
} from "../actions";

export type DadosPedido = {
  id: string;
  canal: string;
  prazoEntrega: string | null;
  formaPagamento: string | null;
  pago: boolean;
  desconto: number;
  tipoNota: string | null;
  nfNumero: string | null;
  nfUrl: string | null;
  observacoes: string | null;
};

function paraInputDate(iso: string | null) {
  return iso ? iso.slice(0, 10) : "";
}

export function EditorDados({ pedido }: { pedido: DadosPedido }) {
  const [estado, acao, pendente] = useActionState<EstadoPedido, FormData>(
    editarPedido,
    {},
  );

  return (
    <Painel titulo="Dados, pagamento e nota">
      <form action={acao} className="space-y-3">
        <input type="hidden" name="id" value={pedido.id} />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Selecao
            rotulo="Canal"
            nome="canal"
            opcoes={CANAIS}
            defaultValue={pedido.canal}
          />
          <Campo
            rotulo="Prazo de entrega"
            nome="prazoEntrega"
            type="date"
            defaultValue={paraInputDate(pedido.prazoEntrega)}
          />
          <Selecao
            rotulo="Forma de pagamento"
            nome="formaPagamento"
            opcoes={PAGAMENTOS}
            defaultValue={pedido.formaPagamento ?? "PIX"}
          />
          <Selecao
            rotulo="Pago?"
            nome="pago"
            opcoes={[
              { valor: "false", rotulo: "Em aberto" },
              { valor: "true", rotulo: "Pago" },
            ]}
            defaultValue={String(pedido.pago)}
          />
          <Campo
            rotulo="Desconto (R$)"
            nome="desconto"
            type="number"
            step="0.01"
            min="0"
            defaultValue={String(pedido.desconto)}
          />
          <Selecao
            rotulo="Tipo de nota"
            nome="tipoNota"
            dica="Confirme com o contador qual se aplica"
            opcoes={[
              { valor: "", rotulo: "Sem nota" },
              { valor: "NFE", rotulo: "NF-e (mercadoria)" },
              { valor: "NFSE", rotulo: "NFS-e (servico)" },
            ]}
            defaultValue={pedido.tipoNota ?? ""}
          />
          <Campo
            rotulo="Numero da nota"
            nome="nfNumero"
            maxLength={40}
            defaultValue={pedido.nfNumero ?? ""}
          />
          <Campo
            rotulo="Link do PDF da nota"
            nome="nfUrl"
            type="url"
            defaultValue={pedido.nfUrl ?? ""}
            dica="Emitida fora do sistema, so o link fica aqui"
          />
          <Campo
            rotulo="Observacoes"
            nome="observacoes"
            maxLength={500}
            defaultValue={pedido.observacoes ?? ""}
          />
        </div>

        {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
        {estado.ok ? <Alerta tom="ok">{estado.ok}</Alerta> : null}

        <Botao type="submit" disabled={pendente}>
          {pendente ? "Salvando..." : "Salvar dados"}
        </Botao>
      </form>
    </Painel>
  );
}

export function EditorItens({
  pedidoId,
  linhasIniciais,
  descontoInicial,
  artes,
  blanks,
  taxas,
  margemPadrao,
}: {
  pedidoId: string;
  linhasIniciais: Linha[];
  descontoInicial: number;
  artes: ArteUI[];
  blanks: BlankUI[];
  taxas: TaxasCusto;
  margemPadrao: number;
}) {
  const [estado, acao, pendente] = useActionState<EstadoPedido, FormData>(
    editarItensPedido,
    {},
  );
  const [linhas, setLinhas] = useState<Linha[]>(linhasIniciais);
  const [desconto, setDesconto] = useState(descontoInicial);

  const calculos = useCalculos(linhas, artes, blanks, taxas, margemPadrao);
  const temImpedimento = calculos.some((c) => c.impedimentos.length > 0);
  const semPreco = linhas.some((l) => l.precoUnit <= 0);

  return (
    <form action={acao} className="space-y-4">
      <input type="hidden" name="id" value={pedidoId} />
      <input type="hidden" name="itens" value={JSON.stringify(linhas)} />
      <input type="hidden" name="desconto" value={desconto} />

      <ListaItens
        linhas={linhas}
        setLinhas={setLinhas}
        artes={artes}
        blanks={blanks}
        calculos={calculos}
      />

      <Painel titulo="Desconto">
        <Campo
          rotulo="Desconto (R$)"
          nome="descontoVisivel"
          type="number"
          step="0.01"
          min="0"
          value={desconto || ""}
          onChange={(e) => setDesconto(Number(e.target.value) || 0)}
        />
      </Painel>

      <ResumoTotais linhas={linhas} calculos={calculos} desconto={desconto} />

      {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
      {estado.ok ? <Alerta tom="ok">{estado.ok}</Alerta> : null}
      {semPreco ? (
        <Alerta tom="aviso">Defina o preco unitario de todos os itens.</Alerta>
      ) : null}

      <Botao type="submit" disabled={pendente || temImpedimento || semPreco}>
        {pendente ? "Salvando..." : "Salvar itens e recalcular custo"}
      </Botao>
    </form>
  );
}
