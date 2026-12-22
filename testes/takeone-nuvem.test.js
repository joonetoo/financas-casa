// @vitest-environment jsdom
// O faturamento do TakeOne na nuvem (nuvem.js + useTakeOne.js): gravação única, dois aparelhos, rede caindo, formulário aberto.
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { criarNuvemFalsa } from "./ajuda/nuvemFalsa.js";

vi.mock("../src/supa.js", () => ({
  supabase: { from: (t) => globalThis.__nuvemFalsa.supabase.from(t) },
}));
const { useDocNuvem } = await import("../src/pessoal/nuvem.js");
const { useTakeOne } = await import("../src/pessoal/useTakeOne.js");
const { default: MinhasContas } = await import("../src/pessoal/MinhasContas.jsx");
const { CONTA } = await import("../src/pessoal/takeone.js");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const CHAVE = "contas-x", TK = "takeone-x";
const T0 = "2026-12-22T12:00:00.000Z";
let nuvem, telas;

const ag = (id, nome, valor, fechado = false) => ({ id, nome, dia: 8, valor, fechado });
const leitura = (...ags) => ({ v: 1, lidoEm: new Date().toISOString(), meses: { "2026-12": ags } });
const contas = () => ({
  v: 1, categorias: [{ id: "sal", tipo: "receita", nome: "Salário", icone: "cifrao", cor: "#111111", arquivada: false }],
  lancamentos: [
    { id: "c1", tipo: "receita", desc: CONTA, valor: 4000, data: "2027-01-10", catId: "sal", pago: false, obs: "", serie: { id: "s", tipo: "fixo", dia: 10 } },
    { id: "luz", tipo: "despesa", desc: "Luz", valor: 100, data: "2027-01-12", catId: null, pago: false, obs: "" },
  ],
});
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
async function montar(elemento) {
  const caixa = document.createElement("div");
  document.body.appendChild(caixa);
  const raiz = createRoot(caixa);
  telas.push({ raiz, caixa });
  await act(async () => { raiz.render(elemento); });
  return caixa;
}
async function aparelho(chaveTk = TK) {
  const s = {};
  function Sonda() { s.nv = useDocNuvem(CHAVE, { vazio: contas }); useTakeOne(chaveTk, s.nv, false); return null; }
  await montar(React.createElement(Sonda));
  return s;
}
const valores = (d) => Object.fromEntries(d.lancamentos.filter((l) => l.tipo === "receita").map((l) => [l.id, l.valor]));
const naNuvem = () => valores(nuvem.ler(CHAVE));
const registros = () => nuvem.historico.filter((e) => e.acao === "lanc:takeone");

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(T0) });
  localStorage.clear();
  window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
  nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
  nuvem.por(CHAVE, contas(), "2026-12-22T11:00:00.000Z");
  telas = [];
});
afterEach(async () => {
  for (const t of telas) { await act(async () => { t.raiz.unmount(); }); t.caixa.remove(); }
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("aplicar na nuvem", () => {
  it("abre, atualiza numa gravação só e registra uma vez; nunca grava na linha do TakeOne", async () => {
    nuvem.por(TK, leitura(ag("a", "Aurora", 1500, true), ag("b", "Bosque", 3000)));
    const s = await aparelho();
    await andar(100);
    expect(naNuvem()).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
    expect(valores(s.nv.doc)).toEqual(naNuvem());
    await andar(120000);
    expect(nuvem.gravacoes(CHAVE)).toHaveLength(1);
    expect(nuvem.gravacoes(TK)).toHaveLength(0);
    expect(registros()).toHaveLength(1);
  });
  it("sem a linha, com ela estranha ou com a leitura falhando: não grava nada", async () => {
    await aparelho();
    await andar(40000);
    nuvem.por(TK, { qualquer: 1 });
    await andar(40000);
    nuvem.por(TK, leitura(ag("a", "Aurora", 9000)));
    nuvem.quando((op) => (op.id === TK ? "falha" : "ok"));
    await andar(40000);
    expect(nuvem.gravacoes(CHAVE)).toHaveLength(0);
  });
  it("conta do Antonio (sem a linha do TakeOne): nem pergunta por ela", async () => {
    nuvem.por(TK, leitura(ag("a", "Aurora", 9000)));
    await aparelho(null);
    await andar(60000);
    expect(nuvem.pedidos.filter((p) => p.id === TK)).toHaveLength(0);
    expect(nuvem.gravacoes(CHAVE)).toHaveLength(0);
  });
  it("a gravação falha no meio: nada muda, nem na tela nem na nuvem; na volta seguinte entram as duas mudanças", async () => {
    nuvem.por(TK, leitura(ag("a", "Aurora", 1500, true), ag("b", "Bosque", 3000)));
    nuvem.quando((op) => (op.id === CHAVE && op.tipo === "atualizar" ? "falha" : "ok"));
    const s = await aparelho();
    await andar(2000);
    expect(valores(s.nv.doc)).toEqual({ c1: 4000 });
    expect(naNuvem()).toEqual({ c1: 4000 });
    expect(registros()).toHaveLength(0);
    nuvem.semRegra();
    await andar(31000);
    expect(naNuvem()).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
    expect(registros()).toHaveLength(1);
  });
  it("gravou mas a resposta se perdeu: reconhece, registra uma vez, sem conflito", async () => {
    nuvem.por(TK, leitura(ag("a", "Aurora", 1500, true), ag("b", "Bosque", 3000)));
    let perdeu = false;
    nuvem.quando((op) => { if (op.id === CHAVE && op.tipo === "atualizar" && !perdeu) { perdeu = true; return "perde-resposta"; } return "ok"; });
    const s = await aparelho();
    await andar(100);
    const chegou = nuvem.linhas.get(CHAVE).updated_at;
    await andar(65000);
    expect(valores(s.nv.doc)).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
    expect(nuvem.linhas.get(CHAVE).updated_at).toBe(chegou); // não gravou de novo por cima
    expect(registros()).toHaveLength(1);
    expect(nuvem.ids(`${CHAVE}-conflito-`)).toHaveLength(0);
  });
  it("dois aparelhos ao mesmo tempo: um grava, o outro acompanha; sem conflito, sem repetida, sem ficar trocando", async () => {
    nuvem.por(TK, leitura(ag("a", "Aurora", 1500, true), ag("b", "Bosque", 3000)));
    // os dois pedem a gravação juntos: a resposta demora
    nuvem.quando((op) => (op.id === CHAVE && op.tipo === "atualizar" ? "demora" : "ok"));
    const [x, y] = [await aparelho(), await aparelho()];
    await andar(100000);
    for (const s of [x, y]) {
      expect(valores(s.nv.doc)).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
      expect(s.nv.conflito).toBe(null);
      expect(s.nv.erroSalvar).toBe(false);
    }
    expect(nuvem.ids(`${CHAVE}-conflito-`)).toHaveLength(0);
    expect(registros()).toHaveLength(1);
    const antes = nuvem.gravacoes(CHAVE).length;
    await andar(300000);
    expect(nuvem.gravacoes(CHAVE)).toHaveLength(antes);
  });
  it("o Joel mexe enquanto a gravação do app está no ar: as duas coisas ficam", async () => {
    nuvem.por(TK, leitura(ag("a", "Aurora", 1500, true), ag("b", "Bosque", 3000)));
    nuvem.quando((op) => (op.id === CHAVE && op.tipo === "atualizar" ? "demora" : "ok"));
    const s = await aparelho();
    await andar(500);
    await act(async () => { s.nv.editar((d) => ({ ...d, lancamentos: d.lancamentos.map((l) => (l.id === "luz" ? { ...l, pago: true } : l)) })); });
    await andar(60000);
    expect(naNuvem()).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
    expect(nuvem.ler(CHAVE).lancamentos.find((l) => l.id === "luz").pago).toBe(true);
    expect(nuvem.ids(`${CHAVE}-conflito-`)).toHaveLength(0);
    expect(s.nv.erroSalvar).toBe(false);
  });
  it("outro aparelho gravou antes: busca a versão dele e aplica em cima, sem cópia de conflito", async () => {
    const s = await aparelho();
    await andar(100);
    const dele = contas();
    dele.lancamentos[1].valor = 222;
    nuvem.por(CHAVE, dele, "2026-12-22T12:00:05.000Z");
    nuvem.por(TK, leitura(ag("b", "Bosque", 4500)));
    await andar(65000);
    expect(naNuvem()).toEqual({ c1: 4500 });
    expect(s.nv.doc.lancamentos.find((l) => l.id === "luz").valor).toBe(222);
    expect(nuvem.ids(`${CHAVE}-conflito-`)).toHaveLength(0);
  });
});

describe("na tela da Minhas contas", () => {
  const abrir = async () => {
    vi.setSystemTime(new Date("2027-01-04T12:00:00.000Z"));
    const caixa = await montar(React.createElement(MinhasContas, { chave: CHAVE, chaveTakeOne: TK, larga: true }));
    await andar(200);
    return caixa;
  };
  const clicar = (el) => act(async () => { el.click(); });
  const botao = (caixa, txt) => [...caixa.querySelectorAll("button")].find((b) => b.textContent.includes(txt));

  it("com o lançamento aberto, espera fechar para mexer (senão o Salvar gravaria o valor velho como mexida)", async () => {
    const caixa = await abrir();
    await clicar([...caixa.querySelectorAll(".mc-linha-bt")].find((b) => b.textContent.includes(CONTA)));
    nuvem.por(TK, leitura(ag("b", "Bosque", 4500)));
    await andar(65000);
    expect(naNuvem()).toEqual({ c1: 4000 });
    await clicar(caixa.querySelector('.mc-lado [aria-label="Fechar"]') || botao(caixa, "Cancelar"));
    await andar(1000);
    expect(naNuvem()).toEqual({ c1: 4500 });
  });
});

describe("na lista da Minhas contas", () => {
  it("mostra o sinal e a faixa na linha certa, e a chave vazia (Antonio) não mostra nada", async () => {
    nuvem.por(TK, leitura(ag("a", "Aurora", 3000), ag("b", "Bosque", 500)), T0);
    for (const [chaveTk, quantos] of [[TK, 1], [null, 0]]) {
      const caixa = await montar(React.createElement(MinhasContas, { chave: CHAVE, chaveTakeOne: chaveTk, larga: true }));
      await andar(1500);
      await act(async () => { caixa.querySelector('[aria-label="Próximo período"]').click(); });
      await andar(500);
      const linhas = [...caixa.querySelectorAll(".mc-linha")].filter((l) => l.querySelector(".mc-veio"));
      expect(linhas.length).toBe(quantos);
      if (quantos) {
        expect(linhas[0].textContent).toContain(CONTA);
        expect(linhas[0].querySelector(".mc-tk-aviso").textContent).toBe("Faltam 500,00 para os seus 4.000,00.");
        await act(async () => { caixa.querySelector('[aria-label="Esconder valores"]').click(); });
        expect(linhas[0].querySelector(".mc-tk-aviso").textContent).toBe("Faltam •••• para os seus ••••.");
        await act(async () => { caixa.querySelector('[aria-label="Mostrar valores"]')?.click(); });
      }
    }
  });
});
