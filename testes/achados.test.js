// @vitest-environment jsdom
// Achados menores da auditoria de 2026-12-18, com a nuvem de mentira (nenhum dado de verdade):
//  · "Voltar como estava" não aparece em registro que não guardou o antes/depois
//    (restaurou backup, apagou tudo), em vez de dizer "voltou" sem mudar nada;
//  · "Último backup" das Configurações pergunta ao cofre (vale pra todos os aparelhos),
//    e só cai na marca deste aparelho quando não dá pra perguntar.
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
const { podeVoltar } = await import("../src/pessoal/logica.js");
const { default: MinhasContas } = await import("../src/pessoal/MinhasContas.jsx");
const { default: Configuracoes } = await import("../src/Configuracoes.jsx");

vi.setConfig({ testTimeout: 20000 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

const PESSOAL = "t-pessoal", CASA = "t-casa";
const T0 = "2026-12-01T12:00:00.000Z";
const lanc = { id: "l1", tipo: "despesa", desc: "Feira", valor: 80, data: "2026-12-04", catId: null, pago: false, obs: "" };
const DOC = { v: 1, categorias: [], lancamentos: [{ ...lanc, valor: 90 }] };

let nuvem, raiz, caixa;
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
async function montar(el) {
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(el); });
  await andar(1500);
}
const ev = (acao, extra = {}) => ({ chave: PESSOAL, quando: "2026-12-08T10:00:00.000Z", aparelho: "Mac", acao, resumo: `Você fez ${acao}`, ...extra });

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-09T15:00:00.000Z") });
  localStorage.clear();
  sessionStorage.clear();
  nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
});
afterEach(async () => {
  await act(async () => { raiz?.unmount(); });
  caixa?.remove();
  raiz = null;
  vi.useRealTimers();
});

describe("Voltar como estava", () => {
  it("podeVoltar: só lançamentos/categorias com antes ou depois guardado", () => {
    expect(podeVoltar({ acao: "lanc:mudou", antes: [lanc], depois: [lanc] })).toBe(true);
    expect(podeVoltar({ acao: "lanc:lancou", antes: [], depois: [lanc] })).toBe(true);
    expect(podeVoltar({ acao: "cat:mudou", antes: [], depois: [{ id: "c" }] })).toBe(true);
    expect(podeVoltar({ acao: "geral:restaurou" })).toBe(false);
    expect(podeVoltar({ acao: "geral:zerou" })).toBe(false);
    expect(podeVoltar({ acao: "foto", depois: { v: 1 } })).toBe(false);
    expect(podeVoltar({ acao: "lanc:mudou" })).toBe(false);
    expect(podeVoltar({ acao: "lanc:mudou", antes: [], depois: [] })).toBe(false);
    expect(podeVoltar(null)).toBe(false);
  });

  it("no registro, restaurar e apagar tudo não têm o botão; um lançamento mudado tem e volta de verdade", async () => {
    nuvem.por(PESSOAL, DOC, T0);
    nuvem.historico.push(
      ev("geral:restaurou", { quando: "2026-12-08T09:00:00.000Z", resumo: "Você restaurou o backup x.json" }),
      ev("geral:zerou", { quando: "2026-12-08T09:30:00.000Z", resumo: "Você apagou todos os 3 lançamentos" }),
      ev("lanc:mudou", { quando: "2026-12-08T10:00:00.000Z", resumo: "Você mudou Feira", antes: [lanc], depois: [{ ...lanc, valor: 90 }] }),
    );
    await montar(React.createElement(MinhasContas, { chave: PESSOAL, ativo: true, larga: true }));
    await act(async () => { window.dispatchEvent(new CustomEvent("oink-abrir", { detail: "atividades" })); });
    await andar(300);
    const cartoes = [...caixa.querySelectorAll(".mc-ev")];
    const de = (txt) => cartoes.find((c) => c.textContent.includes(txt));
    expect(de("restaurou o backup")).toBeTruthy();
    expect(de("restaurou o backup").querySelector(".mc-voltar")).toBeNull();
    expect(de("apagou todos os 3")).toBeTruthy();
    expect(de("apagou todos os 3").querySelector(".mc-voltar")).toBeNull();
    const voltar = de("mudou Feira").querySelector(".mc-voltar");
    expect(voltar).toBeTruthy();
    await act(async () => { voltar.click(); });
    await andar(1500);
    expect(nuvem.ler(PESSOAL).lancamentos[0].valor).toBe(80);
  });
});

describe("Último backup nas Configurações", () => {
  const abrirConfig = () => montar(React.createElement(Configuracoes, { chaveCasa: CASA, chavePessoal: PESSOAL, chaveInvest: null, chaveCalc: null, larga: false, onFechar: () => {} }));
  const textoBackup = () => caixa.querySelector(".cf-status small").textContent;

  it("aparelho sem marca nenhuma, mas o cofre tem a foto de hoje (feita no outro aparelho): diz hoje", async () => {
    nuvem.historico.push({ chave: PESSOAL, acao: "foto", quando: "2026-12-09T11:00:00.000Z", resumo: "Backup do dia" });
    nuvem.historico.push({ chave: CASA, acao: "foto", quando: "2026-12-07T11:00:00.000Z", resumo: "Backup do dia" });
    await abrirConfig();
    expect(textoBackup()).toContain("Último: hoje");
    expect(textoBackup()).not.toContain("neste aparelho");
  });

  it("a marca deste aparelho é velha, mas o cofre sabe que a última foi anteontem: mostra a do cofre", async () => {
    localStorage.setItem(`fc-backup:${PESSOAL}`, "2026-11-20");
    nuvem.historico.push({ chave: PESSOAL, acao: "foto", quando: "2026-12-07T11:00:00.000Z", resumo: "Backup do dia" });
    nuvem.historico.push({ chave: PESSOAL, acao: "lanc:mudou", quando: "2026-12-09T11:00:00.000Z", resumo: "não é foto" });
    await abrirConfig();
    expect(textoBackup()).toContain("Último: 07/12/2026");
  });

  it("cofre sem foto nenhuma: ainda não feito", async () => {
    await abrirConfig();
    expect(textoBackup()).toContain("Último: ainda não feito");
  });

  it("não deu pra perguntar ao cofre: usa a marca deste aparelho e diz que é deste aparelho", async () => {
    nuvem.falharLeituraDoCofre();
    localStorage.setItem(`fc-backup:${PESSOAL}`, "2026-12-09");
    await abrirConfig();
    expect(textoBackup()).toContain("Último: hoje (neste aparelho)");
  });
});
