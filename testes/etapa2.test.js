// @vitest-environment jsdom
// Etapa 2 da proposta de dezembro, com a nuvem de mentira (nenhum dado de verdade), no tamanho de celular:
//  3 · Minhas contas: mês curto no topo, "A pagar" com a conta de contas, valor num botão próprio;
//  4 · trocar o valor com um toque: muda SÓ o valor, pelo mesmo caminho da edição (cofre + Desfazer),
//      numa série, depois de salvar, a mesma pergunta da edição inteira ("apenas este" / "atualizar próximos");
//  5 · desmarcar o pago tem Desfazer de 10 s;
//  6 · lançar começando pelo valor: as categorias mais usadas, sugestões de descrição, Hoje/Ontem, parcelar.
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
const { maisUsadas, sugestoesDesc } = await import("../src/pessoal/logica.js");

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
    const pil = caixa.querySelector(".mc-heroi3 .q-placa");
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

  it("apagar começa pelos centavos: 80,00 → apaga, apaga → 80,50 (Mac e celular usam o mesmo teclado)", async () => {
    await montar();
    await clicar(valorBt("Feira"));
    await teclar("Apagar");
    expect(folha().querySelector(".mc-vgrande-num").textContent).toContain("80,0");
    expect(folha().querySelector(".mc-vgrande-num").textContent).not.toContain("80,00");
    await teclar("Apagar", "5", "0");
    expect(folha().querySelector(".mc-vgrande-num").textContent).toContain("80,50");
    await clicar(botao("Salvar 80,50", folha()));
    await andar(3000);
    expect(lanc("l2").valor).toBe(80.5);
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

  it("série: nada vem marcado; depois de salvar pergunta, e \"Sim, atualizar próximos\" muda dezembro em diante", async () => {
    await montar();
    const nov = JSON.parse(JSON.stringify(lanc("e11")));
    await clicar(valorBt("Curso de inglês"));
    expect(folha().querySelector(".mc-fv-seg")).toBeNull();
    expect(botao("em diante", folha())).toBeFalsy();
    await teclar("2", "8", "0");
    await clicar(botao("Salvar 280,00", folha()));
    // só este já mudou; os próximos esperam a resposta
    await andar(3000);
    expect(lanc("e12").valor).toBe(280);
    expect(lanc("e01").valor).toBe(265);
    expect(document.body.textContent).toContain("Quer aplicar a mesma mudança nos próximos");
    await clicar(botao("Sim, atualizar próximos"));
    await andar(3000);
    expect(lanc("e01").valor).toBe(280);
    expect(lanc("e02").valor).toBe(280);
    expect(lanc("e11")).toEqual(nov);
    // Desfazer volta os próximos
    await clicar(botao("Desfazer"));
    await andar(3000);
    expect(["e01", "e02"].map((id) => lanc(id).valor)).toEqual([265, 265]);
  });

  it("série, \"Não, apenas este\": os próximos não mudam", async () => {
    await montar();
    await clicar(valorBt("Curso de inglês"));
    await teclar("3", "0", "0");
    await clicar(botao("Salvar 300,00", folha()));
    await clicar(botao("Não, apenas este"));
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

describe("6 · contas por trás do lançar (só leem)", () => {
  const cs = ["a", "b", "c", "d", "e", "f", "g", "h", "i"].map((id) => cat(id, id.toUpperCase()));
  const L = (catId, data, tipo = "despesa", desc = "x") => ({ id: catId + data + desc, tipo, desc, valor: 1, data, catId, pago: false });
  it("maisUsadas: conta só os últimos 90 dias até hoje, desempata pela mais recente e completa com as outras", () => {
    const lancs = [
      L("c", "2026-12-01"), L("c", "2026-11-20"), L("c", "2026-10-01"),
      L("b", "2026-12-05"), L("b", "2026-12-06"),
      L("d", "2026-12-07"), L("d", "2026-09-01"), // a de setembro já passou dos 90 dias
      L("a", "2026-08-01"), L("a", "2026-08-02"), L("a", "2026-08-03"), // velhas: não contam
      L("e", "2027-01-08"), L("e", "2027-02-08"), L("e", "2027-03-08"), // futuras (fixa): não contam
      L("f", "2026-12-08", "receita"),
    ];
    const r = maisUsadas(lancs, [...cs, { ...cat("z", "Arquivada"), arquivada: true }], "despesa", "2026-12-09", 7).map((c) => c.id);
    expect(r).toEqual(["c", "b", "d", "a", "e", "f", "g"]);
    expect(r).not.toContain("z");
  });
  it("sugestoesDesc: mais recentes primeiro, sem acento, sem repetir, sem futuras e sem a já escrita igual", () => {
    const lancs = [
      L("a", "2026-12-08", "despesa", "Farmácia"), L("a", "2026-12-01", "despesa", "farmacia "),
      L("a", "2026-12-05", "despesa", "Feira"), L("a", "2027-01-05", "despesa", "Futura"),
      L("a", "2026-12-07", "receita", "Freela"),
    ];
    expect(sugestoesDesc(lancs, "despesa", "", "2026-12-09")).toEqual(["Farmácia", "Feira"]);
    expect(sugestoesDesc(lancs, "despesa", "farm", "2026-12-09")).toEqual(["Farmácia"]);
    expect(sugestoesDesc(lancs, "despesa", "FARMÁCIA", "2026-12-09")).toEqual([]);
  });
});

describe("6 · lançar começando pelo valor (celular)", () => {
  const abrirNovo = async () => {
    await act(async () => { window.dispatchEvent(new Event("oink-novo")); });
    await andar(100);
    expect(caixa.querySelector(".mc-form-lanc .mc-teclado")).toBeTruthy(); // abre com o teclado de números
  };
  const tk = (t) => [...caixa.querySelectorAll(".mc-form-lanc .mc-tk")].find((b) => b.textContent.trim() === t || b.getAttribute("aria-label") === t);
  const digitar = async (el, v) => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => { set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); });
    await andar(20);
  };

  it("valor no teclado, descrição pela sugestão, categoria mais usada, Ontem e Já paguei", async () => {
    await montar();
    const antes = doc().lancamentos.length;
    await abrirNovo();
    for (const t of ["4", "8", "Vírgula", "9"]) await clicar(tk(t));
    expect(botao("Lançar 48,90")).toBeTruthy();
    const desc = caixa.querySelector(".mc-lv-desc input");
    await act(async () => { desc.focus(); desc.dispatchEvent(new FocusEvent("focus")); });
    await digitar(desc, "fei");
    await clicar(botao("Feira", caixa.querySelector(".mc-lv-sugs")));
    expect(desc.value).toBe("Feira");
    // Educação e Mercado têm 2 lançamentos cada até hoje; Educação foi usada mais recente (08/12)
    const tiles = [...caixa.querySelectorAll(".mc-lv-cat:not(.mc-lv-todas)")].map((b) => b.textContent.trim());
    expect(tiles).toEqual(["Educação", "Mercado"]);
    await clicar(botao("Mercado", caixa.querySelector(".mc-lv-cats")));
    await clicar(botao("Ontem", caixa.querySelector(".mc-form-lanc")));
    await clicar(caixa.querySelector(".mc-lv-pago input"));
    await clicar(botao("Lançar 48,90"));
    await andar(3000);
    const novos = doc().lancamentos.slice(antes);
    expect(novos.length).toBe(1);
    expect(novos[0]).toMatchObject({ tipo: "despesa", desc: "Feira", valor: 48.9, data: "2026-12-08", catId: "c-merc", pago: true });
    expect(novos[0].serie).toBeUndefined();
    expect(acoes()).toContain("lanc:lancou");
  });

  it("parcelar: 3 parcelas de 100 viram 3 lançamentos de 100", async () => {
    await montar();
    const antes = doc().lancamentos.length;
    await abrirNovo();
    for (const t of ["1", "0", "0"]) await clicar(tk(t));
    await clicar(botao("Parcelar", caixa.querySelector(".mc-form-lanc")));
    expect(caixa.querySelector(".mc-lv-rot").textContent).toBe("Valor total");
    await clicar(caixa.querySelector("[aria-label='Mais parcelas']"));
    await clicar(botao("De cada parcela"));
    await digitar(caixa.querySelector(".mc-lv-desc input"), "Tênis");
    await clicar(botao("Lançar 100,00"));
    await andar(3000);
    const novos = doc().lancamentos.slice(antes);
    expect(novos.map((l) => [l.valor, l.data, l.serie.n, l.serie.total])).toEqual([
      [100, "2026-12-09", 1, 3], [100, "2027-01-09", 2, 3], [100, "2027-02-09", 3, 3],
    ]);
  });

  it("sem valor não lança; Salvar e lançar outra deixa a folha aberta e zerada", async () => {
    await montar();
    const antes = doc().lancamentos.length;
    await abrirNovo();
    await clicar(botao("Lançar"));
    expect(caixa.querySelector(".mc-erro").textContent).toContain("valor");
    await clicar(tk("7"));
    await clicar(botao("Salvar e lançar outra"));
    await andar(3000);
    expect(doc().lancamentos.length).toBe(antes + 1);
    expect(caixa.querySelector(".mc-form-lanc .mc-teclado")).toBeTruthy();
    expect(caixa.querySelector(".mc-vgrande-num").textContent).toContain("0");
    expect(botao("Lançar 7,00")).toBeFalsy();
  });
});
