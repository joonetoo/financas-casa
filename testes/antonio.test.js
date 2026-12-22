// @vitest-environment jsdom
// O Antonio usa o mesmo Oink, com a Minhas contas DELE (pedido de 2026-12-06) e,
// desde 2026-12-10, a Casa só pra ver (só LÊ a linha principal da Casa).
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
  it("Minhas contas + Casa só pra ver; da Casa ele só LÊ a linha principal, e grava só as dele", async () => {
    await montar(React.createElement(Shell, { perfil: "antonio" }));
    // (textContent inteiro pega até comentário de CSS; olha só as abas e o que está montado)
    const abas = [...caixa.querySelectorAll("nav button")].map((b) => b.textContent);
    expect(abas.length).toBe(2);
    expect(abas.join(" ")).toMatch(/Casa/);
    expect(abas.join(" ")).not.toMatch(/Invest/);
    expect(caixa.querySelector(".iv-wrap")).toBe(null);
    expect(caixa.querySelectorAll(".o-aba").length).toBe(2);
    // fora das linhas dele, só LEITURA da linha da Casa (nada de backup, conflito ou linha antiga)
    expect(idsPedidos().length).toBeGreaterThan(0);
    const fora = nuvem.pedidos.filter((p) => !doAntonio(p.id));
    expect(fora.length).toBeGreaterThan(0);
    expect(fora.every((p) => p.tipo === "ler" && p.id === "financas-casa-teste")).toBe(true);
    // as linhas do Joel ficaram intactas e nem foram lidas
    for (const [id, d] of Object.entries(DO_JOEL)) expect(nuvem.ler(id)).toEqual(d);
    // a dele nasceu com as categorias padrão e sem nenhum lançamento (nada do Joel copiado)
    const dele = nuvem.ler(CHAVE_PESSOAL_ANTONIO);
    expect(dele).toBeTruthy();
    expect(dele.categorias.length).toBeGreaterThan(0);
    expect(dele.lancamentos).toEqual([]);
    expect(chavesNoCofre().filter((c) => !doAntonio(c))).toEqual([]);
  });

  it("Configurações: backup e restaurar só mexem na Minhas contas dele; backup do Joel é recusado", async () => {
    nuvem.por(CHAVE_PESSOAL_ANTONIO, { v: 1, categorias: [], lancamentos: [] }, T0);
    await montar(React.createElement(Configuracoes, { chaveCasa: null, chavePessoal: CHAVE_PESSOAL_ANTONIO, chaveInvest: null, larga: false, onFechar: () => {} }));
    const botao = (txt) => [...caixa.querySelectorAll("button")].find((b) => b.textContent.includes(txt));
    expect(caixa.querySelector(".cf-tela").innerText ?? "").not.toContain("Contas da casa");
    expect([...caixa.querySelectorAll(".cf-item")].map((e) => e.textContent).join(" ")).not.toMatch(/Contas da casa|Investimentos/);
    // baixar backup de tudo
    await act(async () => { botao("Baixar").click(); });
    await andar(200);
    const escolher = async (abas) => {
      const arq = new File([JSON.stringify({ app: "oink", versao: 1, criadoEm: T0, abas })], "oink-backup.json", { type: "application/json" });
      const campo = caixa.querySelector('input[type="file"]');
      Object.defineProperty(campo, "files", { configurable: true, value: [arq] });
      await act(async () => { campo.dispatchEvent(new Event("change", { bubbles: true })); });
      for (let i = 0; i < 50 && !caixa.querySelector(".cf-modal") && !caixa.querySelector(".cf-msg"); i++) await andar(20);
    };
    // um backup COMPLETO do Joel (casa + pessoal + invest) é recusado (desde 2026-12-18): nada muda
    await escolher({
      casa: { dados: { anos: [{ id: "a", label: "2026", months: [] }], marca: "casa do arquivo" } },
      pessoal: { chave: "financas-pessoal-v1", dados: { v: 1, categorias: [], lancamentos: [], marca: "pessoal do Joel" } },
      invest: { dados: { v: 1, investimentos: [], metas: [], marca: "invest do arquivo" } } });
    expect(caixa.querySelector(".cf-modal")).toBeNull();
    expect(caixa.querySelector(".cf-msg").textContent).toContain("conta do Joel");
    expect(nuvem.ler(CHAVE_PESSOAL_ANTONIO).marca).toBeUndefined();
    await act(async () => { caixa.querySelector(".cf-msg button").click(); });
    // o backup dele mesmo entra, e só mexe na Minhas contas dele
    await escolher({ pessoal: { chave: CHAVE_PESSOAL_ANTONIO, dados: { v: 1, categorias: [], lancamentos: [], marca: "pessoal do arquivo" } } });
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

// a Casa como o Antonio vê (pedido de 2026-12-10): só pra ver, sem o total do mês
const CASA = {
  anos: [{ id: "a26", label: "2026", months: [{
    id: "dez", label: "Dezembro", joel: 0, antonio: 1600,
    orcamentos: { mercado: 800, feira: 0, combustivel: 0, meusGastos: 0, comprasCasa: 0, investimentos: 0, servicos: 0 },
    lancamentos: { contasCasa: [{ id: "l1", desc: "Energia Copel", valor: 431.27 }], servicos: [], mercado: [{ id: "l2", desc: "Compras da semana", valor: 97.24 }],
      feira: [], combustivel: [], meusGastos: [], comprasCasa: [], investimentos: [] },
    contasCasaItems: [{ id: "c1", name: "Energia Copel", valor: 431.27 }, { id: "c2", name: "Condominio Salinas", valor: 647.9 }],
    servicosItems: [{ id: "s1", name: "Youtube premium", valor: 53.9 }],
  }] }],
  catsOcultas: ["feira", "combustivel", "meusGastos", "comprasCasa", "investimentos"],
};

describe("Casa só pra ver (conta do Antonio)", () => {
  const clicar = async (el) => { expect(el).toBeTruthy(); await act(async () => { el.click(); }); await andar(100); };
  const naCasa = () => caixa.querySelector(".fc-wrap");
  const botaoTxt = (txt) => [...naCasa().querySelectorAll("button")].find((b) => b.textContent.includes(txt));
  beforeEach(() => {
    nuvem.por("financas-casa-teste", JSON.parse(JSON.stringify(CASA)), T0);
    localStorage.setItem("fc-aba", "casa");
  });

  it("mostra orçamentos, lançamentos e fixas sem o total e sem nada que mude dado", async () => {
    await montar(React.createElement(Shell, { perfil: "antonio" }));
    const casa = naCasa();
    expect(casa.querySelector(".fc-so-ver").textContent).toContain("Só pra acompanhar");
    // Resumo: sem o cartão do total nem a divisão Antonio/Joel, com os orçamentos
    expect(casa.querySelector(".fc-hero")).toBe(null);
    expect(casa.textContent).not.toMatch(/Total de/);
    expect(casa.querySelectorAll(".fc-env-card").length).toBeGreaterThan(0);
    expect(casa.querySelector(".fc-lancar, .fc-period-add")).toBe(null);
    // Lançamentos: lista sem campo, sem lixeira, sem "ainda não lançados"
    await clicar(botaoTxt("Lançamentos"));
    expect(casa.textContent).toContain("Compras da semana");
    expect(casa.querySelector(".fc-add-row, .fc-quickadd, .fc-icon-btn-trash, .fc-linha-mais, input")).toBe(null);
    await clicar(casa.querySelector(".fc-chip"));
    expect(casa.querySelector(".fc-quickadd")).toBe(null);
    // Fixas: as listas e os orçamentos, sem "+", sem lixeira, sem campo
    await clicar(botaoTxt("Fixas"));
    expect(casa.textContent).toContain("Condominio Salinas");
    expect(casa.textContent).toContain("Youtube premium");
    expect(casa.querySelector(".fc-mais, .fc-icon-btn-trash, .fc-amount-btn, input, .fc-ocultas")).toBe(null);
    // menu do mês: dá pra trocar, não dá pra apagar nem criar
    await clicar(casa.querySelector(".fc-period-label"));
    expect(casa.querySelector(".fc-mes-lixo, .fc-mes-add")).toBe(null);
    // no celular, o botão redondo da Casa vira Configurações
    expect(caixa.querySelector(".sh-mais")).toBe(null);
    expect(caixa.querySelector(".sh-cfg")).toBeTruthy();
    // e nada foi gravado na Casa: nem a linha, nem backup, nem foto no cofre
    await andar(65000);
    expect(nuvem.ler("financas-casa-teste")).toEqual(CASA);
    expect(nuvem.pedidos.filter((p) => !doAntonio(p.id) && p.tipo !== "ler")).toEqual([]);
    expect(nuvem.ids().filter((k) => k.startsWith("financas-casa") && k !== "financas-casa-teste")).toEqual([]);
    expect(chavesNoCofre().filter((c) => !doAntonio(c))).toEqual([]);
  });

  it("o que o Joel muda em outro aparelho aparece pra ele (sem ele gravar nada)", async () => {
    await montar(React.createElement(Shell, { perfil: "antonio" }));
    const novo = JSON.parse(JSON.stringify(CASA));
    novo.anos[0].months[0].lancamentos.mercado.push({ id: "l3", desc: "Feira do sábado", valor: 55 });
    nuvem.por("financas-casa-teste", novo, "2026-12-06T15:00:10.000Z");
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    await andar(500);
    await clicar(botaoTxt("Lançamentos"));
    expect(naCasa().textContent).toContain("Feira do sábado");
    expect(nuvem.ler("financas-casa-teste")).toEqual(novo);
    expect(nuvem.pedidos.filter((p) => !doAntonio(p.id) && p.tipo !== "ler")).toEqual([]);
  });

  it("se o banco não deixar ler a Casa, avisa e não cria nada", async () => {
    nuvem = criarNuvemFalsa();
    globalThis.__nuvemFalsa = nuvem; // sem a linha da Casa (é o que a chave dele vê sem a regra)
    await montar(React.createElement(Shell, { perfil: "antonio" }));
    expect(naCasa().textContent).toContain("ainda não abriram");
    expect(nuvem.ids().filter((k) => !doAntonio(k))).toEqual([]);
    expect(nuvem.pedidos.filter((p) => !doAntonio(p.id)).every((p) => p.tipo === "ler" && p.id === "financas-casa-teste")).toBe(true);
  });
});

describe("entrando como o Joel", () => {
  it("as três abas continuam, nas linhas de sempre, e a do Antonio nem é lida", async () => {
    await import("../src/invest/Investimentos.jsx"); // pedaço à parte: carrega em tempo de verdade, fora do relógio de mentira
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
