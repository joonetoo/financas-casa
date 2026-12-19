// Registro de atividades da Casa: compara a última versão salva com a nova e
// devolve um resumo curto de cada mudança, pro cofre (app_historico). Função pura:
// não lê nem grava nada. `antes`/`depois` levam SÓ o item que mudou (um lançamento,
// uma conta, um mês), nunca o documento inteiro. Ano criado/apagado leva só o nome e
// os meses (o conteúdo inteiro já fica nas cópias -antes-apagar- / -antes-importar-).

import { fmtValor } from "./pessoal/logica.js";

// mais que isso numa gravação só (importar, apagar tudo): vira UM registro com a lista de resumos
export const MAX_MUDANCAS = 30;

const num = (v) => Number(v) || 0;
const dinheiro = (v) => fmtValor(num(v));
const porId = (lista) => new Map((Array.isArray(lista) ? lista : []).filter((x) => x && x.id != null).map((x) => [x.id, x]));
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const resumoAno = (a) => ({ id: a.id, label: a.label, meses: (a.months || []).map((m) => m.label) });

const LISTAS = [
  { chave: "contasCasaItems", nome: "a conta" },
  { chave: "servicosItems", nome: "a assinatura" },
];

// rotulos: { mercado: "Mercado", ... } (nome de cada categoria na tela)
export function mudancasCasa(antes, depois, rotulos = {}) {
  if (!antes || !depois || antes === depois) return [];
  const out = [];
  const add = (acao, resumo, a, d) => {
    const e = { acao: `casa:${acao}`, resumo: `Você ${resumo}` };
    if (a !== undefined) e.antes = a;
    if (d !== undefined) e.depois = d;
    out.push(e);
  };
  const cat = (k) => rotulos[k] || k;

  const anosA = porId(antes.anos);
  const anosD = porId(depois.anos);
  for (const [id, a] of anosA) if (!anosD.has(id)) add("ano", `apagou o ano ${a.label}`, resumoAno(a));
  for (const [id, d] of anosD) {
    const a = anosA.get(id);
    if (!a) { add("ano", `criou o ano ${d.label}`, undefined, resumoAno(d)); continue; }
    if (a.label !== d.label) add("ano", `renomeou o ano ${a.label} para ${d.label}`, { label: a.label }, { label: d.label });
    const mesesA = porId(a.months);
    const mesesD = porId(d.months);
    for (const [mid, m] of mesesA) if (!mesesD.has(mid)) add("mes", `apagou o mês de ${m.label} de ${a.label}`, m);
    for (const [mid, m] of mesesD) {
      const mA = mesesA.get(mid);
      if (!mA) { add("mes", `criou o mês de ${m.label} de ${d.label}`, undefined, m); continue; }
      if (igual(mA, m)) continue;
      const onde = `${m.label} de ${d.label}`;
      if (mA.label !== m.label) add("mes", `renomeou o mês ${mA.label} para ${m.label} (${d.label})`, { label: mA.label }, { label: m.label });
      for (const quem of ["antonio", "joel"]) {
        if (num(mA[quem]) !== num(m[quem])) {
          add("valor", `mudou a parte d${quem === "joel" ? "o Joel" : "o Antonio"} em ${onde} de ${dinheiro(mA[quem])} para ${dinheiro(m[quem])}`, { [quem]: mA[quem] }, { [quem]: m[quem] });
        }
      }
      const oA = mA.orcamentos || {};
      const oD = m.orcamentos || {};
      for (const k of new Set([...Object.keys(oA), ...Object.keys(oD)])) {
        if (num(oA[k]) !== num(oD[k])) {
          add("orcamento", `mudou o orçamento de ${cat(k)} em ${onde} de ${dinheiro(oA[k])} para ${dinheiro(oD[k])}`, { [k]: oA[k] }, { [k]: oD[k] });
        }
      }
      for (const { chave, nome } of LISTAS) {
        const iA = porId(mA[chave]);
        const iD = porId(m[chave]);
        for (const [iid, it] of iA) if (!iD.has(iid)) add("fixa", `apagou ${nome} ${it.name} (${dinheiro(it.valor)}) de ${onde}`, it);
        for (const [iid, it] of iD) {
          const velho = iA.get(iid);
          if (!velho) { add("fixa", `acrescentou ${nome} ${it.name} em ${onde}`, undefined, it); continue; }
          if (igual(velho, it)) continue;
          if (velho.name !== it.name && num(velho.valor) === num(it.valor)) add("fixa", `renomeou ${nome} ${velho.name} para ${it.name} em ${onde}`, velho, it);
          else if (velho.name === it.name && num(velho.valor) !== num(it.valor)) add("fixa", `mudou ${it.name} de ${dinheiro(velho.valor)} para ${dinheiro(it.valor)} em ${onde}`, velho, it);
          else add("fixa", `mudou ${nome} ${it.name} em ${onde}`, velho, it);
        }
      }
      const lA = mA.lancamentos || {};
      const lD = m.lancamentos || {};
      for (const k of new Set([...Object.keys(lA), ...Object.keys(lD)])) {
        const xA = porId(lA[k]);
        const xD = porId(lD[k]);
        for (const [lid, l] of xA) if (!xD.has(lid)) add("lancamento", `apagou o lançamento "${l.desc}" de ${dinheiro(l.valor)} em ${cat(k)}, ${onde}`, l);
        for (const [lid, l] of xD) {
          const velho = xA.get(lid);
          if (!velho) { add("lancamento", `lançou "${l.desc}" de ${dinheiro(l.valor)} em ${cat(k)}, ${onde}`, undefined, l); continue; }
          if (igual(velho, l)) continue;
          if (velho.desc === l.desc && num(velho.valor) !== num(l.valor)) add("lancamento", `mudou "${l.desc}" de ${dinheiro(velho.valor)} para ${dinheiro(l.valor)} em ${cat(k)}, ${onde}`, velho, l);
          else add("lancamento", `mudou o lançamento "${velho.desc}" em ${cat(k)}, ${onde}`, velho, l);
        }
      }
    }
  }
  const ocA = new Set(antes.catsOcultas || []);
  const ocD = new Set(depois.catsOcultas || []);
  for (const k of ocD) if (!ocA.has(k)) add("categoria", `escondeu a categoria ${cat(k)}`);
  for (const k of ocA) if (!ocD.has(k)) add("categoria", `mostrou de novo a categoria ${cat(k)}`);

  if (out.length > MAX_MUDANCAS) {
    return [{
      acao: "casa:muitas",
      resumo: `Você mudou ${out.length} coisas de uma vez nas contas da casa`,
      depois: { resumos: out.map((e) => e.resumo) },
    }];
  }
  return out;
}
