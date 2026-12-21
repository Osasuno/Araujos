"use client";

import { useActionState, useState } from "react";
import { Alerta, Botao, Campo, Painel, Selecao } from "@/components/ui";
import { criarInsumo, editarInsumo, type EstadoInsumo } from "./actions";

export type InsumoEdicao = {
  id: string;
  nome: string;
  tipo: string;
  unidade: string;
  custoUnit: number;
  saldo: number;
  saldoMinimo: number;
  fornecedor: string | null;
};

const TIPOS = [
  { valor: "FILME_DTF", rotulo: "Filme DTF" },
  { valor: "PO_ADESIVO", rotulo: "Po adesivo" },
  { valor: "PAPEL_SUBLIMATICO", rotulo: "Papel sublimatico" },
  { valor: "TINTA", rotulo: "Tinta" },
  { valor: "EMBALAGEM", rotulo: "Embalagem" },
  { valor: "OUTRO", rotulo: "Outro" },
];

const UNIDADES = [
  { valor: "cm2", rotulo: "cm² (filme, papel)" },
  { valor: "ml", rotulo: "ml (tinta)" },
  { valor: "g", rotulo: "g (po)" },
  { valor: "un", rotulo: "un (embalagem)" },
];

export function FormularioInsumo({
  insumo,
  aberto: abertoInicial = false,
}: {
  insumo?: InsumoEdicao;
  aberto?: boolean;
}) {
  const editando = Boolean(insumo);
  const [aberto, setAberto] = useState(abertoInicial || editando);
  const [estado, acao, pendente] = useActionState<EstadoInsumo, FormData>(
    editando ? editarInsumo : criarInsumo,
    {},
  );

  if (!aberto) {
    return (
      <Botao type="button" onClick={() => setAberto(true)}>
        + Novo insumo
      </Botao>
    );
  }

  return (
    <Painel titulo={editando ? "Editar insumo" : "Novo insumo"}>
      <form action={acao} className="space-y-3">
        {insumo ? <input type="hidden" name="id" value={insumo.id} /> : null}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Campo
            rotulo="Nome"
            nome="nome"
            required
            maxLength={120}
            defaultValue={insumo?.nome ?? ""}
          />
          <Selecao
            rotulo="Tipo"
            nome="tipo"
            opcoes={TIPOS}
            defaultValue={insumo?.tipo ?? "FILME_DTF"}
          />
          <Selecao
            rotulo="Unidade"
            nome="unidade"
            opcoes={UNIDADES}
            defaultValue={insumo?.unidade ?? "cm2"}
            dica="Como voce controla o saldo"
          />
          <Campo
            rotulo="Custo por unidade (R$)"
            nome="custoUnit"
            type="number"
            step="0.000001"
            min="0"
            required
            defaultValue={insumo ? String(insumo.custoUnit) : ""}
            dica="Preco do rolo dividido pela area total"
          />
          <Campo
            rotulo="Saldo atual"
            nome="saldo"
            type="number"
            step="0.001"
            min="0"
            required
            defaultValue={String(insumo?.saldo ?? 0)}
          />
          <Campo
            rotulo="Saldo minimo"
            nome="saldoMinimo"
            type="number"
            step="0.001"
            min="0"
            required
            defaultValue={String(insumo?.saldoMinimo ?? 0)}
            dica="Abaixo disso o painel avisa"
          />
          <Campo
            rotulo="Fornecedor"
            nome="fornecedor"
            maxLength={120}
            defaultValue={insumo?.fornecedor ?? ""}
          />
        </div>

        {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
        {estado.ok ? <Alerta tom="ok">{estado.ok}</Alerta> : null}

        <div className="flex items-center gap-2">
          <Botao type="submit" disabled={pendente}>
            {pendente ? "Salvando..." : editando ? "Salvar insumo" : "Cadastrar insumo"}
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
