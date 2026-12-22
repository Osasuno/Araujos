"use client";

import { useActionState, useState } from "react";
import { Alerta, Botao, Campo, Painel, Selecao } from "@/components/ui";
import { criarCliente, editarCliente, type EstadoForm } from "./actions";

export type ClienteEdicao = {
  id: string;
  nome: string;
  tipo: string;
  documento: string | null;
  telefone: string | null;
  email: string | null;
  canalOrigem: string;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  observacoes: string | null;
};

const CANAIS = [
  { valor: "WHATSAPP", rotulo: "WhatsApp" },
  { valor: "INSTAGRAM", rotulo: "Instagram" },
  { valor: "LOJA_VIRTUAL", rotulo: "Loja virtual" },
  { valor: "MARKETPLACE", rotulo: "Marketplace" },
  { valor: "ATACADO", rotulo: "Atacado / lojista" },
  { valor: "PRESENCIAL", rotulo: "Presencial" },
  { valor: "INDICACAO", rotulo: "Indicacao" },
];

export function FormularioCliente({
  cliente,
  aberto: abertoInicial = false,
}: {
  cliente?: ClienteEdicao;
  aberto?: boolean;
}) {
  const editando = Boolean(cliente);
  const [aberto, setAberto] = useState(abertoInicial || editando);
  const [estado, acao, pendente] = useActionState<EstadoForm, FormData>(
    editando ? editarCliente : criarCliente,
    {},
  );

  if (!aberto) {
    return (
      <Botao type="button" onClick={() => setAberto(true)}>
        + Novo cliente
      </Botao>
    );
  }

  return (
    <Painel titulo={editando ? "Editar cliente" : "Novo cliente"}>
      <form action={acao} className="space-y-4">
        {cliente ? <input type="hidden" name="id" value={cliente.id} /> : null}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Campo
            rotulo="Nome"
            nome="nome"
            required
            maxLength={120}
            defaultValue={cliente?.nome ?? ""}
          />
          <Selecao
            rotulo="Pessoa"
            nome="tipo"
            opcoes={[
              { valor: "PF", rotulo: "Física" },
              { valor: "PJ", rotulo: "Jurídica" },
            ]}
            defaultValue={cliente?.tipo ?? "PF"}
          />
          <Campo
            rotulo="CPF / CNPJ"
            nome="documento"
            dica="Opcional. Só numeros."
            inputMode="numeric"
            defaultValue={cliente?.documento ?? ""}
          />
          <Campo
            rotulo="Telefone"
            nome="telefone"
            inputMode="tel"
            defaultValue={cliente?.telefone ?? ""}
          />
          <Campo
            rotulo="E-mail"
            nome="email"
            type="email"
            defaultValue={cliente?.email ?? ""}
          />
          <Selecao
            rotulo="Veio por"
            nome="canalOrigem"
            opcoes={CANAIS}
            defaultValue={cliente?.canalOrigem ?? "WHATSAPP"}
          />
        </div>

        <fieldset className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <legend className="mb-1 text-sm font-medium">
            Endereço de entrega
          </legend>
          <Campo
            rotulo="CEP"
            nome="cep"
            inputMode="numeric"
            maxLength={9}
            defaultValue={cliente?.cep ?? ""}
          />
          <Campo
            rotulo="Logradouro"
            nome="logradouro"
            maxLength={160}
            defaultValue={cliente?.logradouro ?? ""}
          />
          <Campo
            rotulo="Número"
            nome="numero"
            maxLength={20}
            defaultValue={cliente?.numero ?? ""}
          />
          <Campo
            rotulo="Complemento"
            nome="complemento"
            maxLength={80}
            defaultValue={cliente?.complemento ?? ""}
          />
          <Campo
            rotulo="Bairro"
            nome="bairro"
            maxLength={80}
            defaultValue={cliente?.bairro ?? ""}
          />
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Campo
              rotulo="Cidade"
              nome="cidade"
              maxLength={80}
              defaultValue={cliente?.cidade ?? ""}
            />
            <Campo
              rotulo="UF"
              nome="uf"
              maxLength={2}
              className="w-16 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
              defaultValue={cliente?.uf ?? ""}
            />
          </div>
        </fieldset>

        <Campo
          rotulo="Observações"
          nome="observacoes"
          maxLength={500}
          defaultValue={cliente?.observacoes ?? ""}
        />

        {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
        {estado.ok ? <Alerta tom="ok">{estado.ok}</Alerta> : null}

        <div className="flex items-center gap-2">
          <Botao type="submit" disabled={pendente}>
            {pendente
              ? "Salvando..."
              : editando
                ? "Salvar cliente"
                : "Cadastrar cliente"}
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
