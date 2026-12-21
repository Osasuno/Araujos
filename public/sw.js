/*
 * Service worker da Estamparia Araujos.
 *
 * Decisao deliberada: NAO cacheamos HTML autenticado nem resposta de dados.
 * Num sistema de pedidos, servir tela velha do cache e pior que nao abrir:
 * o estampador produziria com base em dado vencido. Entao:
 *
 *   - navegacao  -> rede primeiro; se a rede falhar, pagina /offline
 *   - estatico   -> cache primeiro (arquivos do /_next/static sao versionados
 *                   por hash, entao nunca ficam velhos)
 *   - resto      -> passa direto
 */

const VERSAO = "v1";
const CACHE_ESTATICO = `araujos-estatico-${VERSAO}`;
const CACHE_SHELL = `araujos-shell-${VERSAO}`;
const PAGINA_OFFLINE = "/offline";

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches
      .open(CACHE_SHELL)
      .then((cache) => cache.addAll([PAGINA_OFFLINE, "/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) =>
        Promise.all(
          nomes
            .filter((n) => !n.endsWith(VERSAO))
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  const { request } = evento;

  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Nunca interceptar autenticacao: token vencido tem que falhar de verdade.
  if (url.pathname.startsWith("/auth") || url.pathname === "/login") return;

  if (request.mode === "navigate") {
    evento.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_SHELL);
        return (
          (await cache.match(PAGINA_OFFLINE)) ??
          new Response("Sem conexao.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          })
        );
      }),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/icon")) {
    evento.respondWith(
      caches.open(CACHE_ESTATICO).then(async (cache) => {
        const guardado = await cache.match(request);
        if (guardado) return guardado;

        const resposta = await fetch(request);
        if (resposta.ok) cache.put(request, resposta.clone());
        return resposta;
      }),
    );
  }
});
