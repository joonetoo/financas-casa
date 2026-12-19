// @vitest-environment jsdom
// Avisos de Natal e Ano novo (2026-12-14), com datas de mentira e a nuvem de mentira (nenhum dado de verdade):
//  - as viradas de data: 30/11→01/12, 24→25/12, 26→27/12, 31/12→01/01, 06→07/01, 07→08/01 e a troca de ano;
//  - uma vez por aparelho por ano (a chave leva o ano), o ano do título é calculado;
//  - no app: aparece por cima, vem antes das Novidades, só fecha no botão e não toca em dado nenhum.
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { criarNuvemFalsa } from "./ajuda/nuvemFalsa.js";
import { avisoDoDia, avisoPendente, marcarAvisoVisto, aparenciaDoDia } from "../src/festas.js";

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

// data local (hora do aparelho), como o app usa
const dia = (a, m, d, h = 12, min = 0, s = 0) => new Date(a, m - 1, d, h, min, s);
const memoria = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), chaves: () => [...m.keys()] };
};

describe("datas de todo ano", () => {
  it("aviso de Natal: 25/12 00:00 até 31/12 23:59", () => {
    expect(avisoDoDia(dia(2026, 12, 24, 23, 59, 59))).toBe(null);
    expect(avisoDoDia(dia(2026, 12, 25, 0, 0, 0))).toMatchObject({ tipo: "natal", chave: "oink-festa-natal-2026", titulo: "Feliz Natal" });
    expect(avisoDoDia(dia(2026, 12, 27))).toMatchObject({ tipo: "natal" });
    expect(avisoDoDia(dia(2026, 12, 31, 23, 59, 59))).toMatchObject({ tipo: "natal" });
  });
  it("aviso de Ano novo: 01/01 00:00 até 07/01 23:59, com o ano calculado", () => {
    expect(avisoDoDia(dia(2027, 1, 1, 0, 0, 0))).toMatchObject({ tipo: "ano", ano: 2027, chave: "oink-festa-ano-2027", titulo: "Feliz 2027" });
    expect(avisoDoDia(dia(2027, 1, 7, 23, 59, 59))).toMatchObject({ tipo: "ano" });
    expect(avisoDoDia(dia(2027, 1, 8, 0, 0, 0))).toBe(null);
    expect(avisoDoDia(dia(2028, 1, 3))).toMatchObject({ titulo: "Feliz 2028", chave: "oink-festa-ano-2028" });
    expect(avisoDoDia(dia(2031, 12, 25))).toMatchObject({ chave: "oink-festa-natal-2031" });
  });
  it("fora das festas não tem aviso", () => {
    for (const d of [dia(2026, 11, 30), dia(2026, 12, 1), dia(2026, 12, 14), dia(2027, 2, 1), dia(2027, 6, 15)]) expect(avisoDoDia(d)).toBe(null);
  });
  it("aparência (pra quando for programada): Natal 01 a 26/12, Ano novo 27/12 a 06/01", () => {
    expect(aparenciaDoDia(dia(2026, 11, 30, 23, 59, 59))).toBe(null);
    expect(aparenciaDoDia(dia(2026, 12, 1, 0, 0, 0))).toBe("natal");
    expect(aparenciaDoDia(dia(2026, 12, 26, 23, 59, 59))).toBe("natal");
    expect(aparenciaDoDia(dia(2026, 12, 27, 0, 0, 0))).toBe("ano");
    expect(aparenciaDoDia(dia(2026, 12, 31, 23, 59, 59))).toBe("ano");
    expect(aparenciaDoDia(dia(2027, 1, 1, 0, 0, 0))).toBe("ano");
    expect(aparenciaDoDia(dia(2027, 1, 6, 23, 59, 59))).toBe("ano");
    expect(aparenciaDoDia(dia(2027, 1, 7, 0, 0, 0))).toBe(null);
  });
});

