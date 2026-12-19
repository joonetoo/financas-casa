// @vitest-environment jsdom
// Etapa 2 da proposta de dezembro, com a nuvem de mentira (nenhum dado de verdade), no tamanho de celular:
//  3 · Minhas contas: mês curto no topo, "A pagar" com a conta de contas, valor num botão próprio;
//  4 · trocar o valor com um toque: muda SÓ o valor, pelo mesmo caminho da edição (cofre + Desfazer),
//      "só este mês" / "este e os próximos" numa série;
//  5 · desmarcar o pago tem Desfazer de 10 s.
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

vi.setConfig({ testTimeout: 20000 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

const PESSOAL = "financas-pessoal-teste";
const T0 = "2026-12-01T12:00:00.000Z";
const cat = (id, nome, tipo = "despesa") => ({ id, tipo, nome, icone: "etiqueta", cor: "#3FA98C", arquivada: false });
const escola = (id, data, pago) => ({ id, tipo: "despesa", desc: "Curso de inglês", valor: 265, data, catId: "c-edu", pago, obs: "", serie: { id: "s-ing", tipo: "fixo", dia: 8 } });
const DOC = {
  v: 1,
  categorias: [cat("c-merc", "Mercado"), cat("c-edu", "Educação"), cat("c-fat", "Faturamentos", "receita")],
  lancamentos: [
    { id: "l1", tipo: "despesa", desc: "Compra na Shopee", valor: 50, data: "2026-12-03", catId: "c-merc", pago: true, obs: "" },
    { id: "l2", tipo: "despesa", desc: "Feira", valor: 80, data: "2026-12-04", catId: "c-merc", pago: false, obs: "nota" },
    { id: "l3", tipo: "receita", desc: "Salário", valor: 3000, data: "2026-12-05", catId: "c-fat", pago: false, obs: "" },
    escola("e11", "2026-11-08", true), escola("e12", "2026-12-08", false), escola("e01", "2027-01-08", false), escola("e02", "2027-02-08", false),
  ],
};

let nuvem, raiz, caixa;
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const botao = (txt, onde = document.body) => [...onde.querySelectorAll("button")].find((b) => b.textContent.trim().includes(txt));
const clicar = async (el) => { expect(el, "botão não achado").toBeTruthy(); await act(async () => { el.click(); }); await andar(50); };
const doc = () => nuvem.ler(PESSOAL);
const lanc = (id) => doc().lancamentos.find((l) => l.id === id);
const cofre = () => [
  ...nuvem.historico,
  ...Object.keys(localStorage).filter((k) => k.startsWith("fc-hist-fila:")).flatMap((k) => JSON.parse(localStorage.getItem(k) || "[]")),
];
const acoes = () => cofre().map((e) => e.acao || e.data?.acao || e.dados?.acao).filter(Boolean);
const valorBt = (desc) => caixa.querySelector(`.mc-val-bt[aria-label="Trocar o valor de ${desc}"]`);
const folha = () => caixa.querySelector(".mc-form-valor");
const tecla = (t) => [...folha().querySelectorAll(".mc-tk")].find((b) => b.textContent.trim() === t || b.getAttribute("aria-label") === t);
const teclar = async (...ts) => { for (const t of ts) await clicar(tecla(t)); };

async function montar() {
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(React.createElement(Shell, { perfil: "joel" })); });
  await andar(3000);
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-09T15:00:00.000Z") });
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("fc-aba", "pessoal");
  localStorage.setItem("oink-novidades-vista", VERSAO);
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

describe("3 · Minhas contas no celular", () => {
  it("topo com o mês curto, A pagar com a conta de contas e o valor num botão separado da linha", async () => {
    await montar();
    expect(caixa.textContent).toContain("dezembro");
    expect(caixa.textContent).not.toContain("Dezembro 2026");
    // Feira (80) + Curso de inglês (265) estão a pagar; receita e pago não contam
    const pil = caixa.querySelector(".mc-heroi3-pil");
    expect(pil.textContent).toContain("A pagar");
    expect(pil.textContent).toContain("345,00");
    expect(pil.textContent).toContain("2 contas");
    const vb = valorBt("Feira");
    expect(vb).toBeTruthy();
    expect(vb.closest(".mc-linha-bt")).toBeNull();
    expect(vb.closest(".mc-linha").querySelector(".mc-moeda-bt")).toBeTruthy();
  });
});

describe("4 · trocar o valor com um toque", () => {
  it("avulso: muda só o valor, registra no cofre e o Desfazer volta como estava", async () => {
    await montar();
    const antes = JSON.parse(JSON.stringify(lanc("l2")));
    await clicar(valorBt("Feira"));
    expect(folha()).toBeTruthy();
    expect(folha().querySelector(".mc-fv-seg")).toBeNull(); // avulso não pergunta "só este / próximos"
    await teclar("9", "5");
    await clicar(botao("Salvar 95,00", folha()));
    expect(folha()).toBeNull();
    await andar(3000);
    expect(lanc("l2")).toEqual({ ...antes, valor: 95 });
    expect(acoes()).toContain("lanc:mudou");
    await clicar(botao("Desfazer"));
    await andar(3000);
    expect(lanc("l2")).toEqual(antes);
    expect(acoes()).toContain("lanc:desfez");
  });

  it("a conta do teclado vale: 200 + 80 = 280", async () => {
    await montar();
    await clicar(valorBt("Feira"));
    await teclar("2", "0", "0", "Mais", "8", "0", "Fazer a conta");
    expect(folha().querySelector(".mc-vgrande-num").textContent).toContain("280");
    await clicar(botao("Salvar 280,00", folha()));
    await andar(3000);
    expect(lanc("l2").valor).toBe(280);
  });

  it("série, este e os próximos (padrão): muda dezembro em diante e deixa novembro como estava", async () => {
    await montar();
    const nov = JSON.parse(JSON.stringify(lanc("e11")));
    await clicar(valorBt("Curso de inglês"));
    expect(botao("Dezembro em diante", folha()).getAttribute("aria-pressed")).toBe("true");
    await teclar("2", "8", "0");
    await clicar(botao("Salvar 280,00", folha()));
    await andar(3000);
    expect(lanc("e12").valor).toBe(280);
    expect(lanc("e01").valor).toBe(280);
    expect(lanc("e02").valor).toBe(280);
    expect(lanc("e11")).toEqual(nov);
    // Desfazer volta a série inteira
    await clicar(botao("Desfazer"));
    await andar(3000);
    expect(["e12", "e01", "e02"].map((id) => lanc(id).valor)).toEqual([265, 265, 265]);
  });

  it("série, só este mês: os próximos não mudam", async () => {
    await montar();
    await clicar(valorBt("Curso de inglês"));
    await clicar(botao("Só dezembro", folha()));
    await teclar("3", "0", "0");
    await clicar(botao("Salvar 300,00", folha()));
    await andar(3000);
    expect(lanc("e12").valor).toBe(300);
    expect(lanc("e01").valor).toBe(265);
    expect(lanc("e02").valor).toBe(265);
  });

  it("sem mudar o valor, Salvar só fecha e não grava nada", async () => {
    await montar();
    const carimbo = JSON.stringify(doc());
    await clicar(valorBt("Feira"));
    await clicar(botao("Salvar", folha()));
    await andar(3000);
    expect(folha()).toBeNull();
    expect(JSON.stringify(doc())).toBe(carimbo);
  });

  it("o lápis abre o lançamento inteiro e tocar no resto da linha também", async () => {
    await montar();
    await clicar(valorBt("Feira"));
    await clicar(folha().querySelector("[aria-label='Abrir o lançamento inteiro']"));
    expect(folha()).toBeNull();
    expect(caixa.querySelector(".mc-form-lanc")).toBeTruthy();
    await clicar(caixa.querySelector("[aria-label='Fechar']"));
    await clicar(valorBt("Feira").closest(".mc-linha").querySelector(".mc-linha-bt"));
    expect(caixa.querySelector(".mc-form-lanc")).toBeTruthy();
  });
});

describe("5 · pago sem toque sem querer", () => {
  it("desmarcar o pago mostra Desfazer, e ele marca de novo", async () => {
    await montar();
    const moeda = valorBt("Compra na Shopee").closest(".mc-linha").querySelector(".mc-moeda-bt");
    await clicar(moeda);
    await andar(3000);
    expect(lanc("l1").pago).toBe(false);
    expect(acoes()).toContain("lanc:despagou");
    await clicar(botao("Desfazer"));
    await andar(3000);
    expect(lanc("l1").pago).toBe(true);
    expect(acoes()).toContain("lanc:desfez");
  });
});
