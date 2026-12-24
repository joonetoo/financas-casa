// Gerado no build — não editar direto (edite vite.config.js). Guarda só o
// "esqueleto" do app (telas/botões), nunca os dados: esses continuam vindo
// sempre da rede. Estratégia: tenta a rede primeiro (sempre a versão mais
// nova quando tem internet); sem internet, cai pro que já foi guardado.
const CACHE = "oink-shell-46e923bbfa";
const ARQUIVOS = [
  "./",
  "./index.html",
  "./assets/index-nK2ajp_4.js",
  "./assets/index-BwUxfZeh.css",
  "./assets/Investimentos-DTv0aRbh.js",
  "./assets/arte-2HmgH7ql.js",
  "./manifest.json",
  "./porquinho-favicon-32.png",
  "./porquinho-192.png",
  "./porquinho-512.png",
  "./porquinho-apple-180.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((chaves) =>
      Promise.all(chaves.filter((k) => k.startsWith("oink-shell-") && k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  // o carimbo da versão vai sempre direto pra rede (e não enche o cache com um "versao.json?t=" a cada conferida)
  if (url.pathname.endsWith("/versao.json")) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
        return res;
      })
      .catch(async () => {
        const doCache = await caches.match(req);
        if (doCache) return doCache;
        if (req.mode === "navigate") return caches.match("./index.html");
        return Response.error();
      })
  );
});
