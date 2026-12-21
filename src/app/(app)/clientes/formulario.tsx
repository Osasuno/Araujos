"use client";

import { useActionState } from "react";
import { Alerta, Botao, Campo, Painel, Selecao } from "@/components/ui";
import { criarCliente, type EstadoForm } from "./actions";

const CANAIS = [
  { valor: "WHATSAPP", rotulo: "WhatsApp" },
  { valor: "INSTAGRAM", rotulo: "Instagram" },
  { valor: "LOJA_VIRTUAL", rotulo: "Loja virtual" },
  { valor: "MARKETPLACE", rotulo: "Marketplace" },
  { valor: "ATACADO", rotulo: "Atacado / lojista" },
  { valor: "PRESENCIAL", rotulo: "Presencial" },
  { valor: "INDICACAO", rotulo: "Indicacao" },
];

export function FormularioCliente() {
  const [estado, acao, pendente] = useActionState<EstadoForm, FormData>(
    criarCliente,
    {},
  );

  return (
    <Painel titulo="Novo cliente">
      <form action={acao} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Nome" nome="nome" required maxLength={120} />
          <Selecao
            rotulo="Pessoa"
            nome="tipo"
            opcoes={[
              { valor: "PF", rotulo: "Fisica" },
              { valor: "PJ", rotulo: "Juridica" },
            ]}
          />
          <Campo
            rotulo="CPF / CNPJ"
            nome="documento"
            dica="Opcional. So numeros."
            inputMode="numeric"
          />
          <Campo rotulo="Telefone" nome="telefone" inputMode="tel" />
          <Campo rotulo="Email" nome="email" type="email" />
          <Selecao rotulo="Veio por" nome="canalOrigem" opcoes={CANAIS} />
          <Campo rotulo="Cidade" nome="cidade" />
          <Campo rotulo="UF" nome="uf" maxLength={2} />
        </div>

        <Campo rotulo="Observacoes" nome="observacoes" />

        {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
        {estado.ok ? <Alerta tom="ok">{estado.ok}</Alerta> : null}

        <Botao type="submit" disabled={pendente}>
          {pendente ? "Salvando..." : "Cadastrar cliente"}
        </Botao>
      </form>
    </Painel>
  );
}
