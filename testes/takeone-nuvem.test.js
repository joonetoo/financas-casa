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

// Achados da revisão independente (22/12/2026), na tela de verdade
describe("Desfazer, formulário aberto e dois aparelhos", () => {
  const JAN4 = "2027-01-04T12:00:00.000Z", JAN12 = "2027-01-12T12:00:00.000Z";
  const clicar = (el) => act(async () => { expect(el, "botão não achado").toBeTruthy(); el.click(); });
  const tela = async (d) => { vi.setSystemTime(new Date(d)); const c = await montar(React.createElement(MinhasContas, { chave: CHAVE, chaveTakeOne: TK, larga: true })); await andar(200); return c; };
  const linha = (c, t) => [...c.querySelectorAll(".mc-linha")].find((l) => l.textContent.includes(t));
  const abrir = (c, t) => clicar(linha(c, t).querySelector(".mc-linha-bt"));
  const botao = (c, t) => [...c.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
  const digitar = (el, v) => act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const mudarDia = async (c, dia) => {
    await clicar(c.querySelector(".mc-form .mc-data-bt"));
    await clicar([...c.querySelectorAll(".mc-cal-dia")].find((b) => b.textContent === dia));
  };
  const soEste = async (c) => { const b = botao(c, "Não, apenas este"); if (b) await clicar(b); await andar(65000); };
  const fechouA = () => leitura(ag("a", "Aurora", 1500, true), ag("b", "Bosque", 3000));
  // o outro aparelho aplica a leitura e grava as contas
  const outroAplica = async (l) => {
    const { atualizar } = await import("../src/pessoal/takeone.js");
    nuvem.por(TK, l);
    nuvem.por(CHAVE, atualizar(nuvem.ler(CHAVE), l, new Date()).doc, new Date().toISOString());
  };
  const conflitos = () => nuvem.ids(`${CHAVE}-conflito-`);

  it("desmarcou o Recebido sem querer e tocou em Desfazer: volta como estava, sem dobrar", async () => {
    const d = contas();
    Object.assign(d.lancamentos[0], { valor: 4500, pago: true, tk: { mes: "2026-12", piso: 400000, aplicado: 4500 } });
    nuvem.por(CHAVE, d, "2027-01-11T11:00:00.000Z");
    vi.setSystemTime(new Date(JAN12));
    nuvem.por(TK, leitura(ag("a", "Aurora", 1500, true), ag("b", "Bosque", 3000, true)));
    const c = await tela(JAN12);
    await andar(24000);
    await clicar(linha(c, CONTA).querySelector('[aria-label="Recebido"]'));
    await andar(8000);
    expect(naNuvem()).toEqual({ c1: 4500 }); // espera o Desfazer sair da tela
    await clicar(botao(c, "Desfazer"));
    await andar(65000);
    expect(naNuvem()).toEqual({ c1: 4500 });
    expect(nuvem.ler(CHAVE).lancamentos[0].pago).toBe(true);
  });
  it("desmarcou, não desfez: passado o aviso, o app separa", async () => {
    const d = contas();
    Object.assign(d.lancamentos[0], { valor: 4500, pago: true, tk: { mes: "2026-12", piso: 400000, aplicado: 4500 } });
    nuvem.por(CHAVE, d, "2027-01-11T11:00:00.000Z");
    vi.setSystemTime(new Date(JAN12));
    nuvem.por(TK, fechouA());
    const c = await tela(JAN12);
    await clicar(linha(c, CONTA).querySelector('[aria-label="Recebido"]'));
    await andar(45000);
    expect(naNuvem()).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
  });
  for (const [nome, espera] of [["antes de puxar", 3000], ["depois de puxar", 40000]]) {
    it(`formulário aberto, o outro aparelho separa, e ele muda só o dia (${nome})`, async () => {
      const c = await tela(JAN4);
      await abrir(c, CONTA);
      await andar(5000);
      await outroAplica(fechouA());
      await andar(espera);
      await mudarDia(c, "11");
      await clicar(botao(c, "Salvar"));
      await soEste(c);
      if (conflitos().length) { // mexeram na MESMA conta ao mesmo tempo: a edição dele fica na cópia, e nada dobra
        expect(espera).toBe(3000);
      } else expect(nuvem.ler(CHAVE).lancamentos.find((l) => l.id === "c1").data).toBe("2027-01-11");
      expect(naNuvem()).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
    });
  }
  it("com o formulário aberto num valor velho, ele digita outro: vale para o mês inteiro, sem dobrar", async () => {
    const c = await tela(JAN4);
    await abrir(c, CONTA);
    await andar(5000);
    await outroAplica(fechouA());
    await andar(40000);
    await digitar(c.querySelector(".mc-form .mc-inp-valor"), "4200");
    await clicar(botao(c, "Salvar"));
    await soEste(c);
    expect(naNuvem()).toEqual({ c1: 2700, "tk-2026-12-a": 1500 });
  });
  it.each([["digita outro valor", "8000", 6500], ["não mexe no valor", null, 3000]])("formulário aberto num valor velho, marca que recebeu e %s: não conta de novo o que saiu", async (_, digita, fica) => {
    const c = await tela(JAN4);
    await abrir(c, CONTA);
    await andar(5000);
    await outroAplica(fechouA());
    await andar(40000);
    if (digita) await digitar(c.querySelector(".mc-form .mc-inp-valor"), digita);
    await clicar([...c.querySelectorAll(".mc-form label")].find((l) => l.textContent.includes("Já recebi")).querySelector("input"));
    await clicar(botao(c, "Salvar"));
    await soEste(c);
    expect(naNuvem()).toEqual({ c1: fica, "tk-2026-12-a": 1500 });
    expect(nuvem.ler(CHAVE).lancamentos.find((l) => l.id === "c1").pago).toBe(true);
  });
  it("o mesmo, levando para os próximos: vai o valor digitado, sem o desconto do que já saiu", async () => {
    const d = contas();
    d.lancamentos.push({ ...d.lancamentos[0], id: "c2", data: "2027-02-10", valor: 7000 });
    nuvem.por(CHAVE, d, "2026-12-22T11:00:00.000Z");
    const c = await tela(JAN4);
    await abrir(c, CONTA);
    await andar(5000);
    await outroAplica(fechouA());
    await andar(40000);
    await digitar(c.querySelector(".mc-form .mc-inp-valor"), "8000");
    await clicar([...c.querySelectorAll(".mc-form label")].find((l) => l.textContent.includes("Já recebi")).querySelector("input"));
    await clicar(botao(c, "Salvar"));
    await clicar(botao(c, "Sim, atualizar próximos"));
    await andar(5000);
    expect(naNuvem()).toEqual({ c1: 6500, c2: 8000, "tk-2026-12-a": 1500 });
  });
  it("Voltar como estava num lote com um recusado: volta o resto, a conta de agora fica e ele diz por quê", async () => {
    const d = contas(), [c1, luz] = d.lancamentos;
    const antes = [{ ...c1, valor: 4500, pago: true, tk: { mes: "2026-12", piso: 400000, aplicado: 4500 } }, { ...luz, pago: true }];
    const sepDe = (id, desc, valor) => ({ id: `tk-2026-12-${id}`, tipo: "receita", desc, valor, data: "2027-01-08", catId: "sal", pago: false, obs: "", tk: { mes: "2026-12", ag: id, aplicado: valor } });
    Object.assign(c1, { valor: 2000, tk: { mes: "2026-12", piso: 400000, aplicado: 2000, fora: { a: 150000, b: 300000 } } });
    d.lancamentos.push(sepDe("a", "Aurora", 1500), sepDe("b", "Bosque", 3000));
    nuvem.por(CHAVE, d, "2027-01-11T11:00:00.000Z");
    nuvem.historico.push({ chave: CHAVE, acao: "lanc:despagou", quando: "2027-01-10T10:00:00.000Z", resumo: "Você desmarcou 2", antes, depois: antes.map((l) => ({ ...l, pago: false })) });
    const c = await tela(JAN12);
    await act(async () => { window.dispatchEvent(new CustomEvent("oink-abrir", { detail: "atividades" })); });
    await andar(300);
    await clicar([...c.querySelectorAll(".mc-ev")].find((e) => e.textContent.includes("desmarcou 2")).querySelector(".mc-voltar"));
    expect(document.body.textContent).toContain(`${CONTA} não voltou`);
    await andar(5000);
    expect(naNuvem()).toEqual({ c1: 2000, "tk-2026-12-a": 1500, "tk-2026-12-b": 3000 });
    expect(nuvem.ler(CHAVE).lancamentos.find((l) => l.id === "luz").pago).toBe(true);
    const reg = nuvem.historico.filter((e) => e.acao === "lanc:desfez");
    expect(reg.map((e) => [e.antes.map((l) => l.id), e.depois.map((l) => l.id)])).toEqual([[["luz"], ["luz"]]]);
  });
  it("Voltar como estava recusado: diz por quê, não muda nada e não registra que voltou", async () => {
    const d = contas();
    const tk = { mes: "2026-12", piso: 400000, aplicado: 4500 };
    Object.assign(d.lancamentos[0], { valor: 4500, pago: true, tk });
    nuvem.por(CHAVE, d, "2027-01-11T11:00:00.000Z");
    const antiga = { id: "tk-2026-12-a", tipo: "receita", desc: "Aurora", valor: 1500, data: "2027-01-08", catId: "sal", pago: false, obs: "", tk: { mes: "2026-12", ag: "a", aplicado: 1500 } };
    nuvem.historico.push({ chave: CHAVE, acao: "lanc:apagou", quando: "2027-01-10T10:00:00.000Z", resumo: "Você apagou Aurora", antes: [antiga], depois: [] });
    const c = await tela(JAN12);
    await act(async () => { window.dispatchEvent(new CustomEvent("oink-abrir", { detail: "atividades" })); });
    await andar(300);
    const n = nuvem.historico.length;
    const cartao = [...c.querySelectorAll(".mc-ev")].find((e) => e.textContent.includes("apagou Aurora"));
    await clicar(cartao.querySelector(".mc-voltar"));
    expect(cartao.textContent).not.toContain("Voltou como estava");
    expect(document.body.textContent).toContain("Aurora não voltou: a conta do mês já foi recebida.");
    await andar(5000);
    expect(naNuvem()).toEqual({ c1: 4500 });
    expect(nuvem.historico.slice(n).filter((e) => e.acao === "lanc:desfez")).toEqual([]);
  });
  it("abre a conta com a gravação automática no ar e salva sem mudar nada", async () => {
    vi.setSystemTime(new Date(JAN4));
    nuvem.por(TK, fechouA());
    nuvem.quando((op) => (op.id === CHAVE && op.tipo === "atualizar" ? "demora" : "ok"));
    const c = await tela(JAN4);
    await abrir(c, CONTA);
    await andar(5000);
    await clicar(botao(c, "Salvar"));
    await soEste(c);
    expect(naNuvem()).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
  });
  it("marca a luz como paga antes de puxar o que o outro aplicou: ficam as duas coisas, sem conflito", async () => {
    const c = await tela(JAN4);
    await andar(2000);
    await outroAplica(fechouA());
    await clicar(linha(c, "Luz").querySelector('[aria-label="Marcar como pago"]'));
    await andar(5000);
    expect(nuvem.ler(CHAVE).lancamentos.find((l) => l.id === "luz").pago).toBe(true);
    expect(naNuvem()).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
    expect(conflitos()).toEqual([]);
    expect(linha(c, "Aurora")).toBeTruthy();
  });
  it("digita um valor na conta antes de puxar o que o outro aplicou: fica a versão do outro, e o número dele vai para a cópia, com aviso", async () => {
    const c = await tela(JAN4);
    await andar(2000);
    await outroAplica(leitura(ag("b", "Bosque", 4500)));
    await abrir(c, CONTA);
    await digitar(c.querySelector(".mc-form .mc-inp-valor"), "8000");
    await clicar(botao(c, "Salvar"));
    await soEste(c);
    expect(naNuvem()).toEqual({ c1: 4500 });
    expect(conflitos()).toHaveLength(1);
    expect(nuvem.ler(conflitos()[0]).lancamentos.find((l) => l.id === "c1").valor).toBe(8000);
    expect(c.textContent).toContain("Carreguei a versão mais nova");
  });
  it("a nuvem recusa a gravação sem ninguém ter mexido: não fica tentando sem parar", async () => {
    const c = await tela(JAN4);
    await andar(2000);
    const n = nuvem.pedidos.length;
    nuvem.quando((op) => (op.id === CHAVE && op.tipo === "atualizar" ? "recusa-calada" : "ok"));
    await clicar(linha(c, "Luz").querySelector('[aria-label="Marcar como pago"]'));
    await andar(1000);
    expect(nuvem.pedidos.length - n).toBeLessThan(15);
    expect(conflitos()).toHaveLength(1); // a mudança dele fica guardada na cópia
  });
  it("a leitura demora num aparelho e o outro já separou: ninguém junta de volta", async () => {
    nuvem.por(TK, leitura(ag("a", "Aurora", 1500), ag("b", "Bosque", 3000)));
    await aparelho();
    await andar(100);
    nuvem.quando((op) => (op.id === TK ? "demora" : "ok"));
    await andar(5000);
    await outroAplica(fechouA());
    const n = registros().length;
    await andar(90000);
    expect(naNuvem()).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
    expect(registros()).toHaveLength(n);
  });
  it("resposta perdida e a rede caindo de novo em seguida: o registro de atividades não some", async () => {
    nuvem.por(TK, fechouA());
    let n = 0;
    nuvem.quando((op) => (op.id === CHAVE && op.tipo === "atualizar" ? (++n === 1 ? "perde-resposta" : "falha") : op.id === CHAVE && n === 1 ? "falha" : "ok"));
    await aparelho();
    await andar(35000);
    nuvem.semRegra();
    await andar(120000);
    expect(naNuvem()).toEqual({ c1: 3000, "tk-2026-12-a": 1500 });
    expect(registros()).toHaveLength(1);
  });
  it("o outro aparelho apaga o item que está aberto aqui: o faturamento não fica parado", async () => {
    const c = await tela(JAN4);
    await abrir(c, "Luz");
    const d = contas();
    d.lancamentos.pop();
    nuvem.por(CHAVE, d, new Date().toISOString());
    nuvem.por(TK, leitura(ag("b", "Bosque", 4500)));
    await andar(70000);
    expect(naNuvem()).toEqual({ c1: 4500 });
  });
  it("mudar só o dia e levar para os próximos: o valor do TakeOne não vai junto", async () => {
    const d = contas();
    d.lancamentos.push({ ...d.lancamentos[0], id: "c2", data: "2027-02-10", valor: 7000 });
    nuvem.por(CHAVE, d, "2026-12-22T11:00:00.000Z");
    vi.setSystemTime(new Date(JAN4));
    nuvem.por(TK, fechouA());
    const c = await tela(JAN4);
    await andar(1000);
    await abrir(c, CONTA);
    await mudarDia(c, "12");
    await clicar(botao(c, "Salvar"));
    await clicar(botao(c, "Sim, atualizar próximos"));
    await andar(5000);
    const c2 = nuvem.ler(CHAVE).lancamentos.find((l) => l.id === "c2");
    expect([c2.valor, c2.data]).toEqual([7000, "2027-02-12"]);
  });
});