describe("uma vez por aparelho por ano", () => {
  it("depois de visto não volta no mesmo ano, mas volta no ano seguinte", () => {
    const arm = memoria();
    const a = avisoPendente(dia(2026, 12, 25), arm);
    expect(a.tipo).toBe("natal");
    marcarAvisoVisto(a, arm);
    expect(avisoPendente(dia(2026, 12, 26), arm)).toBe(null);
    expect(avisoPendente(dia(2026, 12, 31, 23, 59), arm)).toBe(null);
    // virou o ano: o aviso de Ano novo é outro
    const b = avisoPendente(dia(2027, 1, 1, 0, 0, 1), arm);
    expect(b).toMatchObject({ tipo: "ano", titulo: "Feliz 2027" });
    marcarAvisoVisto(b, arm);
    expect(avisoPendente(dia(2027, 1, 5), arm)).toBe(null);
    // no Natal seguinte aparece de novo
    expect(avisoPendente(dia(2027, 12, 25), arm)).toMatchObject({ chave: "oink-festa-natal-2027" });
    expect(arm.chaves()).toEqual(["oink-festa-natal-2026", "oink-festa-ano-2027"]);
  });
  it("sem acesso ao armazenamento do aparelho, não mostra nem quebra", () => {
    const quebrado = { getItem() { throw new Error("bloqueado"); }, setItem() { throw new Error("bloqueado"); } };
    expect(avisoPendente(dia(2026, 12, 25), quebrado)).toBe(null);
    expect(() => marcarAvisoVisto({ chave: "x" }, quebrado)).not.toThrow();
  });
});

// ---------------------------------------------------------------- no app (Shell inteiro, nuvem de mentira)

const PESSOAL = "financas-pessoal-teste";
const T0 = "2026-12-01T12:00:00.000Z";
const DOC = {
  v: 1,
  categorias: [{ id: "c-merc", tipo: "despesa", nome: "Mercado", icone: "etiqueta", cor: "#3FA98C", arquivada: false }],
  lancamentos: [{ id: "l1", tipo: "despesa", desc: "Feira", valor: 80, data: "2026-12-04", catId: "c-merc", pago: false, obs: "" }],
};
let nuvem, raiz, caixa;
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const botao = (txt) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim().includes(txt));

async function montar(quando) {
  vi.useFakeTimers({ now: quando });
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(React.createElement(Shell, { perfil: "joel" })); });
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
  localStorage.setItem("oink-novidades-vista", VERSAO);
  nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
  nuvem.por(PESSOAL, JSON.parse(JSON.stringify(DOC)), T0);
});
afterEach(async () => {
  await desmontar();
  vi.useRealTimers();
});

describe("no app", () => {
  it("25/12: aparece o Feliz Natal, só fecha no botão, não volta e não mexe nos dados", async () => {
    const antes = JSON.stringify(nuvem.ler(PESSOAL));
    await montar(dia(2026, 12, 25, 9));
    const aviso = document.querySelector(".fx-aviso");
    expect(aviso).toBeTruthy();
    expect(aviso.textContent).toContain("Feliz Natal");
    expect(document.querySelector(".fx-gorro")).toBeTruthy();
    // tocar fora não fecha
    await act(async () => { document.querySelector(".fx-veu").click(); });
    await andar(400);
    expect(document.querySelector(".fx-aviso")).toBeTruthy();
    await act(async () => { botao("Ver minhas contas").click(); });
    await andar(400);
    expect(document.querySelector(".fx-aviso")).toBe(null);
    expect(localStorage.getItem("oink-festa-natal-2026")).toBe("visto");
    await desmontar();
    await montar(dia(2026, 12, 28, 20));
    expect(document.querySelector(".fx-aviso")).toBe(null);
    expect(JSON.stringify(nuvem.ler(PESSOAL))).toBe(antes);
  });

  it("01/01: Feliz 2027 com a garrafa; fechar o app sem tocar no botão faz aparecer de novo", async () => {
    await montar(dia(2027, 1, 1, 0, 30));
    expect(document.querySelector(".fx-aviso").textContent).toContain("Feliz 2027");
    expect(document.querySelector(".fx-garrafa")).toBeTruthy();
    await desmontar();
    await montar(dia(2027, 1, 2, 10));
    expect(document.querySelector(".fx-aviso")).toBeTruthy();
    expect(localStorage.getItem("oink-festa-ano-2027")).toBe(null);
  });

  it("vem antes das Novidades (nesta versão, o tutorial de boas-vindas): ele só aparece depois de fechar o aviso", async () => {
    localStorage.removeItem("oink-novidades-vista");
    await montar(dia(2026, 12, 25, 9));
    expect(document.querySelector(".fx-aviso")).toBeTruthy();
    expect(document.querySelector(".bv")).toBe(null);
    await act(async () => { botao("Ver minhas contas").click(); });
    await andar(400);
    expect(document.querySelector(".bv [role=dialog]")).toBeTruthy();
    expect(document.querySelector(".nv-card")).toBe(null);
  });

  it("fora das festas nada aparece", async () => {
    await montar(dia(2026, 12, 14, 9));
    expect(document.querySelector(".fx-aviso")).toBe(null);
  });
});

