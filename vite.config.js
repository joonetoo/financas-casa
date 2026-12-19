import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "fs";
import path from "path";
import crypto from "crypto";

// `vite build --mode beta` gera a versão de teste: outro nome no ícone e na
// aba do navegador, pra nunca confundir com o app de verdade.
function nomeBeta(mode) {
  return {
    name: "nome-beta",
    transformIndexHtml(html) {
      return mode === "beta" ? html.replace(/<title>.*?<\/title>/, "<title>Oink BETA</title>") : html;
    },
    closeBundle() {
      if (mode !== "beta") return;
      const p = path.resolve("dist/manifest.json");
      if (!fs.existsSync(p)) return;
      const m = JSON.parse(fs.readFileSync(p, "utf8"));
      m.name = "Oink BETA";
      m.short_name = "Oink BETA";
      m.description = "Versão de teste do Oink";
      fs.writeFileSync(p, JSON.stringify(m, null, 2));
    },
  };
}

// Nível 1 do offline: depois do build, monta o `sw.js` com a lista exata dos
// arquivos desta versão (os nomes têm hash, então mudam a cada build) e um
// nome de cache com um hash desses nomes, pra versão nova nunca ficar presa
// atrás de uma velha. Só guarda o "esqueleto" do app — nunca dados.
function gerarServiceWorker() {
  return {
    name: "gerar-service-worker",
    closeBundle() {
      if (process.env.VITEST) return; // rodando os testes: não mexe no dist
      const dist = path.resolve("dist");
      const indexPath = path.join(dist, "index.html");
      if (!fs.existsSync(indexPath)) return;
      const html = fs.readFileSync(indexPath, "utf8");
      const achados = new Set();
      for (const m of html.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) achados.add(m[1]);
      // tudo o que o build pôs em assets/ (pedaços carregados depois, imagens do porquinho): sem internet a tela precisa deles
      const pastaAssets = path.join(dist, "assets");
      if (fs.existsSync(pastaAssets)) for (const f of fs.readdirSync(pastaAssets).sort()) achados.add(`./assets/${f}`);
      ["./manifest.json", "./porquinho-favicon-32.png", "./porquinho-192.png", "./porquinho-512.png", "./porquinho-apple-180.png"].forEach((f) => {
        if (fs.existsSync(path.join(dist, f.slice(2)))) achados.add(f);
      });
      const lista = ["./", "./index.html", ...achados];
      const hash = crypto.createHash("sha1").update(lista.join(",")).digest("hex").slice(0, 10);
      const nomeCache = `oink-shell-${hash}`;
      const sw = `// Gerado no build — não editar direto (edite vite.config.js). Guarda só o
// "esqueleto" do app (telas/botões), nunca os dados: esses continuam vindo
// sempre da rede. Estratégia: tenta a rede primeiro (sempre a versão mais
// nova quando tem internet); sem internet, cai pro que já foi guardado.
const CACHE = ${JSON.stringify(nomeCache)};
const ARQUIVOS = ${JSON.stringify(lista, null, 2)};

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
`;
      fs.writeFileSync(path.join(dist, "sw.js"), sw);
    },
  };
}

// Carimbo da versão (aviso de "versão nova", 2026-12-14): cada build ganha um carimbo novo, que vai pro código
// (__OINK_VERSAO__) e pro arquivo dist/versao.json. O app aberto compara os dois; se o arquivo mudou, tem versão nova.
const CARIMBO = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14) + "-" + crypto.randomBytes(3).toString("hex");
function carimboVersao(command) {
  return {
    name: "carimbo-versao",
    closeBundle() {
      if (process.env.VITEST || command !== "build") return;
      const dist = path.resolve("dist");
      if (!fs.existsSync(path.join(dist, "index.html"))) return;
      fs.writeFileSync(path.join(dist, "versao.json"), JSON.stringify({ versao: CARIMBO }) + "\n");
    },
  };
}

// Modo de pré-visualização (só no servidor de desenvolvimento, e só com
// VITE_NUVEM_FALSA=1): troca `src/supa.js` por `src/dev/supaFalso.js`, uma
// nuvem em memória com dados inventados — sem login e sem falar com o Supabase.
// Em `vite build` este plugin nem entra na lista (mesmo com a variável ligada),
// então o app publicado nunca enxerga a pasta `src/dev/`.
function nuvemFalsa() {
  const real = path.resolve("src/supa.js");
  const falso = path.resolve("src/dev/supaFalso.js");
  return {
    name: "nuvem-falsa",
    enforce: "pre",
    resolveId(source, importer) {
      if (!importer || !/(^|\/)supa\.js(\?.*)?$/.test(source)) return null;
      const alvo = path.resolve(path.dirname(importer.split("?")[0]), source.split("?")[0]);
      return alvo === real ? falso : null;
    },
  };
}

export default defineConfig(({ mode, command }) => ({
  base: "./",
  plugins: [
    ...(command === "serve" && process.env.VITE_NUVEM_FALSA === "1" ? [nuvemFalsa()] : []),
    react(), nomeBeta(mode), gerarServiceWorker(), carimboVersao(command),
  ],
  // no servidor de teste e nos testes fica "dev": o aviso de versão não confere nada
  define: { __OINK_VERSAO__: JSON.stringify(command === "build" && !process.env.VITEST ? CARIMBO : "dev") },
  // Testes (npm test): só os arquivos de testes/, e com a rede bloqueada.
  test: {
    include: ["testes/**/*.test.{js,jsx}"],
    setupFiles: ["testes/ajuda/sem-rede.js"],
  },
}));
