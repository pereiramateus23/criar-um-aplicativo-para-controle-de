// Nome do cache para armazenar os ativos do aplicativo.
const CACHE_NAME = "fluxoclaro-v2";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon.svg"
];
// Instala o service worker e pré-carrega os ativos do aplicativo no cache.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_ASSETS))
  );
  self.skipWaiting();
});
// Ativa o service worker e remove caches antigos que não correspondem ao nome do cache atual.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});
// Intercepta as requisições de rede e responde com o recurso em cache se disponível, ou faz a requisição normalmente e armazena no cache. Se a requisição falhar (por exemplo, se o usuário estiver offline), responde com o arquivo index.html do cache para permitir que o aplicativo continue funcionando.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).catch(() => caches.match("./index.html"));
    })
  );
});