// ---------------------------------------------------------------- aparência da época (cores, pisca, balões)

describe("aparência da época", () => {
  it("Natal: botões vermelhos, pisca no cartão verde e gorrinho; Ano novo: champanhe e balões; depois volta ao normal", async () => {
    const antes = JSON.stringify(nuvem.ler(PESSOAL));
    localStorage.setItem("oink-festa-natal-2026", "visto");
    await montar(dia(2026, 12, 10, 9));
    expect(document.documentElement.dataset.epoca).toBe("natal");
    expect(document.querySelector(".mc-heroi3 [data-pisca]")).toBeTruthy(); // no jsdom o cartão não tem largura: o fio em si se confere na prévia
    // o porquinho 3D vem depois das luzinhas e fica na frente delas (pedido do Joel), sem texto pro leitor de tela
    const porco = document.querySelector(".mc-heroi3 .mc-porco3d");
    expect(porco.getAttribute("aria-hidden")).toBe("true");
    expect([...porco.querySelectorAll("img")].every((i) => i.getAttribute("alt") === "")).toBe(true);
    expect(porco.querySelector('img[src*="chapeu-natal"]')).toBeTruthy(); // no Natal ele usa gorro
    expect(document.querySelector(".mc-heroi3 [data-pisca]").compareDocumentPosition(porco) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector(".fx-logo-gorro")).toBeTruthy();
    expect(document.querySelector(".fx-fundo-ano")).toBe(null);
    await desmontar();
    expect(document.documentElement.dataset.epoca).toBe(undefined);

    await montar(dia(2026, 12, 28, 9));
    expect(document.documentElement.dataset.epoca).toBe("ano");
    expect(document.querySelector(".fx-fundo-ano .fx-bal")).toBeTruthy();
    expect(document.querySelector("[data-pisca]")).toBe(null);
    expect(document.querySelector(".fx-logo-gorro")).toBe(null);
    await desmontar();

    localStorage.setItem("oink-festa-ano-2027", "visto");
    await montar(dia(2027, 1, 7, 9));
    expect(document.documentElement.dataset.epoca).toBe(undefined);
    expect(document.querySelector(".fx-fundo-ano, [data-pisca], .fx-logo-gorro")).toBe(null);
    expect(JSON.stringify(nuvem.ler(PESSOAL))).toBe(antes);
  });

  it("as cores da época trocam o lima dos botões, mas não o lima das legendas (--o-lima-base)", async () => {
    await montar(dia(2026, 12, 10, 9));
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css).toContain('html[data-epoca="natal"][data-tema="claro"]{--o-lima:#C7343D;--o-lima-ink:#FFF7F0}');
    expect(css).toContain('html[data-epoca="ano"][data-tema="claro"]{--o-lima:#DDBB72;--o-lima-ink:#3A2A0B}');
    expect(css).toMatch(/--o-lima-base:#CFE35A/);
    expect(css).toMatch(/\.mc-hero-sobra \.mc-hero-num\{color:var\(--o-lima-base\)\}/);
  });
});
