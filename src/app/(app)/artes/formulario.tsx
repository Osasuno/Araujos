"use client";

import { useActionState } from "react";
import { Alerta, Botao, Campo, Painel, Selecao } from "@/components/ui";
import { enviarArte, type EstadoArte } from "./actions";

export function FormularioArte({
  clientes,
}: {
  clientes: { id: string; nome: string }[];
}) {
  const [estado, acao, pendente] = useActionState<EstadoArte, FormData>(
    enviarArte,
    {},
  );

  return (
    <Painel titulo="Enviar arte">
      <form action={acao} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Nome da arte" nome="nome" required maxLength={120} />
          <Selecao
            rotulo="Cliente"
            nome="clienteId"
            dica="Deixe em branco se a arte e do catalogo da loja."
            opcoes={[
              { valor: "", rotulo: "Catalogo (sem dono)" },
              ...clientes.map((c) => ({ valor: c.id, rotulo: c.nome })),
            ]}
          />
          <Campo
            rotulo="Largura (cm)"
            nome="larguraCm"
            type="number"
            step="0.1"
            min="0.1"
            defaultValue="21"
            required
          />
          <Campo
            rotulo="Altura (cm)"
            nome="alturaCm"
            type="number"
            step="0.1"
            min="0.1"
            defaultValue="29.7"
            required
          />
        </div>

        <fieldset>
          <legend className="mb-1 text-sm font-medium">
            Técnicas compatíveis
          </legend>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="dtf" value="true" defaultChecked />
              DTF
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="sublimacao" value="true" />
              Sublimação
            </label>
          </div>
        </fieldset>

        <Campo
          rotulo="Arquivo"
          nome="arquivo"
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.svg,.pdf,.eps"
          required
          dica="PNG, JPG, WEBP, SVG, PDF ou EPS. Ate 50 MB."
        />

        <Campo rotulo="Observações" nome="observacoes" />

        {estado.erro ? <Alerta>{estado.erro}</Alerta> : null}
        {estado.ok ? <Alerta tom="ok">{estado.ok}</Alerta> : null}

        <Botao type="submit" disabled={pendente}>
          {pendente ? "Enviando..." : "Enviar arte"}
        </Botao>
      </form>
    </Painel>
  );
}
