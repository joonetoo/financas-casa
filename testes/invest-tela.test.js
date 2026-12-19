// @vitest-environment jsdom
// A tela nova de Investimentos (dezembro de 2026): Calculadora escondida, lista por tipo e por meta,
// cadastro de ação, cotação à mão e o resumo do dia que o Dudu lê. Nuvem de mentira; as taxas do
// Banco Central vêm de um "mercado" de mentira (ou falham, como sem internet).
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { existsSync } from "node:fs";
import { criarNuvemFalsa } from "./ajuda/nuvemFalsa.js";

vi.mock("../src/supa.js", () => ({
  supabase: { from: (t) => globalThis.__nuvemFalsa.supabase.from(t) },
}));
// só a busca das taxas é trocada: __mercado diz o que "chegou" (null = sem rede, cai na busca de verdade, que falha)
vi.mock("../src/invest/logica.js", async (original) => {
  const real = await original();
  return { ...real, atualizarMercado: async (...a) => globalThis.__mercado || real.atualizarMercado(...a) };
});
const { default: Investimentos } = await import("../src/invest/Investimentos.jsx");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
window.scrollBy = () => {};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };

const CHAVE = "t-invest-tela";
const RESUMO = `${CHAVE}-resumo`;
const T0 = "2026-11-13T12:00:00.000Z";
const mov = (id, data, valor, extra = {}) => ({ id, tipo: "aporte", data, valor, criado: 1, ...extra });
// formato de ANTES da tela nova (sem produto, liquidez, cotação…) + uma ação já no formato novo
const DOC = {
  v: 1,
  metas: [{ id: "meta1", nome: "Reserva", alvo: 5000 }],
  investimentos: [
    { id: "i1", tipo: "cdi", nome: "Caixinha Um", banco: "Banco A", pct: 100, metaId: "meta1", movs: [mov("m1", "2026-01-10", 100)] },
    { id: "i2", tipo: "cdi", nome: "Caixinha Dois", banco: "Banco B", pct: 110, movs: [mov("m2", "2026-02-10", 200)] },
    { id: "i3", tipo: "rv", nome: "TEST3", codigo: "TEST3", classe: "acao", movs: [mov("m3", "2026-03-10", 100, { qtd: 10, preco: 10 })] },
  ],
};
// taxas "boas": um CDI por dia útil de 2026 (o valor não importa pro teste)
const diasUteis = () => {
  const dias = [];
  for (let d = new Date(Date.UTC(2026, 0, 2)); d <= new Date(Date.UTC(2026, 10, 13)); d = new Date(d.getTime() + 864e5)) {
    if (d.getUTCDay() % 6) dias.push([d.toISOString().slice(0, 10), 0.05]);
  }
  return dias;
};
const MERCADO_BOM = { mercado: { cdi: diasUteis(), selic: diasUteis(), tesouro: { data: "2026-11-12", titulos: {} } }, falhou: false };

let nuvem, raiz, caixa;
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const botoes = (txt) => [...caixa.querySelectorAll("button")].filter((b) => b.textContent.includes(txt));
const clicar = (el) => act(async () => { el.click(); });
const digitar = (id, texto) => act(async () => {
  const el = caixa.querySelector(`#${id}`);
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, texto);
  el.dispatchEvent(new Event("input", { bubbles: true }));
});
const textos = (sel) => [...caixa.querySelectorAll(sel)].map((e) => e.textContent);

async function montar({ larga = false, ativo = true } = {}) {
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(React.createElement(Investimentos, { chave: CHAVE, ativo, larga })); });
  await andar(13000);
}
async function desmontar() {
  await act(async () => { raiz?.unmount(); });
  caixa?.remove();
  raiz = null;
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-11-13T15:00:00.000Z") });
  localStorage.clear();
  globalThis.__mercado = null;
  nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
  nuvem.por(CHAVE, DOC, T0);
});
afterEach(async () => {
  await desmontar();
  vi.useRealTimers();
});

