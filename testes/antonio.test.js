// @vitest-environment jsdom
// O Antonio usa o mesmo Oink, só com a Minhas contas DELE (pedido de 2026-12-06).
// Aqui, com a nuvem de mentira: entrando como o Antonio, o app não lê nem grava
// NENHUMA linha do Joel (nem a Casa, nem os Investimentos, nem a Minhas contas dele),
// nem no cofre; e entrando como o Joel, tudo continua como antes.
// (A trava de verdade é no banco: supabase-regras-antonio.sql. Isto garante que o
// app nem TENTA — se tentasse, o banco recusaria e apareceria tela de erro.)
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
      getSession: () => Promise.resolve({ data: { session: { user: { email: globalThis.__emailDaSessao } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: () => Promise.resolve({}),
    },
  },
}));
const { perfilDoEmail, emailPodeEntrar, chavePessoalDoAntonio, PREFIXO_ANTONIO } = await import("../src/perfil.js");
const { default: Shell, CHAVE_PESSOAL_ANTONIO } = await import("../src/Shell.jsx");
const { default: Configuracoes } = await import("../src/Configuracoes.jsx");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
URL.createObjectURL = () => "blob:teste";
URL.revokeObjectURL = () => {};

// as linhas do Joel que existem na nuvem de mentira (as de teste, que é o que o app usa em DEV)
const DO_JOEL = {
  "financas-casa-teste": { anos: [], marca: "casa do joel" },
  "financas-pessoal-teste": { v: 1, categorias: [], lancamentos: [{ id: "j1", desc: "do joel", valor: 10, data: "2026-12-01", tipo: "despesa" }] },
  "financas-invest-teste": { v: 1, investimentos: [], metas: [] },
  "financas-calc-teste": { atual: {}, cenarios: [] },
  "jnf-financeiro-v1": { marca: "ritmo do joel" },
};
const T0 = "2026-12-01T12:00:00.000Z";

let nuvem, raiz, caixa;
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const doAntonio = (id) => typeof id === "string" && id.startsWith(PREFIXO_ANTONIO);
const idsPedidos = () => nuvem.pedidos.map((p) => p.id);
const chavesNoCofre = () => [
  ...nuvem.historico.map((r) => r.chave),
  ...Object.keys(localStorage).filter((k) => k.startsWith("fc-hist-fila:")).flatMap((k) => JSON.parse(localStorage.getItem(k) || "[]").map((r) => r.chave)),
];

async function montar(elemento) {
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(elemento); });
  await andar(3000);
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-06T15:00:00.000Z") });
  localStorage.clear();
  sessionStorage.clear();
  nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
  for (const [id, d] of Object.entries(DO_JOEL)) nuvem.por(id, d, T0);
});
afterEach(async () => {
  await act(async () => { raiz?.unmount(); });
  caixa?.remove();
  raiz = null;
  vi.useRealTimers();
});

describe("quem é quem (perfil pelo e-mail)", () => {
  it("o Joel e o Antonio entram; qualquer outro e-mail não", () => {
    expect(perfilDoEmail("joel.netomga@gmail.com")).toBe("joel");
    expect(perfilDoEmail("  AV.Cardoso123@gmail.com ")).toBe("antonio");
    expect(perfilDoEmail("alguem@gmail.com")).toBe(null);
    expect(perfilDoEmail("")).toBe(null);
    expect(perfilDoEmail(undefined)).toBe(null);
    expect(emailPodeEntrar("av.cardoso123@gmail.com")).toBe(true);
    expect(emailPodeEntrar("joel.netomga@gmail.com.br")).toBe(false);
  });
  it("as linhas do Antonio sempre começam com o prefixo que o banco libera pra ele, e nunca são do Joel", () => {
    const chaves = [chavePessoalDoAntonio({ dev: false, beta: false }), chavePessoalDoAntonio({ dev: true }), chavePessoalDoAntonio({ beta: true }), CHAVE_PESSOAL_ANTONIO];
    for (const c of chaves) {
      expect(c.startsWith("financas-pessoal-antonio")).toBe(true);
      expect(["financas-pessoal-v1", "financas-casa-data-v3", "financas-invest-v1", "financas-calc-v1"]).not.toContain(c);
    }
    expect(chavePessoalDoAntonio({ dev: false, beta: false })).toBe("financas-pessoal-antonio");
  });
});

