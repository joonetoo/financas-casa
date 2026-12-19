// Acha nomes usados sem estar definidos (como o no-undef do ESLint), arquivo por arquivo.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const raiz = process.argv[2];
const req = createRequire(path.join(raiz, "package.json"));
const { parse } = req("@babel/parser");
const traverse = req("@babel/traverse").default;
const { JSDOM } = req("jsdom");
const win = new JSDOM("").window;
const conhecidos = new Set([
  ...req("@babel/helper-globals/data/builtin-lower.json"),
  ...req("@babel/helper-globals/data/builtin-upper.json"),
  ...req("@babel/helper-globals/data/browser-upper.json"),
  ...Object.getOwnPropertyNames(win), ...Object.getOwnPropertyNames(globalThis),
  "__OINK_VERSAO__", "globalThis",
]);
const arquivos = [];
const andar = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) andar(p); else if (/\.(js|jsx)$/.test(f)) arquivos.push(p); } };
andar(path.join(raiz, "src"));
let total = 0;
for (const f of arquivos) {
  const ast = parse(fs.readFileSync(f, "utf8"), { sourceType: "module", plugins: ["jsx"] });
  const achados = new Map();
  traverse(ast, {
    ReferencedIdentifier(p) {
      const n = p.node.name;
      if (p.isJSXIdentifier() && /^[a-z]/.test(n)) return; // <div>, <span>…
      if (p.parentPath.isJSXMemberExpression() && p.parentPath.node.property === p.node) return;
      if (p.scope.hasBinding(n, true) || conhecidos.has(n)) return;
      if (!achados.has(n)) achados.set(n, p.node.loc.start.line);
    },
  });
  for (const [n, l] of achados) { console.log(`${path.relative(raiz, f)}:${l}  ${n}`); total++; }
}
console.log(`--- ${arquivos.length} arquivos, ${total} nomes não definidos`);
