// @vitest-environment jsdom
// Novidades da versão (24/12/2026, o quintal): o cartão aparece uma vez por aparelho, sem o tutorial de 19/12.
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { it, expect, beforeEach, afterEach, vi } from "vitest";
import { criarNuvemFalsa } from "./ajuda/nuvemFalsa.js";

vi.mock("../src/supa.js", () => ({
  EMAIL_DO_DONO: "joel@exemplo.test",
  EMAIL_DO_ANTONIO: "antonio@exemplo.test",
  supabase: {
    from: (t) => globalThis.__nuvemFalsa.supabase.from(t),
    auth: {
      getSession: () => Promise.resolve({ data: { session: { user: { email: "joel@exemplo.test" } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: () => Promise.resolve({}),
    },
  },
}));
const { default: Shell } = await import("../src/Shell.jsx");
const { VERSAO } = await import("../src/Novidades.jsx");
const { tutorialDaVersao } = await import("../src/BoasVindas.jsx");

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
  // quem já usava o Oink viu a versão de 19/12
  localStorage.setItem("oink-novidades-vista", "2026-12-19");
  localStorage.setItem("oink-boas-vindas-vista", "2026-12-19");
  nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
  nuvem.por(PESSOAL, JSON.parse(JSON.stringify(DOC)), T0);
});
afterEach(async () => { await desmontar(); vi.useRealTimers(); });

it.each(["joel", "antonio"])("%s: aparece uma vez, some no Entendi e volta por Configurações", async (perfil) => {
  expect(tutorialDaVersao()).toBe(false);
  await montar(perfil);
  expect(document.querySelector(".nv-card")?.textContent).toContain("O porquinho ganhou um quintal");
  expect(document.querySelector(".bv [role=dialog]")).toBe(null);
  await clicar(botao("Entendi"));
  expect(localStorage.getItem("oink-novidades-vista")).toBe(VERSAO);
  await desmontar();
  await montar(perfil);
  expect(document.querySelector(".nv-card")).toBe(null);
  await act(async () => { window.dispatchEvent(new Event("oink-novidades")); });
  expect(document.querySelector(".nv-card")).toBeTruthy();
});