describe("Calculadora desligada", () => {
  it("não aparece no celular nem no Mac, e o código dela continua no lugar", async () => {
    await montar();
    expect(caixa.textContent).not.toMatch(/Calculadora/);
    await desmontar();
    await montar({ larga: true });
    expect(caixa.textContent).not.toMatch(/Calculadora/);
    expect(existsSync("src/invest/Calculadora.jsx")).toBe(true);
    expect(existsSync("src/invest/calc.js")).toBe(true);
  });
});

describe("o que eu tenho", () => {
  it("abre o formato antigo igual, agrupado por tipo, sem gravar nada", async () => {
    await montar();
    expect(textos(".iv-gr-cab b")).toEqual(["Renda fixa", "Renda variável"]);
    const grupos = [...caixa.querySelectorAll(".iv-gr")].map((g) => [...g.querySelectorAll(".iv-it .iv-ln-txt b")].map((b) => b.textContent));
    expect(grupos[0].sort()).toEqual(["Caixinha Dois", "Caixinha Um"]);
    expect(grupos[1]).toEqual(["TEST3"]);
    expect(caixa.querySelectorAll(".iv-onde2 i").length).toBe(2);
    expect(nuvem.gravacoes(CHAVE).length).toBe(0);
    expect(nuvem.ler(CHAVE)).toEqual(DOC);
  });

  it("por meta: o que conta para cada meta e o grupo 'Sem meta'", async () => {
    await montar();
    await clicar(botoes("Por meta")[0]);
    const metas = [...caixa.querySelectorAll(".iv-pm")];
    expect(metas.length).toBe(2);
    expect(metas[0].querySelector("h3").textContent).toBe("Reserva");
    expect([...metas[0].querySelectorAll(".iv-it .iv-ln-txt b")].map((b) => b.textContent)).toEqual(["Caixinha Um"]);
    expect(metas[1].textContent).toMatch(/Sem meta/);
    expect([...metas[1].querySelectorAll(".iv-it .iv-ln-txt b")].map((b) => b.textContent).sort()).toEqual(["Caixinha Dois", "TEST3"]);
    expect(localStorage.getItem("oink-inv-visao")).toBe("meta"); // lembra só neste aparelho
    expect(nuvem.gravacoes(CHAVE).length).toBe(0);
  });

  it("marcar um investimento numa meta tira da outra (conta para uma só)", async () => {
    nuvem.por(CHAVE, { ...DOC, metas: [...DOC.metas, { id: "meta2", nome: "Viagem", alvo: 1000 }] }, T0);
    await montar();
    await clicar(botoes("Por meta")[0]);
    await clicar([...caixa.querySelectorAll(".iv-pm")][1].querySelector(".iv-pm-cab button")); // editar "Viagem"
    await clicar([...caixa.querySelectorAll(".iv-marcar")].find((b) => b.textContent.includes("Caixinha Um")));
    await clicar(botoes("Salvar meta").pop());
    await andar(5000);
    const inv = nuvem.ler(CHAVE).investimentos;
    expect(inv.find((i) => i.id === "i1").metaId).toBe("meta2");
    expect(inv.filter((i) => i.metaId === "meta1").length).toBe(0);
  });
});

