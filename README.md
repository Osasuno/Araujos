# Estamparia Araujos

Sistema de gestão da estamparia: pedidos sob encomenda, produção em kanban,
artes, insumos, entregas e custo por peça.

Produção **sob encomenda**: não existe estoque de produto acabado. Toda peça
nasce de um pedido, e todo pedido gera uma Ordem de Produção no kanban.

## Stack

- Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind 4
- Prisma 7 + PostgreSQL (Supabase), via driver adapter `@prisma/adapter-pg`
- Supabase Auth (sessão por cookie) e Supabase Storage (arquivos de arte)
- dnd-kit no kanban

## Rodando local

```bash
cp .env.example .env.local   # preencha com os dados do seu projeto Supabase
npm install
npm run db:deploy            # aplica as migrations
npm run db:seed              # taxas de custo, equipe, peças e insumos
npm run dev
```

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | `prisma generate` + build de produção |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:migrate` | cria e aplica migration (desenvolvimento) |
| `npm run db:deploy` | aplica migrations pendentes (produção) |
| `npm run db:seed` | popula dados de partida |
| `npm run db:studio` | Prisma Studio |
| `npm run smoke` | roda a consulta de cada tela contra o banco real |
| `npm run icones` | regenera os ícones do PWA |

## Por que existe o `npm run smoke`

`next build` compila e checa tipos, mas **não executa** a consulta de uma
página dinâmica: ela só roda quando alguém logado abre a tela. Sondar as rotas
por HTTP também não resolve, porque sem sessão elas respondem 307 antes de
tocar o banco.

Esse buraco já custou um 500 em produção: o painel contava estoque com
`$queryRaw` usando `saldo_minimo`, enquanto a coluna gerada pelo Prisma é
`saldoMinimo`. Compilou, passou no typecheck, passou na sondagem HTTP, quebrou
no primeiro login.

`npm run smoke` roda a consulta de cada tela contra o banco de verdade. Rode
antes de qualquer deploy que mexa em query ou em schema.

`/api/health` verifica a conexão com o banco em produção e não expõe nada
sensível. O health check do Render aponta para `/login`, não para ele, de
propósito: uma instabilidade do banco derrubaria e reiniciaria o serviço inteiro
em vez de só degradar a leitura.

## Decisões que não são óbvias

**Duas connection strings.** `DATABASE_URL` aponta para o pooler em modo
transaction (6543), usado pelo app. `DIRECT_URL` aponta para o modo session
(5432), usado pelas migrations: o modo transaction não suporta DDL nem advisory
lock e o `prisma migrate` falha nele.

**Prisma 7 não aceita `url` no schema.** A connection string vive em
`prisma.config.ts` (migrations) e no driver adapter passado ao `PrismaClient`
(runtime). O client gerado vai para `src/generated/prisma`, fora do controle de
versão, e é regerado no build.

**`instant = false` no layout autenticado.** Com Cache Components ligado, o
Next valida se cada rota renderiza instantaneamente. Toda rota autenticada lê o
cookie de sessão antes de renderizar, então não há shell estático. O opt-out
declara isso em vez de deixar o build quebrar. Melhoria futura: mover cada
bloco de dados para dentro de `<Suspense>`.

**Sublimação é validada, não sugerida.** Sublimação só fixa em tecido com pelo
menos 50% de poliéster e em peça de cor clara. O cadastro de peça guarda
`percentualPoliester` e `corClara`, e o sistema recusa o item inválido no
pedido. Essa checagem roda no cliente (feedback imediato) e de novo no servidor
(fonte de verdade), porque Server Action é um endpoint POST público.

**Preço vem do browser, custo não.** O preço unitário é decisão comercial e
chega do formulário. O custo é sempre recalculado no servidor a partir da área
da estampa, do custo da peça e das taxas em `configuracao_custo`.

**Área da estampa com 15% de sobra.** `FATOR_APROVEITAMENTO` em
`src/lib/dominio.ts` cobre margem de corte, erro de alinhamento e reimpressão.
Sem isso o custo calculado fica abaixo do real.

**Mover o card muda o pedido.** O kanban é a fonte de verdade do andamento:
`moverCard` atualiza a etapa da OP e o status do pedido na mesma transação,
para board e lista nunca divergirem.

## Fórmula de custo

```
DTF        = peça + área×(filme + tinta + pó adesivo) + mão de obra
Sublimação = peça + área×(papel + tinta)              + mão de obra
```

Taxas ajustáveis em `/configuracao`, que mostra a conferência com uma estampa
A4 real.

## Papéis

| Papel | Acesso |
|---|---|
| DONO | tudo, incluindo taxas de custo |
| ESTAMPADOR | kanban, pedidos, artes, peças, insumos |
| MARKETING | pedidos, clientes, artes, entregas |
| ENTREGADOR | só a própria lista de entregas |

Ter conta no Supabase Auth não basta: o e-mail precisa existir e estar ativo na
tabela `usuario`, que é onde o papel mora.

## Fora do escopo, de propósito

Emissão de NF-e/NFS-e não é feita aqui. Para 60 peças/mês não compensa integrar
e manter SEFAZ. Use um emissor pronto (Bling, eNotas, Focus NFe) e guarde
número e link do PDF nos campos `nfNumero` / `nfUrl` do pedido.

Antes de emitir, confirme com o contador se a operação sai como **mercadoria**
(NF-e, vocês compram a peça e vendem pronta) ou **serviço** (NFS-e, o cliente
traz a peça). O campo `tipoNota` existe para registrar isso.

## PWA

Instalável no celular e no desktop: `manifest.webmanifest` gerado por
`src/app/manifest.ts`, ícones em `public/` e service worker em `public/sw.js`.
Atalhos de toque longo vão para Produção, Novo pedido e Entregas.

Regenerar ícones depois de mudar a cor ou o desenho:

```bash
npm run icones
```

**O service worker não guarda dado de pedido, de propósito.** Num sistema de
produção, servir tela velha do cache é pior que não abrir: o estampador
produziria com base em informação vencida. A estratégia é:

| Tipo de requisição | Comportamento |
|---|---|
| Navegação | rede primeiro; se cair, página `/offline` |
| `/_next/static` e ícones | cache primeiro (nomes versionados por hash) |
| `/auth`, `/login` | nunca interceptado, token vencido precisa falhar de verdade |
| Resto | passa direto |

`/offline`, `/sw.js` e `/manifest.webmanifest` são liberados no `proxy.ts`. Sem
isso o service worker cacheia o redirect para `/login` na instalação e o app
quebra offline.

O SW só é registrado em produção: em desenvolvimento ele atrapalha o hot reload
e mascara mudança de código.

Falta implementar notificação push (requer chaves VAPID e uma tabela de
inscrições). Instalação na tela inicial já funciona sem isso.

## Deploy

`render.yaml` é um Blueprint do Render. As cinco variáveis marcadas
`sync: false` precisam ser preenchidas no painel ou via API — nenhum segredo
fica no repositório.
