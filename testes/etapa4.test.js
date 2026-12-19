// Etapa 4 (Mac): as contas novas que só leem os dados (nada grava).
import { describe, it, expect } from "vitest";
import { aPagarDoPeriodo, diaCurto } from "../src/pessoal/logica.js";

const l = (id, data, valor, extra = {}) => ({ id, data, valor, tipo: "despesa", pago: false, desc: id, ...extra });

describe("cartão A pagar do Mac", () => {
  it("pega só saídas não pagas que contam na soma, da data mais cedo pra mais tarde", () => {
    const itens = [
      l("c", "2026-12-20", 100),
      l("a", "2026-12-05", 50.1),
      l("pago", "2026-12-01", 999, { pago: true }),
      l("receita", "2026-12-02", 500, { tipo: "receita" }),
      l("fora", "2026-12-03", 70, { foraSoma: true }),
      l("b", "2026-12-08", 0.2),
    ];
    const r = aPagarDoPeriodo(itens);
    expect(r.itens.map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(r.total).toBe(150.3);
    expect(r.ate).toBe("2026-12-20");
  });

  it("sem nada a pagar devolve lista vazia, total zero e sem dia", () => {
    expect(aPagarDoPeriodo([l("p", "2026-12-01", 10, { pago: true })])).toEqual({ itens: [], total: 0, ate: null });
  });

  it("não mexe na lista que recebeu", () => {
    const itens = [l("b", "2026-12-09", 1), l("a", "2026-12-01", 1)];
    const copia = JSON.stringify(itens);
    aPagarDoPeriodo(itens);
    expect(JSON.stringify(itens)).toBe(copia);
  });
});

describe("dia curto", () => {
  it("escreve o dia da semana e o dia do mês", () => {
    expect(diaCurto("2026-12-07")).toBe("seg, 07");
    expect(diaCurto("2026-12-20")).toBe("dom, 20");
  });
});

import { contasFixasDoMes, ultimosLancamentos } from "../src/casaResumo.js";

describe("Resumo da Casa no Mac", () => {
  const month = {
    contasCasaItems: [
      { id: "1", name: "Aluguel", valor: 1450 },
      { id: "2", name: "Luz", valor: 200 },
      { id: "3", name: "Zerada", valor: 0 },
    ],
    lancamentos: {
      contasCasa: [{ id: "a", desc: "Aluguel", valor: 1500 }],
      mercado: [{ id: "m1", desc: "Feira", valor: 10 }, { id: "m2", desc: "Atacado", valor: 20 }],
      feira: [],
    },
  };
  const cats = [{ key: "contasCasa" }, { key: "mercado" }, { key: "feira" }];

  it("contas fixas: lançada = tem lançamento com o mesmo nome; conta zerada não entra", () => {
    const r = contasFixasDoMes(month);
    expect(r.itens.map((i) => [i.nome, i.pago, i.valor])).toEqual([["Aluguel", true, 1500], ["Luz", false, 200]]);
    expect(r.pagas).toBe(1);
  });

  it("contas fixas aguenta mês sem catálogo nem lançamentos", () => {
    expect(contasFixasDoMes({})).toEqual({ itens: [], pagas: 0 });
  });

  it("últimos: o fim da lista de cada categoria, na ordem das categorias, até o máximo", () => {
    const r = ultimosLancamentos(month, cats);
    expect(r.map((x) => x.item.id)).toEqual(["a", "m2"]);
    expect(ultimosLancamentos(month, cats, 1).length).toBe(1);
  });
});
