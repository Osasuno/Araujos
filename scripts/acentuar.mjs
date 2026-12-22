/**
 * Acentua o texto que o usuario le.
 *
 * A primeira versao usava lista de protecao e quebrou o codigo: renomeou
 * variavel (`usuario` -> `usuário`) e a rota "/configuracao". Esta versao faz o
 * contrario: so toca onde foi explicitamente permitido.
 *
 *   - texto solto dentro de JSX (entre > e <)
 *   - valor de uma lista fechada de props/chaves: rotulo, dica, placeholder,
 *     titulo, descricao, aria-label, alt, nota, erro, ok, legend
 *   - argumento de new Error(...)
 *
 * Nome de campo, rota, className, valor de enum e identificador ficam intactos
 * porque nao estao nessa lista.
 *
 * Uso: node scripts/acentuar.mjs            (so mostra o que mudaria)
 *      node scripts/acentuar.mjs --escrever
 */
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const ESCREVER = process.argv.includes("--escrever");

const MAPA = {
  acao: "ação",
  acoes: "ações",
  alem: "além",
  aplicacao: "aplicação",
  apos: "após",
  area: "área",
  atencao: "atenção",
  automatico: "automático",
  calculo: "cálculo",
  ceramica: "cerâmica",
  codigo: "código",
  compativel: "compatível",
  compativeis: "compatíveis",
  comecar: "começar",
  conferencia: "conferência",
  configuracao: "configuração",
  confirmacao: "confirmação",
  consumivel: "consumível",
  decisao: "decisão",
  descricao: "descrição",
  disponivel: "disponível",
  disponiveis: "disponíveis",
  duvida: "dúvida",
  endereco: "endereço",
  exclusao: "exclusão",
  fisica: "física",
  historico: "histórico",
  impressao: "impressão",
  informacao: "informação",
  informacoes: "informações",
  invalida: "inválida",
  invalido: "inválido",
  invalidos: "inválidos",
  ja: "já",
  juridica: "jurídica",
  mao: "mão",
  maximo: "máximo",
  mes: "mês",
  minimo: "mínimo",
  nao: "não",
  numero: "número",
  observacao: "observação",
  observacoes: "observações",
  opcao: "opção",
  opcoes: "opções",
  orcamento: "orçamento",
  padrao: "padrão",
  peca: "peça",
  pecas: "peças",
  poliester: "poliéster",
  posicao: "posição",
  possivel: "possível",
  preco: "preço",
  precos: "preços",
  producao: "produção",
  proximo: "próximo",
  relatorio: "relatório",
  reposicao: "reposição",
  responsavel: "responsável",
  restricao: "restrição",
  sao: "são",
  saida: "saída",
  servico: "serviço",
  so: "só",
  sublimacao: "sublimação",
  tecnica: "técnica",
  tecnicas: "técnicas",
  tres: "três",
  unico: "único",
  usuario: "usuário",
  usuarios: "usuários",
  variavel: "variável",
  voce: "você",
};

/** Onde "e" quer dizer "é", e outros ajustes que o mapa de palavra nao pega. */
const FRASES = [
  [" e recalculado", " é recalculado"],
  [" e o campo", " é o campo"],
  [" e organizacao", " é organização"],
  [" e a regra", " é a regra"],
  ["Acesso restrito a equipe", "Acesso restrito à equipe"],
  ["alguem esta mexendo", "alguém está mexendo"],
  ["alguem esta tocando", "alguém está mexendo"],
  ["esta tocando agora", "está mexendo agora"],
  ["na maquina", "na máquina"],
  ["concluida", "concluída"],
  ["Sem conexao", "Sem conexão"],
  ["conexao", "conexão"],
  ["seu email", "seu e-mail"],
  ["Email", "E-mail"],
  ["sobre o custo de produção", "sobre o custo de produção"],
  ["entao", "então"],
  ["Entao", "Então"],
  ["nenhum", "nenhum"],
  ["proprio", "próprio"],
  ["propria", "própria"],
  ["aparelho de proposito", "aparelho de propósito"],
  ["de proposito", "de propósito"],
  ["esta atribuida", "está atribuída"],
  ["sessao", "sessão"],
  ["versao", "versão"],
  ["ultimos", "últimos"],
  ["Ultimos", "Últimos"],
  ["ultimo", "último"],
  ["geometrica", "geométrica"],
  ["miticas", "míticas"],
];

