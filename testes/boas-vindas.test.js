// @vitest-environment jsdom
// Boas-vindas ao novo Oink (proposta de dezembro, 19/12/2026), com a nuvem de mentira (nenhum dado de verdade):
//  - aparece uma vez por aparelho depois de entrar; pular, Esc e terminar marcam como visto e não volta;
//  - o Joel vê 5 telas, o Antonio 4 (sem a da Casa), cada um com o próprio nome e a conta certa de telas;
//  - o aviso de festa pendente vem antes; o cartão de Novidades não aparece logo depois;
//  - Configurações → Novidades abre o tutorial de novo; nada é gravado na nuvem por causa dele.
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
// o tutorial é a novidade da versão de 19/12: aqui o app faz de conta que ainda está nela
vi.mock("../src/Novidades.jsx", async (original) => {
  const V = "2026-12-19", K = "oink-novidades-vista";
  return { ...(await original()), VERSAO: V, novidadesPendentes: () => localStorage.getItem(K) !== V, marcarNovidadesVistas: () => localStorage.setItem(K, V) };
});
const { default: Shell } = await import("../src/Shell.jsx");
const { VERSAO } = await import("../src/Novidades.jsx");
const { CHAVE_BOAS, VERSAO_BOAS, telasDe, boasPendentes, tutorialDaVersao } = await import("../src/BoasVindas.jsx");

vi.setConfig({ testTimeout: 20000 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

const PESSOAL = "financas-pessoal-teste";
const T0 = "2026-12-01T12:00:00.000Z";
const DOC = {
  v: 1,
  categorias: [{ id: "c-merc", tipo: "despesa", nome: "Mercado", icone: "etiqueta", cor: "#3FA98C", arquivada: false }],
  lancamentos: [{ id: "l1", tipo: "despesa", desc: "Feira", valor: 80, data: "2026-12-04", catId: "c-merc", pago: false, obs: "" }],
};

let nuvem, raiz, caixa;
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const botao = (txt) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim() === txt);
const clicar = async (el) => { expect(el, "botão não achado").toBeTruthy(); await act(async () => { el.click(); }); await andar(400); };
const tecla = async (key, extra = {}) => { await act(async () => { window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, ...extra })); }); await andar(400); };
const dialogo = () => document.querySelector(".bv [role=dialog]");
const titulo = () => document.querySelector("#bv-tit")?.textContent;

async function montar(perfil = "joel", quando = new Date("2026-12-19T15:00:00")) {
  vi.useFakeTimers({ now: quando });
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(React.createElement(Shell, { perfil })); });
  await andar(3000);
}
async function desmontar() {
  await act(async () => { raiz?.unmount(); });
  caixa?.remove();
  raiz = null;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("fc-aba", "pessoal");
  nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
  nuvem.por(PESSOAL, JSON.parse(JSON.stringify(DOC)), T0);
});
afterEach(async () => {
  await desmontar();
  vi.useRealTimers();
});

describe("telas de cada um", () => {
  it("Joel: 5 telas, o nome dele e 'quatro telas'; Antonio: 4 telas sem a Casa, o nome dele e 'três telas'", () => {
    expect(tutorialDaVersao()).toBe(true);
    expect(VERSAO_BOAS).toBe(VERSAO);
    const j = telasDe("joel");
    expect(j.map((t) => t.titulo)).toEqual([
      "Bem-vindo ao novo Oink", "Trocar o valor com um toque", "Lançar começa pelo valor",
      "Na Casa, um botão só para lançar", "O porquinho acompanha o seu mês",
    ]);
    expect(j[0].texto).toMatch(/^Oi, Joel\. /);
    expect(j[0].texto).toContain("em quatro telas.");
    const a = telasDe("antonio");
    expect(a.length).toBe(4);
    expect(a.some((t) => t.id === "casa")).toBe(false);
    expect(a[0].texto).toMatch(/^Oi, Antonio\. /);
    expect(a[0].texto).toContain("em três telas.");
  });
});

