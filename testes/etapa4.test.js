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
