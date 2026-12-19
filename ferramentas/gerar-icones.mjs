// Gera src/visual/solar.js só com os desenhos Solar que o app usa (lista em src/visual/icones-mapa.js).
// Fonte: design/geradores-dos-mockups/oink2/solar.json (formato Iconify). Uso, dentro de app/:
//   node ferramentas/gerar-icones.mjs
// Faltou um desenho? Baixe de https://api.iconify.design/solar.json?icons=<nome>-bold-duotone e junte no solar.json.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { TROCA, CAT, CAT_CASA } from "../src/visual/icones-mapa.js";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const fonte = JSON.parse(readFileSync(join(app, "../design/geradores-dos-mockups/oink2/solar.json"), "utf8"));
const nomes = [...new Set([...Object.values(TROCA), ...Object.values(CAT), ...Object.values(CAT_CASA)])].sort();
const saida = {};
const faltam = [];
for (const n of nomes) {
  const ic = fonte.icons[`${n}-bold-duotone`];
  if (ic) saida[n] = ic.body.replace(/(\d+\.\d{2})\d+/g, "$1"); // 2 casas bastam numa grade de 24 else faltam.push(n);
}
if (faltam.length) { console.error("Faltam no solar.json:", faltam.join(", ")); process.exit(1); }
writeFileSync(join(app, "src/visual/solar.js"),
  "// GERADO por ferramentas/gerar-icones.mjs: não editar à mão.\n" +
  "// Ícones Solar Bold Duotone, de 480 Design (CC BY 4.0). viewBox 0 0 24 24, cor = currentColor.\n" +
  "export const SOLAR = " + JSON.stringify(saida, null, 0).replace(/","/g, '",\n"') + ";\n");
console.log(`${nomes.length} desenhos em src/visual/solar.js`);
