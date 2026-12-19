// Contas novas da aba Investimentos (dezembro de 2026): renda variável com cotação à mão,
// grupos da tela, visão por meta e o resumo do dia que o Dudu lê. Só cálculo, sem internet.
import { describe, it, expect } from "vitest";
import {
  simular, calcularCarteira, evolucao, progressoMetas, semMeta, resumoDoDia, podeGravarResumo,
  grupoDoTipo, GRUPOS, ORDEM_GRUPOS, normalizar, docValido,
} from "../src/invest/logica.js";

const perto = (a, b) => expect(a).toBeCloseTo(b, 6);
const CDI = [["2026-01-05", 0.1], ["2026-01-06", 0.1], ["2026-01-07", 0.1], ["2026-01-08", 0.1], ["2026-01-09", 0.1]];
const compra = (data, qtd, preco, extra = {}) => ({ id: `c${data}${qtd}`, tipo: "aporte", data, qtd, preco, valor: qtd * preco, ...extra });
const venda = (data, qtd, preco) => ({ id: `v${data}${qtd}`, tipo: "resgate", data, qtd, preco, valor: qtd * preco });
const acao = (movs, extra = {}) => ({ id: "rv1", tipo: "rv", nome: "ITSA4", codigo: "ITSA4", classe: "acao", corretora: "Nubank", movs, ...extra });

describe("renda variável (tipo rv)", () => {
  it("sem cotação, vale o que foi pago (rendimento zero, nunca inventa)", () => {
    const r = simular(acao([compra("2026-11-12", 20, 10.85)]), {}, "2026-12-19");
    perto(r.bruto, 217);
    perto(r.custo, 217);
    perto(r.ganho, 0);
    expect(r.qtd).toBe(20);
    expect(r.semTaxa).toBe(false); // não depende do Banco Central
  });
  it("com cotação à mão, vale quantidade × cotação", () => {
    const r = simular(acao([compra("2026-11-12", 20, 10.85)], { cotacao: { preco: 11.32, data: "2026-12-15" } }), {}, "2026-12-19");
    perto(r.bruto, 226.4);
    perto(r.ganho, 9.4);
  });
  it("antes do dia da cotação continua valendo o que foi pago", () => {
    const inv = acao([compra("2026-11-12", 20, 10.85)], { cotacao: { preco: 11.32, data: "2026-12-15" } });
    perto(simular(inv, {}, "2026-12-14").bruto, 217);
    perto(simular(inv, {}, "2026-12-15").bruto, 226.4);
  });
  it("cotação estranha (zero, texto, sem data) é ignorada", () => {
    for (const cotacao of [{ preco: 0, data: "2026-12-15" }, { preco: "abc", data: "2026-12-15" }, { preco: 12 }, null, "x"]) {
      perto(simular(acao([compra("2026-11-12", 20, 10.85)], { cotacao }), {}, "2026-12-19").bruto, 217);
    }
  });
  it("não tem imposto calculado nem 'por dia' (o Oink não faz essa conta pra ação e FII)", () => {
    const r = simular(acao([compra("2026-11-12", 20, 10)], { cotacao: { preco: 15, data: "2026-12-15" } }), { cdi: CDI }, "2026-12-19");
    expect([r.ir, r.iof, r.porDia]).toEqual([0, 0, 0]);
    perto(r.liquido, 300);
  });
  it("comprar mais soma quantidade e custo; vender tira das compras mais antigas", () => {
    const inv = acao([compra("2026-10-01", 10, 10), compra("2026-11-01", 10, 12), venda("2026-12-01", 15, 13)], { cotacao: { preco: 14, data: "2026-12-10" } });
    const r = simular(inv, {}, "2026-12-19");
    expect(r.qtd).toBe(5);
    perto(r.custo, 60); // sobraram 5 da segunda compra, a 12
    perto(r.bruto, 70);
    expect(r.eventos.map((e) => e.mov.tipo)).toEqual(["aporte", "aporte", "resgate"]);
    expect(r.eventos[2].irPago).toBe(0);
  });
  it("vender tudo zera; vender mais do que tem nunca deixa negativo", () => {
    const r = simular(acao([compra("2026-10-01", 10, 10), venda("2026-11-01", 30, 11)]), {}, "2026-12-19");
    expect([r.qtd, r.bruto, r.custo]).toEqual([0, 0, 0]);
  });
  it("'ajustar com o banco' não existe pra renda variável (registro é ignorado)", () => {
    const r = simular(acao([compra("2026-10-01", 10, 10), { id: "aj", tipo: "ajuste", data: "2026-11-01", saldo: 999 }]), {}, "2026-12-19");
    perto(r.bruto, 100);
  });
  it("a conta não muda o que está guardado", () => {
    const inv = acao([compra("2026-10-01", 10, 10), venda("2026-11-01", 4, 11)], { cotacao: { preco: 12, data: "2026-12-01" } });
    const copia = JSON.parse(JSON.stringify(inv));
    simular(inv, {}, "2026-12-19");
    expect(inv).toEqual(copia);
  });
  it("entra na evolução e no 'este mês' (o salto aparece no mês da cotação)", () => {
    const doc = { v: 1, metas: [], investimentos: [acao([compra("2026-11-12", 20, 10)], { cotacao: { preco: 11, data: "2026-12-15" } })] };
    const pontos = evolucao(doc, {}, "2026-12-19");
    expect(pontos.map((p) => [p.ym, p.total])).toEqual([["2026-11", 200], ["2026-12", 220]]);
    perto(calcularCarteira(doc, {}, "2026-12-19").esteMes, 20);
  });
});

