// O resumo do que mudou na Casa (src/casaMudancas.js), que vai pro cofre a cada gravação.
import { describe, it, expect } from "vitest";
import { mudancasCasa, MAX_MUDANCAS } from "../src/casaMudancas.js";

const ROT = { mercado: "Mercado", feira: "Feira da semana" };
const mes = (extra = {}) => ({
  id: "dez", label: "Dezembro", joel: 0, antonio: 1500,
  contasCasaItems: [{ id: "c1", name: "Aluguel", valor: 1309.51 }],
  servicosItems: [{ id: "s1", name: "Spotify", valor: 31.9 }],
  orcamentos: { mercado: 1200, feira: 200 },
  lancamentos: { mercado: [{ id: "l1", desc: "Atacadão", valor: 210 }], feira: [] },
  ...extra,
});
const doc = (m = mes(), extra = {}) => ({ anos: [{ id: "a26", label: "2026", months: [m] }], ...extra });
const uma = (a, d) => {
  const r = mudancasCasa(a, d, ROT);
  expect(r).toHaveLength(1);
  return r[0];
};

describe("mudancasCasa", () => {
  it("nada mudou: nada a registrar", () => {
    expect(mudancasCasa(doc(), doc(), ROT)).toEqual([]);
    expect(mudancasCasa(null, doc(), ROT)).toEqual([]);
  });

  it("lançou: diz o quê, quanto, onde e leva só o lançamento", () => {
    const m = mes();
    m.lancamentos.mercado = [...m.lancamentos.mercado, { id: "l2", desc: "Mercado", valor: 84.3 }];
    const e = uma(doc(), doc(m));
    expect(e.acao).toBe("casa:lancamento");
    expect(e.resumo).toBe('Você lançou "Mercado" de 84,30 em Mercado, Dezembro de 2026');
    expect(e.depois).toEqual({ id: "l2", desc: "Mercado", valor: 84.3 });
    expect(e.antes).toBeUndefined();
  });

  it("mudou o valor de uma conta fixa", () => {
    const m = mes({ contasCasaItems: [{ id: "c1", name: "Aluguel", valor: 1350 }] });
    const e = uma(doc(), doc(m));
    expect(e.resumo).toBe("Você mudou Aluguel de 1.309,51 para 1.350,00 em Dezembro de 2026");
    expect(e.antes).toEqual({ id: "c1", name: "Aluguel", valor: 1309.51 });
    expect(e.depois).toEqual({ id: "c1", name: "Aluguel", valor: 1350 });
  });

  it("apagou um mês: leva o mês inteiro (dá pra recuperar), não o documento", () => {
    const antes = { anos: [{ id: "a26", label: "2026", months: [mes({ id: "mar", label: "Março" }), mes()] }] };
    const e = uma(antes, doc());
    expect(e.resumo).toBe("Você apagou o mês de Março de 2026");
    expect(e.antes.id).toBe("mar");
    expect(e.antes.anos).toBeUndefined();
  });

  it("apagou e mudou lançamentos, orçamento, parte do Antonio e categoria escondida", () => {
    const m = mes({ antonio: 1600, orcamentos: { mercado: 1300, feira: 200 } });
    m.lancamentos.mercado = [];
    const r = mudancasCasa(doc(), doc(m, { catsOcultas: ["feira"] }), ROT).map((e) => e.resumo);
    expect(r).toEqual([
      "Você mudou a parte do Antonio em Dezembro de 2026 de 1.500,00 para 1.600,00",
      "Você mudou o orçamento de Mercado em Dezembro de 2026 de 1.200,00 para 1.300,00",
      'Você apagou o lançamento "Atacadão" de 210,00 em Mercado, Dezembro de 2026',
      "Você escondeu a categoria Feira da semana",
    ]);
  });

  it("criou e apagou ano: leva só o nome e os meses", () => {
    const novo = { id: "a27", label: "2027", months: [mes({ id: "jan", label: "Janeiro" })] };
    const e = uma(doc(), { anos: [...doc().anos, novo] });
    expect(e.resumo).toBe("Você criou o ano 2027");
    expect(e.depois).toEqual({ id: "a27", label: "2027", meses: ["Janeiro"] });
  });

  it("troca grande (apagar tudo, importar): um registro só, com a lista de resumos", () => {
    const muitos = mes();
    muitos.lancamentos.mercado = Array.from({ length: MAX_MUDANCAS + 5 }, (_, i) => ({ id: `n${i}`, desc: "x", valor: 1 }));
    const r = mudancasCasa(doc(), doc(muitos), ROT);
    expect(r).toHaveLength(1);
    expect(r[0].acao).toBe("casa:muitas");
    expect(r[0].depois.resumos).toHaveLength(MAX_MUDANCAS + 6); // +5 novos e o Atacadão apagado
    expect(JSON.stringify(r[0])).not.toContain('"anos"');
  });

  it("dados com pedaços faltando não quebram", () => {
    expect(() => mudancasCasa({ anos: [{ id: "a", label: "x", months: [{ id: "m", label: "M" }] }] },
      { anos: [{ id: "a", label: "x", months: [{ id: "m", label: "M", lancamentos: { mercado: [{ id: 1, desc: "a", valor: 2 }] } }] }] }, ROT)).not.toThrow();
  });
});