describe("renda variável na tela", () => {
  it("cadastra uma ação em dois passos, com código, quantidade e preço", async () => {
    await montar();
    await act(async () => { window.dispatchEvent(new Event("oink-novo")); });
    await clicar(botoes("Ação, FII ou ETF")[0]);
    await digitar("iv-codigo", "abcd4");
    await digitar("iv-qtd", "20");
    await digitar("iv-preco", "10,85");
    expect(caixa.querySelector(".iv-calc2").textContent).toMatch(/217,00/);
    await clicar(botoes("Guardar ABCD4").pop());
    await andar(5000);
    const novo = nuvem.ler(CHAVE).investimentos.find((i) => i.codigo === "ABCD4");
    expect(novo).toMatchObject({ tipo: "rv", nome: "ABCD4", classe: "acao" });
    expect(novo.movs).toHaveLength(1);
    expect(novo.movs[0]).toMatchObject({ tipo: "aporte", qtd: 20, preco: 10.85, valor: 217 });
    expect(novo.cotacao.preco).toBe(10.85);
    // os que já existiam não mudaram
    expect(nuvem.ler(CHAVE).investimentos.slice(0, 3)).toEqual(DOC.investimentos);
  });

  it("sem quantidade ou preço não guarda nada", async () => {
    await montar();
    await act(async () => { window.dispatchEvent(new Event("oink-novo")); });
    await clicar(botoes("Ação, FII ou ETF")[0]);
    await digitar("iv-codigo", "abcd4");
    await clicar(botoes("Guardar ABCD4").pop());
    await andar(5000);
    expect(caixa.querySelector(".mc-erro")).not.toBeNull();
    expect(nuvem.gravacoes(CHAVE).length).toBe(0);
  });

  it("cotação à mão muda o valor de hoje e fica guardada com a data", async () => {
    await montar();
    await clicar([...caixa.querySelectorAll(".iv-it")].find((b) => b.textContent.includes("TEST3")));
    expect(caixa.querySelector(".iv-dh").textContent).toMatch(/Paguei 100,00 · rendeu \+0,00/);
    await clicar(botoes("Atualizar cotação").pop());
    await digitar("iv-cot", "13,10");
    await clicar(botoes("Salvar cotação").pop());
    await andar(5000);
    expect(nuvem.ler(CHAVE).investimentos.find((i) => i.id === "i3").cotacao).toEqual({ preco: 13.1, data: "2026-11-13" });
    expect(caixa.querySelector(".iv-dh").textContent).toMatch(/Paguei 100,00 · rendeu \+31,00 \(31,0%\)10 ações a 13,10/);
    // o extrato (o que foi comprado) não muda com a cotação
    expect(nuvem.ler(CHAVE).investimentos.find((i) => i.id === "i3").movs).toEqual(DOC.investimentos[2].movs);
  });
});

describe("resumo do dia (para o Dudu ler)", () => {
  it("com as taxas em dia, grava uma vez numa linha à parte e não mexe na carteira", async () => {
    globalThis.__mercado = MERCADO_BOM;
    await montar();
    const r = nuvem.ler(RESUMO);
    expect(r).toMatchObject({ v: 1, data: "2026-11-13", tesouroDe: "2026-11-12" });
    expect(r.itens.map((i) => i.id)).toEqual(expect.arrayContaining(["i1", "i2", "i3"]));
    expect(r.itens.find((i) => i.id === "i3")).toMatchObject({ grupo: "rv", valor: 100, guardado: 100, rendimento: 0, qtd: 10 });
    expect(r.total.valor).toBeGreaterThan(400);
    expect(nuvem.gravacoes(RESUMO).length).toBe(1);
    expect(nuvem.gravacoes(CHAVE).length).toBe(0);
    expect(nuvem.ler(CHAVE)).toEqual(DOC);
    // abrir de novo no mesmo dia não grava outra vez
    await desmontar();
    await montar();
    expect(nuvem.gravacoes(RESUMO).length).toBe(1);
  });

  it("grava mesmo com a aba fechada (o Joel abriu o Oink, mas não entrou em Investimentos)", async () => {
    globalThis.__mercado = MERCADO_BOM;
    await montar({ ativo: false });
    expect(nuvem.gravacoes(RESUMO).length).toBe(1);
  });

  it("sem as taxas (sem internet) não grava resumo nenhum", async () => {
    await montar();
    expect(nuvem.ler(RESUMO)).toBeUndefined();
    expect(nuvem.gravacoes(RESUMO).length).toBe(0);
    expect(localStorage.getItem(`oink-inv-resumo:${CHAVE}`)).toBeNull();
  });

  it("se a carteira não abriu, não grava resumo", async () => {
    globalThis.__mercado = MERCADO_BOM;
    nuvem.quando((p) => (p.id === CHAVE && p.tipo === "ler" ? "falha" : "ok"));
    await montar();
    expect(nuvem.gravacoes(RESUMO).length).toBe(0);
  });
});