describe("entrando como o Antonio", () => {
  it("só a Minhas contas aparece, e o app só lê/grava linhas e cofre dele", async () => {
    await montar(React.createElement(Shell, { perfil: "antonio" }));
    // (textContent inteiro pega até comentário de CSS; olha só as abas e o que está montado)
    const abas = [...caixa.querySelectorAll("nav button")].map((b) => b.textContent);
    expect(abas.length).toBe(1);
    expect(abas.join(" ")).not.toMatch(/Casa|Invest/);
    expect(caixa.querySelector(".fc-app, .iv-wrap")).toBe(null);
    expect(caixa.querySelectorAll(".o-aba").length).toBe(1);
    // nenhum pedido à nuvem fora das linhas dele
    expect(idsPedidos().length).toBeGreaterThan(0);
    expect(idsPedidos().filter((id) => !doAntonio(id))).toEqual([]);
    // as linhas do Joel ficaram intactas e nem foram lidas
    for (const [id, d] of Object.entries(DO_JOEL)) expect(nuvem.ler(id)).toEqual(d);
    // a dele nasceu com as categorias padrão e sem nenhum lançamento (nada do Joel copiado)
    const dele = nuvem.ler(CHAVE_PESSOAL_ANTONIO);
    expect(dele).toBeTruthy();
    expect(dele.categorias.length).toBeGreaterThan(0);
    expect(dele.lancamentos).toEqual([]);
    expect(chavesNoCofre().filter((c) => !doAntonio(c))).toEqual([]);
  });

  it("Configurações: backup e restaurar só mexem na Minhas contas dele, mesmo com um backup do Joel", async () => {
    nuvem.por(CHAVE_PESSOAL_ANTONIO, { v: 1, categorias: [], lancamentos: [] }, T0);
    await montar(React.createElement(Configuracoes, { chaveCasa: null, chavePessoal: CHAVE_PESSOAL_ANTONIO, chaveInvest: null, larga: false, onFechar: () => {} }));
    const botao = (txt) => [...caixa.querySelectorAll("button")].find((b) => b.textContent.includes(txt));
    expect(caixa.querySelector(".cf-tela").innerText ?? "").not.toContain("Contas da casa");
    expect([...caixa.querySelectorAll(".cf-item")].map((e) => e.textContent).join(" ")).not.toMatch(/Contas da casa|Investimentos/);
    // baixar backup de tudo
    await act(async () => { botao("Baixar").click(); });
    await andar(200);
    // restaurar um backup COMPLETO do Joel (casa + pessoal + invest)
    const arq = new File([JSON.stringify({ app: "oink", versao: 1, criadoEm: T0, abas: {
      casa: { dados: { anos: [], marca: "casa do arquivo" } },
      pessoal: { dados: { v: 1, categorias: [], lancamentos: [], marca: "pessoal do arquivo" } },
      invest: { dados: { v: 1, investimentos: [], metas: [], marca: "invest do arquivo" } } } })], "oink-backup.json", { type: "application/json" });
    const campo = caixa.querySelector('input[type="file"]');
    Object.defineProperty(campo, "files", { configurable: true, value: [arq] });
    await act(async () => { campo.dispatchEvent(new Event("change", { bubbles: true })); });
    for (let i = 0; i < 50 && !caixa.querySelector(".cf-modal"); i++) await andar(20);
    const modal = caixa.querySelector(".cf-modal");
    expect(modal.textContent).toContain("Minhas contas");
    expect(modal.textContent).not.toContain("Contas da casa");
    expect(modal.textContent).not.toContain("Investimentos");
    await act(async () => { caixa.querySelector(".cf-b-verm").click(); });
    await andar(31000);
    expect(nuvem.ler(CHAVE_PESSOAL_ANTONIO).marca).toBe("pessoal do arquivo");
    expect(idsPedidos().filter((id) => !doAntonio(id))).toEqual([]);
    expect(nuvem.ids().filter((k) => k.includes("-antes-")).every(doAntonio)).toBe(true);
    for (const [id, d] of Object.entries(DO_JOEL)) expect(nuvem.ler(id)).toEqual(d);
    expect(chavesNoCofre().filter((c) => !doAntonio(c))).toEqual([]);
  });
});

describe("entrando como o Joel", () => {
  it("as três abas continuam, nas linhas de sempre, e a do Antonio nem é lida", async () => {
    await montar(React.createElement(Shell, { perfil: "joel" }));
    expect(caixa.querySelectorAll(".sh-baixo-abas button").length).toBe(3);
    const ids = new Set(idsPedidos());
    expect(ids.has("financas-casa-teste")).toBe(true);
    expect(ids.has("financas-pessoal-teste")).toBe(true);
    expect(ids.has("financas-invest-teste")).toBe(true);
    expect([...ids].some(doAntonio)).toBe(false);
  });
  it("perfil desconhecido não abre nada", async () => {
    await montar(React.createElement(Shell, { perfil: "outro" }));
    expect(caixa.textContent).toBe("");
    expect(nuvem.pedidos.length).toBe(0);
  });
});