describe("investimentos de antes abrem iguais (só acrescenta campo)", () => {
  const antigo = {
    v: 1,
    metas: [{ id: "m1", nome: "Reserva", alvo: 5000 }],
    investimentos: [
      { id: "a", tipo: "cdi", nome: "Caixinha", banco: "Nubank", pct: 100, metaId: "m1", movs: [{ id: "x", tipo: "aporte", data: "2026-01-05", valor: 1000 }] },
      { id: "b", tipo: "ipca", nome: "Renda+", titulo: "Renda+|2074-12-15", taxa: 6.96, movs: [{ id: "y", tipo: "aporte", data: "2026-07-15", valor: 29.74 }] },
    ],
  };
  it("normalizar não muda nada do formato antigo", () => {
    expect(docValido(antigo)).toBe(true);
    expect(normalizar(antigo)).toEqual(antigo);
  });
  it("CDB com produto, liquidez e vencimento rende igual (é só rótulo)", () => {
    const base = antigo.investimentos[0];
    const comRotulo = { ...base, produto: "cdb", liquidez: "vencimento", venc: "2028-09-03" };
    expect(simular(comRotulo, { cdi: CDI }, "2026-01-12")).toEqual(simular(base, { cdi: CDI }, "2026-01-12"));
  });
});

describe("grupos da tela e visão por meta", () => {
  const doc = {
    v: 1,
    metas: [{ id: "res", nome: "Minha Reserva", alvo: 5000 }, { id: "casal", nome: "Casal Invest", alvo: 50000 }],
    investimentos: [
      { id: "cx", tipo: "cdi", nome: "Caixinha", pct: 100, metaId: "res", movs: [{ id: "1", tipo: "aporte", data: "2026-09-01", valor: 2400 }] },
      { id: "cdb", tipo: "cdi", nome: "CDB", pct: 100, metaId: "res", movs: [{ id: "2", tipo: "aporte", data: "2026-09-03", valor: 1200 }] },
      { id: "sel", tipo: "selic", nome: "Selic", metaId: "sumiu", movs: [{ id: "3", tipo: "aporte", data: "2026-09-03", valor: 300 }] },
      { id: "itsa", tipo: "rv", nome: "ITSA4", classe: "acao", metaId: "casal", movs: [compra("2026-11-12", 20, 10)] },
      { id: "mxrf", tipo: "rv", nome: "MXRF11", classe: "fii", movs: [compra("2026-11-12", 25, 9.6)] },
      { id: "novo", tipo: "cripto", nome: "De uma versão mais nova", movs: [] },
    ],
  };
  const c = calcularCarteira(doc, {}, "2026-12-19");
  it("cada tipo cai no grupo com o nome que o Joel usa", () => {
    expect(ORDEM_GRUPOS.map((g) => GRUPOS[g].nome)).toEqual(["Renda fixa", "Tesouro Direto", "Renda variável"]);
    expect(["cdi", "selic", "ipca", "rv"].map(grupoDoTipo)).toEqual(["rf", "td", "td", "rv"]);
  });
  it("tipo desconhecido não some: fica no primeiro grupo", () => {
    expect(grupoDoTipo("cripto")).toBe("rf");
    expect(c.grupos.flatMap((g) => g.itens).length).toBe(doc.investimentos.length);
  });
  it("subtotal e fatia de cada grupo; maior primeiro dentro do grupo", () => {
    expect(c.grupos.map((g) => g.id)).toEqual(["rf", "td", "rv"]);
    expect(c.grupos.map((g) => g.bruto)).toEqual([3600, 300, 440]);
    expect(c.grupos[0].itens.map((x) => x.inv.id)).toEqual(["cx", "cdb", "novo"]);
    perto(c.grupos.reduce((s, g) => s + g.pct, 0), 1);
  });
  it("por meta: quanto tem, quanto falta e o que conta pra cada uma", () => {
    const [res, casal] = progressoMetas(doc, c);
    expect(res.itens.map((x) => x.inv.id)).toEqual(["cx", "cdb"]);
    expect([res.valor, res.falta, res.qtd]).toEqual([3600, 1400, 2]);
    perto(res.pct, 0.72);
    expect(casal.itens.map((x) => x.inv.id)).toEqual(["itsa"]);
    expect(casal.falta).toBe(49800);
  });
  it("meta batida não fica com 'falta' negativa", () => {
    const [m] = progressoMetas({ ...doc, metas: [{ id: "res", nome: "x", alvo: 100 }] }, c);
    expect([m.pct, m.falta]).toEqual([1, 0]);
  });
  it("sem meta: quem não tem meta e quem aponta pra meta que não existe mais", () => {
    expect(semMeta(doc, c).map((x) => x.inv.id)).toEqual(["sel", "mxrf", "novo"]);
  });
  it("cada investimento aparece uma vez só (numa meta ou no 'sem meta')", () => {
    const ids = [...progressoMetas(doc, c).flatMap((m) => m.itens), ...semMeta(doc, c)].map((x) => x.inv.id).sort();
    expect(ids).toEqual(doc.investimentos.map((i) => i.id).sort());
  });
});

