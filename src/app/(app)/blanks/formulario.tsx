"use client";

import { useActionState, useState } from "react";
import { MIN_POLIESTER_SUBLIMACAO } from "@/lib/dominio";
import { Alerta, Botao, Campo, Painel, Selecao } from "@/components/ui";
import {
  criarBlank,
  editarBlank,
  type EstadoBlank,
} from "./actions";

export type BlankEdicao = {
  id: string;
  modelo: string;
  composicao: string;
  percentualPoliester: number;
  cor: string;
  corClara: boolean;
  tamanho: string;
  custoUnit: number;
  fornecedor: string | null;
  qtdEstoque: number;
  estoqueMinimo: number;
};

/**
 * Serve para criar e para editar. A diferenca e so a action e os valores
 * iniciais, entao manter um formulario so evita os dois desencontrarem.
 */
export function FormularioBlank({
  blank,
  aberto: abertoInicial = false,
}: {
  blank?: BlankEdicao;
  aberto?: boolean;
}) {
  const editando = Boolean(blank);
  const [aberto, setAberto] = useState(abertoInicial || editando);
  const [estado, acao, pendente] = useActionState<EstadoBlank, FormData>(
    editando ? editarBlank : criarBlank,
    {},
  );

  // Espelha a regra do servidor para o usuario ver antes de salvar.
  const [poliester, setPoliester] = useState(blank?.percentualPoliester ?? 0);
  const [clara, setClara] = useState(blank?.corClara ?? true);
  const sublima = poliester >= MIN_POLIESTER_SUBLIMACAO && clara;

  if (!aberto) {
    return (
      <Botao type="button" onClick={() => setAberto(true)}>
        + Nova peça
      </Botao>
    );
  }

  return (
    <Painel titulo={editando ? "Editar peca" : "Nova peca"}>
      <form action={acao} className="space-y-3">
        {blank ? <input type="hidden" name="id" value={blank.id} /> : null}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Campo
            rotulo="Modelo"
            nome="modelo"
            required
            maxLength={120}
            defaultValue={blank?.modelo ?? ""}
            dica="Ex.: Caneca Cerâmica 325ml, Almofada 40x40"
          />
          <Campo
            rotulo="Composicao"
            nome="composicao"
            required
            maxLength={120}
            defaultValue={blank?.composicao ?? ""}
            dica="Ex.: 100% poliéster, 50/50"
          />
          <Campo
            rotulo="Poliéster (%)"
            nome="percentualPoliester"
            type="number"
            min="0"
            max="100"
            required
            value={poliester}
            onChange={(e) => setPoliester(Number(e.target.value) || 0)}
          />
          <Campo
            rotulo="Cor"
            nome="cor"
            required
            maxLength={60}
            defaultValue={blank?.cor ?? ""}
          />
          <Selecao
            rotulo="Tom da cor"
            nome="corClara"
            opcoes={[
              { valor: "true", rotulo: "Clara" },
              { valor: "false", rotulo: "Escura" },
            ]}
            value={String(clara)}
            onChange={(e) => setClara(e.target.value === "true")}
          />
          <Campo
            rotulo="Tamanho"
            nome="tamanho"
            required
            maxLength={20}
            defaultValue={blank?.tamanho ?? ""}
            dica='Use "Unico" quando nao houver grade'
          />
          <Campo
            rotulo="Custo da peça (R$)"
            nome="custoUnit"
            type="number"
            step="0.01"
            min="0"
            required
            defaultValue={blank ? String(blank.custoUnit) : ""}
          />
          <Campo
            rotulo="Fornecedor"
            nome="fornecedor"
            maxLength={120}
            defaultValue={blank?.fornecedor ?? ""}
          />
          <Campo
            rotulo="Estoque atual"
            nome="qtdEstoque"
            type="number"
            min="0"
            required
            defaultValue={String(blank?.qtdEstoque ?? 0)}
          />
          <Campo
            rotulo="Estoque mínimo"
            nome="estoqueMinimo"
            type="number"
            min="0"
            required
            defaultValue={String(blank?.estoqueMinimo ?? 0)}
            dica="Abaixo disso o painel avisa"
          />
        </div>

        <Alerta tom={sublima ? "ok" : "aviso"}>
          {sublima
            ? `Aceita sublimacao e DTF: ${poliester}% de poliester em peca clara.`
            : `So aceita DTF. Sublimacao exige no minimo ${MIN_POLIESTER_SUBLIMACAO}% de poliester${clara ? "" : " e peca de cor clara"}.`}
        </Alerta>

        {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
        {estado.ok ? <Alerta tom="ok">{estado.ok}</Alerta> : null}

        <div className="flex items-center gap-2">
          <Botao type="submit" disabled={pendente}>
            {pendente ? "Salvando..." : editando ? "Salvar peca" : "Cadastrar peca"}
          </Botao>
          {!editando ? (
            <Botao
              type="button"
              variante="secundario"
              onClick={() => setAberto(false)}
            >
              Cancelar
            </Botao>
          ) : null}
        </div>
      </form>
    </Painel>
  );
}
