// @vitest-environment jsdom
// Lote de 2026-12-09, com a nuvem de mentira (nenhum dado de verdade):
//  2 · arquivar várias categorias: só muda o campo "arquivada" delas, vai pro cofre, tem Desfazer;
//  3 · criar categoria na hora de lançar: cria uma vez só, não duplica nome que já existe;
//  4 · novidades: o cartão aparece uma vez por aparelho (desde 19/12 o tutorial de boas-vindas entra no lugar dele
//      nesta versão: ver testes/boas-vindas.test.js).
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { criarNuvemFalsa } from "./ajuda/nuvemFalsa.js";

vi.mock("../src/supa.js", () => ({
  EMAIL_DO_DONO: "joel.netomga@gmail.com",
  EMAIL_DO_ANTONIO: "av.cardoso123@gmail.com",
  supabase: {
    from: (t) => globalThis.__nuvemFalsa.supabase.from(t),
    auth: {
      getSession: () => Promise.resolve({ data: { session: { user: { email: "joel.netomga@gmail.com" } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: () => Promise.resolve({}),
    },
  },
}));
const { default: Shell } = await import("../src/Shell.jsx");
const { VERSAO } = await import("../src/Novidades.jsx");
const { CHAVE_BOAS, VERSAO_BOAS } = await import("../src/BoasVindas.jsx");

// montar o Shell inteiro é pesado: com a suíte toda rodando junto, 5 s às vezes não bastam
vi.setConfig({ testTimeout: 20000 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

const PESSOAL = "financas-pessoal-teste";
const T0 = "2026-12-01T12:00:00.000Z";
const cat = (id, nome, tipo = "despesa", arquivada = false) => ({ id, tipo, nome, icone: "etiqueta", cor: "#3FA98C", arquivada });
const DOC = {
  v: 1,
  categorias: [cat("c-merc", "Mercado"), cat("c-shop", "Shopee"), cat("c-koin", "Koin - Ifood"), cat("c-sobra", "Sobra do mês"), cat("c-wise", "Wise Card", "despesa", true), cat("c-fat", "Faturamentos", "receita")],
  lancamentos: [
    { id: "l1", tipo: "despesa", desc: "Compra na Shopee", valor: 50, data: "2026-12-03", catId: "c-shop", pago: true, obs: "" },
    { id: "l2", tipo: "despesa", desc: "Feira", valor: 80, data: "2026-12-04", catId: "c-merc", pago: false, obs: "" },
  ],
};

let nuvem, raiz, caixa;
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const botao = (txt, onde = document.body) => [...onde.querySelectorAll("button")].find((b) => b.textContent.trim().includes(txt));
const clicar = async (el) => { expect(el, "botão não achado").toBeTruthy(); await act(async () => { el.click(); }); await andar(50); };
const digitar = async (el, v) => {
  const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  await act(async () => { set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); });
  await andar(20);
};
const doc = () => nuvem.ler(PESSOAL);
const naTela = (txt) => botao(txt, caixa.querySelector(".mc-tela"));
const catNa = (id) => doc().categorias.find((c) => c.id === id);
const cofre = () => [
  ...nuvem.historico,
  ...Object.keys(localStorage).filter((k) => k.startsWith("fc-hist-fila:")).flatMap((k) => JSON.parse(localStorage.getItem(k) || "[]")),
];

async function montar() {
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(React.createElement(Shell, { perfil: "joel" })); });
  await andar(3000);
}
async function abrirCategorias() {
  await act(async () => { window.dispatchEvent(new CustomEvent("oink-abrir", { detail: "categorias" })); });
  await andar(100);
  expect(caixa.querySelector(".mc-tela")).toBeTruthy();
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-09T15:00:00.000Z") });
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("fc-aba", "pessoal");
  localStorage.setItem("oink-novidades-vista", VERSAO); // só o teste das novidades mostra o cartão
  nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
  nuvem.por(PESSOAL, JSON.parse(JSON.stringify(DOC)), T0);
});
afterEach(async () => {
  await act(async () => { raiz?.unmount(); });
  caixa?.remove();
  raiz = null;
  vi.useRealTimers();
});

describe("2 · arquivar várias categorias", () => {
  it("arquiva só as marcadas, não toca nos lançamentos, registra no cofre e o Desfazer volta", async () => {
    await montar();
    await abrirCategorias();
    await clicar(botao("Selecionar", caixa.querySelector(".mc-tela")));
    await clicar(naTela("Shopee"));
    await clicar(naTela("Koin - Ifood"));
    await clicar(naTela("Sobra do mês"));
    await clicar(naTela("Sobra do mês")); // desmarca
    const arquivar = botao("Arquivar 2");
    expect(arquivar).toBeTruthy();
    await clicar(arquivar);
    await andar(3000);
    expect(catNa("c-shop").arquivada).toBe(true);
    expect(catNa("c-koin").arquivada).toBe(true);
    expect(catNa("c-sobra").arquivada).toBe(false);
    expect(catNa("c-merc").arquivada).toBe(false);
    expect(catNa("c-wise").arquivada).toBe(true);
    // nada além do campo "arquivada" mudou
    for (const c of DOC.categorias) expect({ ...catNa(c.id), arquivada: c.arquivada }).toEqual(c);
    expect(doc().lancamentos).toEqual(DOC.lancamentos);
    const reg = cofre().find((r) => r.acao === "cat:mudou");
    expect(reg.resumo).toContain("arquivou 2 categorias");
    expect(reg.antes.map((c) => c.id).sort()).toEqual(["c-koin", "c-shop"]);
    expect(reg.depois.every((c) => c.arquivada)).toBe(true);
    // Desfazer (dentro dos 10 s)
    await clicar(botao("Desfazer"));
    await andar(3000);
    expect(catNa("c-shop").arquivada).toBe(false);
    expect(catNa("c-koin").arquivada).toBe(false);
    expect(doc().categorias).toEqual(DOC.categorias);
    expect(doc().lancamentos).toEqual(DOC.lancamentos);
    expect(cofre().some((r) => r.acao === "cat:desfez")).toBe(true);
  });

  it("desarquiva várias pela lista de Arquivadas, e marcar uma arquivada limpa as ativas", async () => {
    await montar();
    await abrirCategorias();
    await clicar(botao("Selecionar", caixa.querySelector(".mc-tela")));
    await clicar(naTela("Mercado"));
    await clicar(naTela("Arquivadas"));
    await clicar(naTela("Wise Card"));
    expect(botao("Desarquivar 1")).toBeTruthy();
    expect(botao("Arquivar 1")).toBeFalsy();
    await clicar(botao("Desarquivar 1"));
    await andar(3000);
    expect(catNa("c-wise").arquivada).toBe(false);
    expect(catNa("c-merc").arquivada).toBe(false);
    expect(doc().lancamentos).toEqual(DOC.lancamentos);
  });
});

describe("3 · criar categoria na hora de lançar", () => {
  async function abrirSeletor() {
    await act(async () => { window.dispatchEvent(new Event("oink-novo")); });
    await andar(100);
    await clicar(caixa.querySelector(".mc-lv-todas")); // no celular o lançar mostra as mais usadas + "Todas"
    expect(document.querySelector(".mc-modal-lista")).toBeTruthy();
  }

  it("digitou um nome que não existe: cria uma vez, já escolhida no lançamento", async () => {
    await montar();
    await abrirSeletor();
    expect(botao("Nova categoria", document.querySelector(".mc-modal-lista"))).toBeTruthy();
    await digitar(document.querySelector(".mc-modal-lista .mc-busca input"), "Farmácia");
    await clicar(botao("Criar “Farmácia”"));
    const nome = document.querySelector(".mc-modal-lista input.mc-inp");
    expect(nome.value).toBe("Farmácia");
    const criar = botao("Criar e usar");
    await act(async () => { criar.click(); criar.click(); }); // dois toques rápidos
    await andar(3000);
    const farm = doc().categorias.filter((c) => c.nome === "Farmácia");
    expect(farm.length).toBe(1);
    expect(farm[0].tipo).toBe("despesa");
    expect(farm[0].arquivada).toBe(false);
    expect(caixa.querySelector(".mc-lv-cat.on").textContent).toContain("Farmácia");
    expect(document.querySelector(".mc-modal-lista")).toBe(null);
    // as outras categorias e os lançamentos ficaram como estavam
    expect(doc().categorias.filter((c) => c.nome !== "Farmácia")).toEqual(DOC.categorias);
    expect(doc().lancamentos).toEqual(DOC.lancamentos);
    expect(cofre().some((r) => r.acao === "cat:mudou" && r.resumo.includes("criou a categoria Farmácia"))).toBe(true);
  });

  it("nome que já existe não vira outra categoria", async () => {
    await montar();
    await abrirSeletor();
    await digitar(document.querySelector(".mc-modal-lista .mc-busca input"), "mercado");
    expect(botao("Criar “")).toBeFalsy(); // já existe "Mercado": nem oferece
    await digitar(document.querySelector(".mc-modal-lista .mc-busca input"), "");
    await clicar(botao("Nova categoria", document.querySelector(".mc-modal-lista")));
    await digitar(document.querySelector(".mc-modal-lista input.mc-inp"), "  MERCADO ");
    await clicar(botao("Criar e usar"));
    await andar(3000);
    expect(doc().categorias).toEqual(DOC.categorias);
    expect(caixa.querySelector(".mc-lv-cat.on").textContent).toContain("Mercado");
  });

  it("desistir do lançamento depois de criar não apaga a categoria nem lança nada", async () => {
    await montar();
    await abrirSeletor();
    await digitar(document.querySelector(".mc-modal-lista .mc-busca input"), "Pets");
    await clicar(botao("Criar “Pets”"));
    await clicar(botao("Criar e usar"));
    await clicar(caixa.querySelector('.mc-form [aria-label="Fechar"]'));
    await andar(3000);
    expect(doc().categorias.filter((c) => c.nome === "Pets").length).toBe(1);
    expect(doc().lancamentos).toEqual(DOC.lancamentos);
  });
});

describe("4 · novidades", () => {
  it("aparece uma vez por aparelho (com o tutorial desta versão já visto) e Configurações → Novidades abre o tutorial", async () => {
    localStorage.removeItem("oink-novidades-vista");
    localStorage.setItem(CHAVE_BOAS, VERSAO_BOAS);
    await montar();
    expect(document.querySelector(".nv-card")).toBeTruthy();
    expect(document.querySelector(".nv-card").textContent).toContain("Seus dados mais protegidos");
    await clicar(botao("Entendi"));
    expect(document.querySelector(".nv-card")).toBe(null);
    expect(localStorage.getItem("oink-novidades-vista")).toBe(VERSAO);
    // abre de novo: não aparece mais sozinho
    await act(async () => { raiz.unmount(); });
    caixa.remove();
    await montar();
    expect(document.querySelector(".nv-card")).toBe(null);
    // Configurações → Novidades: nesta versão abre o tutorial de boas-vindas
    await act(async () => { window.dispatchEvent(new Event("oink-novidades")); });
    expect(document.querySelector(".bv [role=dialog]")).toBeTruthy();
    // nenhum dado foi gravado por causa disso
    expect(doc()).toEqual(DOC);
  });

  it("cada um vê só a novidade da conta dele", async () => {
    localStorage.removeItem("oink-novidades-vista");
    localStorage.setItem(CHAVE_BOAS, VERSAO_BOAS);
    caixa = document.createElement("div");
    document.body.appendChild(caixa);
    raiz = createRoot(caixa);
    await act(async () => { raiz.render(React.createElement(Shell, { perfil: "antonio" })); });
    await andar(3000);
    const card = document.querySelector(".nv-card");
    expect(card.textContent).toContain("Ícones novos");
    expect(card.textContent).not.toContain("Na Casa, um botão");
    expect(card.textContent).not.toContain("Seus dados mais protegidos");
  });
});
