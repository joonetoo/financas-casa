// @vitest-environment jsdom
// Os botões de filtro da Minhas contas (2026-12-23), com dados inventados e nuvem de mentira:
// "A pagar" mostra só dívida em aberto, "A receber" só entrada em aberto. Filtrar não grava nada.
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { it, expect, afterEach, vi } from "vitest";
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

vi.setConfig({ testTimeout: 20000 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

const PESSOAL = "financas-pessoal-teste";
const lanc = (id, tipo, desc, valor, pago, extra) => ({ id, tipo, desc, valor, pago, data: "2026-12-05", catId: null, obs: "", ...extra });
const DOC = {
  v: 1,
  categorias: [],
  lancamentos: [
    lanc("l1", "despesa", "Luz inventada", 100, false),
    lanc("l2", "despesa", "Feira inventada", 80, true),
    lanc("l3", "receita", "Trabalho a entrar", 500, false),
    lanc("l4", "receita", "Trabalho recebido", 300, true),
    lanc("l5", "despesa", "Emprestado fora da soma", 40, false, { foraSoma: true }),
  ],
};

let raiz, caixa;
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
afterEach(async () => {
  await act(async () => { raiz?.unmount(); });
  caixa?.remove();
  vi.useRealTimers();
});

it("cada botão mostra só o que deve, a soma bate e nada é gravado", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-09T15:00:00.000Z") });
  localStorage.clear();
  localStorage.setItem("fc-aba", "pessoal");
  localStorage.setItem("oink-novidades-vista", VERSAO);
  const nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
  nuvem.por(PESSOAL, JSON.parse(JSON.stringify(DOC)), "2026-12-01T12:00:00.000Z");
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(React.createElement(Shell, { perfil: "joel" })); });
  await andar(3000);

  const chips = () => [...caixa.querySelectorAll(".mc-chip[data-f]")];
  expect(chips().map((b) => b.textContent)).toEqual(["Todas", "A pagar", "A receber", "Pagas"]);

  const filtrar = async (txt) => {
    await act(async () => { chips().find((b) => b.textContent === txt).click(); });
    await andar(50);
    const lista = caixa.querySelector(".mc-lista-anim").textContent;
    return {
      linhas: DOC.lancamentos.filter((l) => lista.includes(l.desc)).map((l) => l.id),
      soma: caixa.querySelector(".mc-filtro-tot")?.textContent,
    };
  };

  expect(await filtrar("A pagar")).toEqual({ linhas: ["l1", "l5"], soma: "Neste filtro: −100,00" });
  expect(await filtrar("A receber")).toEqual({ linhas: ["l3"], soma: "Neste filtro: +500,00" });
  expect(await filtrar("Pagas")).toEqual({ linhas: ["l2", "l4"], soma: "Neste filtro: −80,00 · +300,00" });
  expect(await filtrar("Todas")).toEqual({ linhas: ["l1", "l2", "l3", "l4", "l5"], soma: undefined });
  expect(nuvem.ler(PESSOAL)).toEqual(DOC);
});
