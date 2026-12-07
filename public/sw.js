// Service worker do app GetFesta (PWA).
// - Páginas (HTML): sempre da internet. Nada de página logada guardada no
//   aparelho; sem conexão, mostra /offline.
// - Arquivos estáticos versionados (_next/static, ícones): guardados e
//   servidos do aparelho - a URL muda quando o conteúdo muda.
// - Fotos do site (banner, capas do blog, imagens otimizadas): guardadas no
//   aparelho (até 80) e servidas na hora; a próxima visita já abre mais leve.
// - Notificações push: mostra e, ao tocar, abre a página certa.
const CACHE = "getfesta-v3";
const CACHE_IMG = "getfesta-img-v1";
const MAX_IMG = 80;
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([new Request(OFFLINE_URL, { credentials: "omit" }), "/icons/icon-192.png"]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== CACHE_IMG).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      })
    );
    return;
  }

  const ehFotoEstatica =
    url.pathname === "/_next/image" ||
    url.pathname.startsWith("/blog/") && /\.(webp|jpg|png)$/.test(url.pathname) ||
    /^\/(hero-festa|hero-festa-mobile|banner_calculadora)\.webp$/.test(url.pathname);
  if (ehFotoEstatica) {
    event.respondWith(
      caches.open(CACHE_IMG).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          cache.put(request, response.clone());
          cache.keys().then((chaves) => {
            if (chaves.length > MAX_IMG) cache.delete(chaves[0]);
          });
        }
        return response;
      })
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) || Response.error())
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "GetFesta";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      tag: data.tag || undefined,
      renotify: Boolean(data.tag),
      data: { url: data.url || "/" },
      lang: "pt-BR",
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destino = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
      for (const j of janelas) {
        if (new URL(j.url).origin === self.location.origin && "focus" in j) {
          return j.focus().then((f) => (f && "navigate" in f ? f.navigate(destino) : undefined));
        }
      }
      return self.clients.openWindow(destino);
    })
  );
});
