// @vitest-environment jsdom
// Limpeza (etapa 5): Investimentos + Calculadora viraram um pedaço à parte (React.lazy no Shell).
// Pro Joel a aba continua montada desde o começo; o Antonio nem baixa o pedaço; se o pedaço
// não chegar, só a aba Investimentos mostra o aviso da Protecao (as outras seguem).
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
// o pedaço de Investimentos: conta quantas vezes foi pedido; pode "falhar ao baixar"
vi.mock("../src/invest/Investimentos.jsx", () => {
  globalThis.__pediuInvest = (globalThis.__pediuInvest || 0) + 1;
  return { default: ({ ativo }) => React.createElement("div", { className: "iv-montado" }, ativo ? "ativo" : "escondido") };
});

vi.setConfig({ testTimeout: 20000 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

let raiz, caixa;
async function montar(perfil) {
  vi.resetModules();
  const { default: Shell } = await import("../src/Shell.jsx");
  const { VERSAO } = await import("../src/Novidades.jsx");
  localStorage.setItem("oink-novidades-vista", VERSAO);
  localStorage.setItem("oink-boas-vindas-vista", VERSAO);
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(React.createElement(Shell, { perfil })); });
  await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("fc-aba", "pessoal");
  globalThis.__nuvemFalsa = criarNuvemFalsa();
  globalThis.__pediuInvest = 0;
});
afterEach(async () => {
  await act(async () => { raiz?.unmount(); });
  caixa?.remove();
  raiz = null;
  vi.restoreAllMocks();
});

describe("Investimentos num pedaço à parte", () => {
  it("Joel: a aba Investimentos é montada logo ao abrir, mesmo escondida (proteções rodando)", async () => {
    await montar("joel");
    expect(globalThis.__pediuInvest).toBe(1);
    expect(caixa.querySelector(".iv-montado")?.textContent).toBe("escondido");
    expect(caixa.querySelector(".mc-wrap")).toBeTruthy();
  });

  it("Antonio: o pedaço de Investimentos nem é baixado", async () => {
    await montar("antonio");
    expect(globalThis.__pediuInvest).toBe(0);
    expect(caixa.querySelector(".iv-montado")).toBeNull();
    expect(caixa.querySelector(".mc-wrap")).toBeTruthy();
  });

  it("pedaço não chegou: só Investimentos mostra o aviso; Minhas contas e Casa seguem", async () => {
    // (fica por último: troca o pedaço por um que falha ao baixar)
    vi.doMock("../src/invest/Investimentos.jsx", () => { throw new Error("Failed to fetch dynamically imported module"); });
    await montar("joel");
    expect(caixa.textContent).toContain("Algo deu errado em Investimentos");
    expect(caixa.querySelector(".mc-wrap")).toBeTruthy();
    expect(caixa.querySelector(".fc-wrap")).toBeTruthy();
    expect(caixa.textContent).not.toContain("Algo deu errado em Minhas contas");
  });
});