describe("resumo do dia (pro Dudu)", () => {
  const doc = {
    v: 1, metas: [],
    investimentos: [
      { id: "cx", tipo: "cdi", nome: "Caixinha", pct: 100, movs: [{ id: "1", tipo: "aporte", data: "2026-01-05", valor: 1000 }] },
      acao([compra("2026-01-05", 20, 10.85)], { cotacao: { preco: 11.32, data: "2026-01-09" } }),
    ],
  };
  const mercado = { cdi: CDI, tesouro: { data: "2026-01-09", titulos: {} } };
  const c = calcularCarteira(doc, mercado, "2026-01-12");
  const r = resumoDoDia(c, mercado, "2026-01-12");
  it("um item por investimento, com valor de hoje e rendimento em centavos certos", () => {
    expect(r.data).toBe("2026-01-12");
    expect(r.itens.map((i) => i.id)).toEqual(["cx", "rv1"]);
    expect(r.itens[0]).toMatchObject({ nome: "Caixinha", tipo: "cdi", grupo: "rf", valor: 1005.01, guardado: 1000, rendimento: 5.01 });
    expect(r.itens[1]).toMatchObject({ tipo: "rv", grupo: "rv", valor: 226.4, guardado: 217, rendimento: 9.4, qtd: 20, cotacaoDe: "2026-01-09" });
    expect(r.total).toMatchObject({ valor: 1231.41, guardado: 1217, rendimento: 14.41 });
  });
  it("diz de quando são as taxas", () => {
    expect([r.taxasDe, r.tesouroDe]).toEqual(["2026-01-09", "2026-01-09"]);
  });
  it("só de leitura boa: nada de gravar sem carteira, buscando, com falha ou com investimento sem taxa", () => {
    const boa = { carregado: true, buscando: false, falhou: false, carteira: c };
    expect(podeGravarResumo(boa)).toBe(true);
    expect(podeGravarResumo({ ...boa, carregado: false })).toBe(false);
    expect(podeGravarResumo({ ...boa, buscando: true })).toBe(false);
    expect(podeGravarResumo({ ...boa, falhou: true })).toBe(false);
    expect(podeGravarResumo({ ...boa, carteira: null })).toBe(false);
    expect(podeGravarResumo({ ...boa, carteira: calcularCarteira(doc, {}, "2026-01-12") })).toBe(false); // sem CDI
  });
});
