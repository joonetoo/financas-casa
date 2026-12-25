// O serviço do Mac do "Meu Faturamento Mensal" (22/12/2026): lê os totais do mês no TakeOne e grava numa linha própria do
// Oink. Nunca grava no TakeOne nem na linha das contas; quem mexe nas contas é o Oink (src/pessoal/takeone.js).
//   node faturamento.mjs <config.json>         uma volta (o launchd chama a cada minuto)
//   node faturamento.mjs <config.json> --ver   só mostra o que gravaria
// Endereços, chaves públicas, linha e nomes das agências vêm do config, que fica no Mac: este repositório é público.
// Login: usa o acesso que o lançador do TakeOne mantém em dia, SÓ LENDO os arquivos dele (renovar daqui poderia derrubar o
// login do lançador). Se o acesso venceu, para sem gravar.
// Perguntar menos (25/12/2026): o lançador deixa num arquivo os carimbos das tabelas do TakeOne a cada minuto. Se agencias,
// lancamentos e fechamentos são os mesmos da última volta boa, não há o que ler. Sem o arquivo em dia, lê como sempre.
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

export const DE_QUANTO_EM_QUANTO_MS = 3600e3; // sem mudança, regrava a hora da leitura uma vez por hora
const CARIMBO_VALE_MS = 3 * 60e3;
const MESES_ATRAS = 2; // o mês atual e os anteriores que ainda podem estar por receber

const mesMenos = (ym, n) => { const [a, m] = ym.split("-").map(Number); const t = a * 12 + m - 1 - n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; };
export const mesesDaVolta = (agora, desde) => {
  const atual = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
  return Array.from({ length: MESES_ATRAS + 1 }, (_, i) => mesMenos(atual, MESES_ATRAS - i)).filter((m) => m >= desde);
};

const dinheiro = (v, de) => { const n = v === null || v === "" ? NaN : Number(v); if (!Number.isFinite(n) || n < 0) throw new Error(`valor estranho em ${de}`); return n; };

// Linhas do TakeOne → a linha do Oink. Valor de cada agência = soma dos vídeos do mês (a mesma conta da tela do TakeOne);
// `nota` = o valor com que o período fechou, só para o Oink avisar quando for diferente.
export function montar({ agencias, lancamentos, fechamentos, meses, nomes = {}, agora }) {
  const saida = {};
  for (const mes of meses) {
    const centavos = new Map();
    for (const l of lancamentos) if (l.mes === mes) centavos.set(l.agencia_id, (centavos.get(l.agencia_id) || 0) + Math.round(dinheiro(l.valor, "lancamentos") * 100));
    saida[mes] = [...centavos].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, c]) => {
      const f = fechamentos.find((x) => x.agencia_id === id && x.mes === mes)?.dados;
      const fechado = !!(f && !f.aberto && f.data); // igual ao periodoFechado do TakeOne
      const nome = nomes[id]?.nome || agencias.find((a) => a.id === id)?.nome;
      if (!nome) throw new Error("vídeo de uma agência que não está no cadastro");
      return { id, nome, dia: nomes[id]?.dia || 10, valor: c / 100, fechado, ...(fechado && f.valor != null ? { nota: dinheiro(f.valor, "fechamentos") } : {}) };
    });
  }
  return { v: 1, lidoEm: agora.toISOString(), meses: saida };
}

const semHora = (l) => JSON.stringify(Object.keys(l?.meses || {}).sort().map((m) => [m, l.meses[m].map((a) => [a.id, a.nome, a.dia, a.valor, a.fechado, a.nota ?? null])]));
export const precisaGravar = (antiga, nova) => !antiga || semHora(antiga) !== semHora(nova)
  || !(Date.parse(nova.lidoEm) - Date.parse(antiga.lidoEm) < DE_QUANTO_EM_QUANTO_MS);

// O acesso guardado pelo lançador (nunca escreve no arquivo, nunca mostra o conteúdo)
export function acesso(arquivo, nome, agora) {
  let s;
  try { s = JSON.parse(readFileSync(arquivo, "utf8"))[nome]; if (typeof s === "string") s = JSON.parse(s); } catch { throw new Error(`não consegui ler o login de ${nome}`); }
  if (!s?.access_token) throw new Error(`sem login de ${nome}: rode o "entrar" do TakeOne`);
  if (!(s.expires_at * 1000 > agora.getTime())) throw new Error(`o login de ${nome} venceu: o lançador do TakeOne está parado?`);
  return s.access_token;
}