/** Props e chaves cujo valor e texto para o usuario. */
const PERMITIDOS = [
  "rotulo",
  "dica",
  "placeholder",
  "titulo",
  "descricao",
  "aria-label",
  "alt",
  "nota",
  "erro",
  "ok",
  "legend",
  "mensagem",
];

const PREFIXO_PERMITIDO = new RegExp(
  `(?:${PERMITIDOS.join("|")})\\s*[:=]\\s*\\{?\\s*$`,
);

function aplicar(trecho) {
  let s = trecho;
  for (const [de, para] of Object.entries(MAPA)) {
    const cap = de[0].toUpperCase() + de.slice(1);
    const paraCap = para[0].toUpperCase() + para.slice(1);
    s = s.replace(new RegExp(`\\b${de}\\b`, "g"), para);
    s = s.replace(new RegExp(`\\b${cap}\\b`, "g"), paraCap);
  }
  for (const [de, para] of FRASES) s = s.split(de).join(para);
  return s;
}

/** Aplica preservando as interpolacoes ${...} de um template literal. */
function aplicarTemplate(trecho) {
  return trecho
    .split(/(\$\{[^}]*\})/)
    .map((parte) => (parte.startsWith("${") ? parte : aplicar(parte)))
    .join("");
}

/**
 * Texto que parece prosa, nao codigo.
 *
 * A versao anterior casava entre o `>` de um generic e o `<` de outro, e
 * engolia o codigo do meio: `EtapaProducao[]` virou `EtapaProdução[]`. Barrar
 * caractere de codigo resolve, e a regra so roda em .tsx.
 */
const CARACTERE_DE_CODIGO = /[=;_|\\[\]`"'<>{}]/;

function pareceProsa(texto) {
  return (
    texto.length <= 300 &&
    /[a-zA-ZÀ-ú]/.test(texto) &&
    !CARACTERE_DE_CODIGO.test(texto)
  );
}

function transformar(codigo, ehTsx) {
  let s = codigo;

  // 1) texto solto dentro de JSX, so em .tsx e so se parecer prosa
  if (ehTsx) {
    s = s.replace(/>([^<>{}]+)</g, (todo, texto) =>
      pareceProsa(texto) ? `>${aplicar(texto)}<` : todo,
    );
  }

  // 2) string com aspas numa posicao permitida
  s = s.replace(/"(?:[^"\\\n]|\\.)*"/g, (literal, indice) => {
    const antes = s.slice(Math.max(0, indice - 60), indice);
    if (!PREFIXO_PERMITIDO.test(antes)) return literal;
    return `"${aplicar(literal.slice(1, -1))}"`;
  });

  // 3) template literal numa posicao permitida
  s = s.replace(/`(?:[^`\\]|\\.)*`/g, (literal, indice) => {
    const antes = s.slice(Math.max(0, indice - 60), indice);
    if (!PREFIXO_PERMITIDO.test(antes)) return literal;
    return `\`${aplicarTemplate(literal.slice(1, -1))}\``;
  });

  // 4) mensagem de new Error(...)
  s = s.replace(/new Error\(\s*"((?:[^"\\\n]|\\.)*)"/g, (m, msg) =>
    m.replace(`"${msg}"`, `"${aplicar(msg)}"`),
  );

  return s;
}

const arquivos = execSync(
  'find src/app src/components src/lib -name "*.tsx" -o -name "*.ts" | grep -v generated',
  { encoding: "utf8" },
)
  .split("\n")
  .filter(Boolean);

let alterados = 0;
for (const arquivo of arquivos) {
  const antes = readFileSync(arquivo, "utf8");
  const depois = transformar(antes, arquivo.endsWith(".tsx"));
  if (antes !== depois) {
    alterados++;
    if (ESCREVER) writeFileSync(arquivo, depois);
  }
}

console.log(
  `${alterados} de ${arquivos.length} arquivos ${ESCREVER ? "alterados" : "seriam alterados"}`,
);
