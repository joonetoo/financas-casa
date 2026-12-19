// Etapa 4 (Mac): as contas novas que só leem os dados (nada grava).
import { describe, it, expect } from "vitest";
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