// a marca do que a volta leria agora; null = sem carimbo de confiança, tem de ler
function marcaDeAgora(cfg, meses, agora) {
  try {
    const { em, carimbos: c } = JSON.parse(readFileSync(join(dirname(cfg.takeone.sessao), "carimbos.json"), "utf8"));
    if (!(Math.abs(agora - em) < CARIMBO_VALE_MS) || !c.agencias || !c.fechamentos || !c.lancamentos) return null;
    return JSON.stringify([c.agencias, c.fechamentos, c.lancamentos, meses, cfg.agencias ?? null, cfg.linha]);
  } catch { return null; }
}

// `memoria`: { ler, guardar } do que a última volta boa viu ({ marca, lidoEm })
export async function volta(cfg, { agora = new Date(), buscar = fetch, ver = false, memoria = null } = {}) {
  const pedir = async (b, caminho, op = {}) => {
    const r = await buscar(`${b.url}/rest/v1/${caminho}`, {
      ...op, signal: AbortSignal.timeout(20000),
      headers: { apikey: b.chave, Authorization: `Bearer ${acesso(b.sessao, b.nome, agora)}`, "Content-Type": "application/json", ...op.headers },
    });
    if (!r.ok) throw new Error(`${b.nome} respondeu ${r.status}`);
    return r;
  };
  // tabela inteira ou erro: resposta cortada no limite do banco daria um total menor que o de verdade
  const ler = async (b, caminho) => {
    const r = await pedir(b, caminho, { headers: { Prefer: "count=exact" } });
    const linhas = await r.json(), total = Number(r.headers.get("content-range")?.split("/")[1]);
    if (!Array.isArray(linhas) || linhas.length !== total) throw new Error(`${b.nome}: a leitura veio incompleta`);
    return linhas;
  };
  const meses = mesesDaVolta(agora, cfg.desde), so = `mes=in.(${meses.join(",")})&apagado_em=is.null`;
  if (!meses.length) return "nada";
  const marca = memoria && !ver ? marcaDeAgora(cfg, meses, agora) : null, antes = marca && memoria.ler();
  if (antes?.marca === marca && marca && agora - Date.parse(antes.lidoEm) < DE_QUANTO_EM_QUANTO_MS) return "igual";
  const [agencias, fechamentos, lancamentos] = await Promise.all([
    ler(cfg.takeone, "agencias?select=id,nome"),
    ler(cfg.takeone, `fechamentos?select=agencia_id,mes,dados&${so}`),
    ler(cfg.takeone, `lancamentos?select=agencia_id,mes,valor&${so}`),
  ]);
  const nova = montar({ agencias, lancamentos, fechamentos, meses, nomes: cfg.agencias, agora });
  if (ver) return nova;
  const [antiga] = await ler(cfg.oink, `app_data?select=data&id=eq.${cfg.linha}`);
  if (!precisaGravar(antiga?.data, nova)) { memoria?.guardar({ marca, lidoEm: antiga.data.lidoEm }); return "igual"; }
  await pedir(cfg.oink, "app_data?on_conflict=id", {
    method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: cfg.linha, data: nova, updated_at: agora.toISOString() }),
  });
  memoria?.guardar({ marca, lidoEm: nova.lidoEm });
  return "gravei";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ver = process.argv.includes("--ver");
  try {
    const cfg = JSON.parse(readFileSync(process.argv[2], "utf8"));
    if (!/^financas-takeone-/.test(cfg.linha)) throw new Error("a linha do config não é a do faturamento"); // nunca a das contas
    const arq = join(dirname(process.argv[2]), "faturamento-volta.json");
    const memoria = {
      ler: () => { try { return JSON.parse(readFileSync(arq, "utf8")); } catch { return null; } },
      guardar: (o) => { try { writeFileSync(`${arq}.tmp`, JSON.stringify(o)); renameSync(`${arq}.tmp`, arq); } catch { /* a próxima lê tudo */ } },
    };
    const r = await volta(cfg, { ver, memoria });
    if (ver) console.log(JSON.stringify(r, null, 1));
    else if (r === "gravei") console.log(`${new Date().toISOString()} gravei`); // sem valores no log
  } catch (e) {
    console.error(`${new Date().toISOString()} erro: ${e.message}`);
    process.exitCode = 1;
  }
}
