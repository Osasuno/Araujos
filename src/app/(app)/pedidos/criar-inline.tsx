"use client";

import { useRef, useState, useTransition } from "react";
import { Alerta, Botao, Campo, Selecao } from "@/components/ui";
import type { ArteUI } from "./itens-pedido";
import { criarArteRapida, criarClienteRapido } from "./acoes-rapidas";

/**
 * Criacao rapida de cliente e arte sem sair do pedido.
 *
 * Nao usa <form>: estes blocos ficam dentro do formulario do pedido, e
 * formulario aninhado nao existe em HTML — o navegador fecharia o de fora e
 * salvar o cliente submeteria o pedido pela metade. Os campos sao controlados
 * e o botao monta o FormData na mao.
 *
 * Todo botao aqui e type="button" pelo mesmo motivo: sem isso, Enter no campo
 * de nome dispararia o submit do pedido.
 */

const CANAIS = [
  { valor: "WHATSAPP", rotulo: "WhatsApp" },
  { valor: "INSTAGRAM", rotulo: "Instagram" },
  { valor: "LOJA_VIRTUAL", rotulo: "Loja virtual" },
  { valor: "MARKETPLACE", rotulo: "Marketplace" },
  { valor: "ATACADO", rotulo: "Atacado / lojista" },
  { valor: "PRESENCIAL", rotulo: "Presencial" },
  { valor: "INDICACAO", rotulo: "Indicação" },
];

function Caixa({
  titulo,
  children,
  aoFechar,
}: {
  titulo: string;
  children: React.ReactNode;
  aoFechar: () => void;
}) {
  return (
    <div className="mt-2 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{titulo}</h3>
        <button
          type="button"
          onClick={aoFechar}
          className="rounded px-2 py-0.5 text-xs text-slate-500 hover:bg-slate-200"
        >
          fechar
        </button>
      </div>
      {children}
    </div>
  );
}

function Atalho({
  children,
  onClick,
}: {
  children: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-1 text-xs font-medium text-marca-700 hover:underline"
    >
      {children}
    </button>
  );
}

export function NovoClienteInline({
  aoCriar,
}: {
  aoCriar: (cliente: { id: string; nome: string }) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [canal, setCanal] = useState("WHATSAPP");

  function salvar() {
    const dados = new FormData();
    dados.set("nome", nome);
    dados.set("telefone", telefone);
    dados.set("canalOrigem", canal);

    iniciar(async () => {
      setErro(null);
      const r = await criarClienteRapido(dados);
      if (r.erro) return setErro(r.erro);
      if (r.cliente) {
        aoCriar(r.cliente);
        setNome("");
        setTelefone("");
        setAberto(false);
      }
    });
  }

  if (!aberto) {
    return <Atalho onClick={() => setAberto(true)}>+ cadastrar cliente novo</Atalho>;
  }

  return (
    <Caixa titulo="Cliente novo" aoFechar={() => setAberto(false)}>
      <div className="space-y-2.5">
        <div className="grid gap-2.5 sm:grid-cols-3">
          <Campo
            rotulo="Nome"
            nome="nome-rapido"
            maxLength={120}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <Campo
            rotulo="Telefone"
            nome="telefone-rapido"
            inputMode="tel"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />
          <Selecao
            rotulo="Veio por"
            nome="canal-rapido"
            opcoes={CANAIS}
            value={canal}
            onChange={(e) => setCanal(e.target.value)}
          />
        </div>

        {erro ? <Alerta>{erro}</Alerta> : null}

        <Botao type="button" onClick={salvar} disabled={pendente || nome.trim().length < 2}>
          {pendente ? "Salvando..." : "Salvar e usar neste pedido"}
        </Botao>
        <p className="text-xs text-slate-500">
          Documento e endereço podem ser completados depois em Clientes.
        </p>
      </div>
    </Caixa>
  );
}

export function NovaArteInline({ aoCriar }: { aoCriar: (arte: ArteUI) => void }) {
  const [aberto, setAberto] = useState(false);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [largura, setLargura] = useState("21");
  const [altura, setAltura] = useState("29.7");
  const [dtf, setDtf] = useState(true);
  const [sublimacao, setSublimacao] = useState(false);
  const arquivoRef = useRef<HTMLInputElement>(null);

  function salvar() {
    const arquivo = arquivoRef.current?.files?.[0];
    if (!arquivo) return setErro("Selecione o arquivo da arte.");

    const dados = new FormData();
    dados.set("nome", nome);
    dados.set("larguraCm", largura);
    dados.set("alturaCm", altura);
    if (dtf) dados.set("dtf", "true");
    if (sublimacao) dados.set("sublimacao", "true");
    dados.set("arquivo", arquivo);

    iniciar(async () => {
      setErro(null);
      const r = await criarArteRapida(dados);
      if (r.erro) return setErro(r.erro);
      if (r.arte) {
        aoCriar(r.arte);
        setNome("");
        if (arquivoRef.current) arquivoRef.current.value = "";
        setAberto(false);
      }
    });
  }

  if (!aberto) {
    return <Atalho onClick={() => setAberto(true)}>+ enviar arte nova</Atalho>;
  }

  return (
    <Caixa titulo="Arte nova" aoFechar={() => setAberto(false)}>
      <div className="space-y-2.5">
        <div className="grid gap-2.5 sm:grid-cols-3">
          <Campo
            rotulo="Nome da arte"
            nome="arte-nome-rapido"
            maxLength={120}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <Campo
            rotulo="Largura (cm)"
            nome="arte-larg-rapido"
            type="number"
            step="0.1"
            min="0.1"
            value={largura}
            onChange={(e) => setLargura(e.target.value)}
          />
          <Campo
            rotulo="Altura (cm)"
            nome="arte-alt-rapido"
            type="number"
            step="0.1"
            min="0.1"
            value={altura}
            onChange={(e) => setAltura(e.target.value)}
          />
        </div>

        <fieldset>
          <legend className="mb-1 text-sm font-medium">
            Técnicas compatíveis
          </legend>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={dtf}
                onChange={(e) => setDtf(e.target.checked)}
              />
              DTF
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={sublimacao}
                onChange={(e) => setSublimacao(e.target.checked)}
              />
              Sublimação
            </label>
          </div>
        </fieldset>

        <div>
          <label
            htmlFor="arte-arquivo-rapido"
            className="mb-1 block text-sm font-medium"
          >
            Arquivo
          </label>
          <input
            id="arte-arquivo-rapido"
            ref={arquivoRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.svg,.pdf,.eps"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <p className="mt-1 text-xs text-slate-500">
            PNG, JPG, WEBP, SVG, PDF ou EPS. Até 50 MB.
          </p>
        </div>

        {erro ? <Alerta>{erro}</Alerta> : null}

        <Botao
          type="button"
          onClick={salvar}
          disabled={pendente || nome.trim().length < 2 || (!dtf && !sublimacao)}
        >
          {pendente ? "Enviando..." : "Enviar e usar neste pedido"}
        </Botao>
        <p className="text-xs text-slate-500">
          Entra como rascunho. O pedido fica em “Aguardando arte” até você
          aprovar em Artes.
        </p>
      </div>
    </Caixa>
  );
}
