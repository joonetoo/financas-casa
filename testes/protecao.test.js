// @vitest-environment jsdom
// Rede de proteção (2026-12-18), com a nuvem de mentira (nenhum dado de verdade):
// se uma aba quebra por erro de programação, só ela mostra o aviso; as outras seguem
// funcionando. "Tentar de novo" só recarrega quando tudo já está salvo.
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
// a aba Investimentos quebra ao montar (de propósito)
vi.mock("../src/invest/Investimentos.jsx", () => ({
  default: () => { throw new Error("quebrou de propósito"); },
}));
const { default: Shell } = await import("../src/Shell.jsx");
const { Protecao } = await import("../src/tema.jsx");
const { registrarSalvamento } = await import("../src/salvamento.js");
const { VERSAO } = await import("../src/Novidades.jsx");

vi.setConfig({ testTimeout: 20000 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

let nuvem, raiz, caixa;
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const botao = (txt) => [...caixa.querySelectorAll("button")].find((b) => b.textContent.trim().includes(txt));

async function montar(elemento) {
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(elemento); });
  await andar(3000);
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-09T15:00:00.000Z") });
  vi.spyOn(console, "error").mockImplementation(() => {});
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("fc-aba", "pessoal");
  localStorage.setItem("oink-novidades-vista", VERSAO);
  nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
});
afterEach(async () => {
  await act(async () => { raiz?.unmount(); });
  caixa?.remove();
  raiz = null;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("rede de proteção", () => {
  it("uma aba quebrada não derruba as outras", async () => {
    await montar(React.createElement(Shell, { perfil: "joel" }));
    // a aba quebrada mostra o aviso, dizendo que os dados estão seguros
    expect(caixa.textContent).toContain("Algo deu errado em Investimentos");
    expect(caixa.textContent).toContain("Seus dados estão seguros");
    // as outras continuam montadas e funcionando
    expect(caixa.querySelector(".mc-wrap")).toBeTruthy(); // Minhas contas
    expect(caixa.querySelector(".fc-wrap")).toBeTruthy(); // Contas da casa
    expect(caixa.textContent).not.toContain("Algo deu errado em Minhas contas");
    expect(caixa.textContent).not.toContain("Algo deu errado em Contas da casa");
    // e a quebra não gravou nada em lugar nenhum
    expect(nuvem.pedidos.filter((p) => p.tipo !== "ler" && p.tipo !== "inserir")).toHaveLength(0);
  });

  it("sem rede de proteção, o mesmo erro derrubaria a tela inteira (prova de que ela é que segura)", async () => {
    const Quebra = () => { throw new Error("quebrou"); };
    caixa = document.createElement("div");
    document.body.appendChild(caixa);
    raiz = createRoot(caixa);
    let erro = null;
    try {
      await act(async () => { raiz.render(React.createElement("div", null, React.createElement("p", null, "outra aba"), React.createElement(Quebra))); });
    } catch (e) { erro = e; }
    expect(erro?.message).toBe("quebrou");
    expect(caixa.textContent).not.toContain("outra aba"); // o React desmonta tudo: tela branca
  });

  it("Tentar de novo: com alteração ainda sem salvar, não recarrega e explica", async () => {
    const sair = registrarSalvamento(() => ({ ocupado: true, erro: false }));
    const Quebra = () => { throw new Error("quebrou"); };
    await montar(React.createElement(Protecao, { onde: "Minhas contas" }, React.createElement(Quebra)));
    expect(caixa.textContent).toContain("Algo deu errado em Minhas contas");
    await act(async () => { botao("Tentar de novo").click(); });
    expect(caixa.textContent).toContain("Esperando as outras abas terminarem de salvar");
    await andar(6500);
    expect(caixa.textContent).toContain("Não recarreguei");
    sair();
  });

  it("a rede geral (fora do Shell) traz as próprias cores e diz que os dados estão seguros", async () => {
    const Quebra = () => { throw new Error("quebrou"); };
    await montar(React.createElement(Protecao, null, React.createElement(Quebra)));
    expect(caixa.textContent).toContain("Algo deu errado no app");
    expect(caixa.textContent).toContain("Seus dados estão seguros");
    expect(caixa.querySelector("style")).toBeTruthy();
  });
});
