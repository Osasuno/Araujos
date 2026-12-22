"use client";

import { useActionState, useCallback, useState } from "react";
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
import { NovaArteInline, NovoClienteInline } from "../criar-inline";

type Cliente = { id: string; nome: string };

export function FormularioPedido({
  clientes: clientesIniciais,
  artes: artesIniciais,
  blanks,
  taxas,
  margemPadrao,
}: {
  clientes: Cliente[];
  artes: ArteUI[];
  blanks: BlankUI[];
  taxas: TaxasCusto;
  margemPadrao: number;
}) {
  const [estado, acao, pendente] = useActionState<EstadoPedido, FormData>(
    criarPedido,
    {},
  );

  // Cliente e arte podem nascer aqui dentro. As listas viram estado local para
  // o recem-criado entrar e ja ser selecionado, sem recarregar a pagina e
  // perder os itens que estavam sendo montados.
  const [clientes, setClientes] = useState(clientesIniciais);
  const [artes, setArtes] = useState(artesIniciais);
  const [clienteId, setClienteId] = useState(clientesIniciais[0]?.id ?? "");

  const [desconto, setDesconto] = useState(0);
  const [linhas, setLinhas] = useState<Linha[]>(() => [
    novaLinha(artesIniciais, blanks),
  ]);

  const aoCriarCliente = useCallback((cliente: Cliente) => {
    setClientes((atual) => [...atual, cliente]);
    setClienteId(cliente.id);
  }, []);

  const aoCriarArte = useCallback((arte: ArteUI) => {
    setArtes((atual) => [...atual, arte]);
    // Aplica na linha que ainda nao tem arte, ou na ultima
    setLinhas((atual) => {
      if (atual.length === 0) return atual;
      const alvo = atual.findIndex((l) => !l.arteId) ;
      const indice = alvo >= 0 ? alvo : atual.length - 1;
      return atual.map((l, i) =>
        i === indice
          ? {
              ...l,
              arteId: arte.id,
              tecnica: arte.tecnicas[0] ?? l.tecnica,
              larguraEstampaCm: arte.larguraCm,
              alturaEstampaCm: arte.alturaCm,
            }
          : l,
      );
    });
  }, []);

  const calculos = useCalculos(linhas, artes, blanks, taxas, margemPadrao);
  const temImpedimento = calculos.some((c) => c.impedimentos.length > 0);
  const semPreco = linhas.some((l) => l.precoUnit <= 0);
  const semArte = artes.length === 0;

  return (
    <form action={acao} className="space-y-5">
      <input type="hidden" name="itens" value={JSON.stringify(linhas)} />
      <input type="hidden" name="clienteId" value={clienteId} />

      <Painel titulo="Dados do pedido">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Selecao
              rotulo="Cliente"
              nome="cliente-visivel"
              value={clienteId}
              onChange={(e) => setClienteId(e.target.value)}
              opcoes={[
                ...(clientes.length === 0
                  ? [{ valor: "", rotulo: "Nenhum cliente cadastrado" }]
                  : []),
                ...clientes.map((c) => ({ valor: c.id, rotulo: c.nome })),
              ]}
            />
            <NovoClienteInline aoCriar={aoCriarCliente} />
          </div>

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
          <Campo rotulo="Observações" nome="observacoes" maxLength={500} />
        </div>
      </Painel>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Itens</h2>
          <NovaArteInline aoCriar={aoCriarArte} />
        </div>

        {semArte ? (
          <Alerta tom="aviso">
            Nenhuma arte cadastrada. Use “enviar arte nova” acima para subir a
            primeira sem sair desta tela.
          </Alerta>
        ) : (
          <ListaItens
            linhas={linhas}
            setLinhas={setLinhas}
            artes={artes}
            blanks={blanks}
            calculos={calculos}
          />
        )}
      </div>

      <ResumoTotais linhas={linhas} calculos={calculos} desconto={desconto} />

      {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
      {!clienteId ? (
        <Alerta tom="aviso">Selecione ou cadastre o cliente.</Alerta>
      ) : null}
      {!semArte && semPreco ? (
        <Alerta tom="aviso">Defina o preço unitário de todos os itens.</Alerta>
      ) : null}

      <Botao
        type="submit"
        disabled={
          pendente || temImpedimento || semPreco || semArte || !clienteId
        }
      >
        {pendente ? "Criando..." : "Confirmar pedido e enviar para produção"}
      </Botao>
    </form>
  );
}