describe("no app", () => {
  it("aparece uma vez depois de entrar; terminar marca como visto, não volta e não grava nada na nuvem", async () => {
    const antes = JSON.stringify(nuvem.ler(PESSOAL));
    await montar("joel");
    expect(dialogo()).toBeTruthy();
    expect(dialogo().getAttribute("aria-modal")).toBe("true");
    expect(dialogo().getAttribute("aria-labelledby")).toBe("bv-tit");
    expect(document.querySelector(".nv-card")).toBe(null);
    expect(titulo()).toBe("Bem-vindo ao novo Oink");
    expect(dialogo().textContent).toContain("Oi, Joel.");
    expect(dialogo().textContent).toContain("1 de 5");
    expect(document.querySelectorAll(".bv-bolinhas i").length).toBe(5);
    expect(botao("Voltar")).toBeFalsy(); // primeira tela: sem Voltar
    expect(document.activeElement.textContent).toBe("Ver o que mudou");
    await clicar(botao("Ver o que mudou"));
    expect(titulo()).toBe("Trocar o valor com um toque");
    expect(document.querySelector('.bv-voltar[aria-label="Voltar"]')).toBeTruthy();
    await clicar(document.querySelector(".bv-voltar"));
    expect(titulo()).toBe("Bem-vindo ao novo Oink");
    for (let n = 0; n < 4; n++) await clicar(document.querySelector(".bv-ok"));
    expect(titulo()).toBe("O porquinho acompanha o seu mês");
    expect(botao("Pular")).toBeFalsy(); // na última não tem Pular
    expect(dialogo().textContent).toContain("Para rever depois: Configurações, Novidades.");
    expect(dialogo().querySelectorAll(".bv-pq").length).toBe(2); // feliz e susto
    await clicar(botao("Começar a usar"));
    expect(dialogo()).toBe(null);
    expect(document.querySelector(".nv-card")).toBe(null); // nunca o cartão logo depois
    expect(localStorage.getItem(CHAVE_BOAS)).toBe(VERSAO_BOAS);
    expect(boasPendentes()).toBe(false);
    await desmontar();
    await montar("joel");
    expect(dialogo()).toBe(null);
    expect(document.querySelector(".nv-card")).toBe(null);
    expect(JSON.stringify(nuvem.ler(PESSOAL))).toBe(antes);
  });

  it("pular marca como visto e o cartão de Novidades não aparece depois", async () => {
    await montar("joel");
    await clicar(botao("Ver o que mudou"));
    await clicar(botao("Pular"));
    expect(dialogo()).toBe(null);
    expect(document.querySelector(".nv-card")).toBe(null);
    expect(localStorage.getItem(CHAVE_BOAS)).toBe(VERSAO_BOAS);
    expect(localStorage.getItem("oink-novidades-vista")).toBe(VERSAO);
  });

  it("teclado: setas trocam de tela, Tab fica preso dentro, Esc pula e marca como visto", async () => {
    await montar("joel");
    await tecla("ArrowRight");
    expect(titulo()).toBe("Trocar o valor com um toque");
    await tecla("ArrowRight");
    await tecla("ArrowLeft");
    expect(titulo()).toBe("Trocar o valor com um toque");
    // Tab no último botão volta pro primeiro (Voltar); Shift+Tab no primeiro vai pro último (Pular)
    botao("Pular").focus();
    await tecla("Tab");
    expect(document.activeElement.getAttribute("aria-label")).toBe("Voltar");
    await tecla("Tab", { shiftKey: true });
    expect(document.activeElement.textContent).toBe("Pular");
    await tecla("Escape");
    expect(dialogo()).toBe(null);
    expect(localStorage.getItem(CHAVE_BOAS)).toBe(VERSAO_BOAS);
  });

  it("Antonio: 4 telas, sem a da Casa, com o nome dele", async () => {
    await montar("antonio");
    expect(dialogo().textContent).toContain("Oi, Antonio.");
    expect(dialogo().textContent).toContain("em três telas.");
    expect(dialogo().textContent).toContain("1 de 4");
    const vistos = [titulo()];
    for (let n = 0; n < 3; n++) { await clicar(document.querySelector(".bv-ok")); vistos.push(titulo()); }
    expect(vistos).not.toContain("Na Casa, um botão só para lançar");
    expect(vistos[3]).toBe("O porquinho acompanha o seu mês");
    expect(dialogo().textContent).toContain("4 de 4");
  });

  it("o aviso de festa pendente vem antes; o tutorial só aparece depois de fechar o aviso", async () => {
    await montar("joel", new Date("2026-12-25T09:00:00"));
    expect(document.querySelector(".fx-aviso")).toBeTruthy();
    expect(dialogo()).toBe(null);
    await clicar([...document.querySelectorAll("button")].find((b) => b.textContent.includes("Ver minhas contas")));
    expect(dialogo()).toBeTruthy();
    expect(dialogo().querySelector('.pq[data-roupa="natal"]')).toBeTruthy(); // no Natal, de roupa vermelha e gorro
  });

  it("Configurações → Novidades abre o tutorial de novo; 'Ver a lista do que mudou' abre o cartão com os itens", async () => {
    localStorage.setItem(CHAVE_BOAS, VERSAO_BOAS);
    localStorage.setItem("oink-novidades-vista", VERSAO);
    await montar("joel");
    expect(dialogo()).toBe(null);
    await act(async () => { window.dispatchEvent(new Event("oink-novidades")); });
    await andar(100);
    expect(dialogo()).toBeTruthy();
    expect(document.querySelector(".nv-card")).toBe(null);
    for (let n = 0; n < 4; n++) await clicar(document.querySelector(".bv-ok"));
    await clicar(botao("Ver a lista do que mudou"));
    expect(dialogo()).toBe(null);
    expect(document.querySelector(".nv-card")).toBeTruthy();
    expect(document.querySelector(".nv-card").textContent).toContain("O que tem de novo");
  });
});
