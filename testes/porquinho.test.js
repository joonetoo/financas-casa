// @vitest-environment jsdom
// O porquinho desenhado (19/12/2026): roupa certa por época, cara certa por humor.
import { describe, it, expect, afterEach, vi } from "vitest";
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import Porquinho, { pecasDoPorquinho, humorDoMes } from "../src/visual/Porquinho.jsx";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe("peças do porquinho", () => {
  it("sem época: a roupa do dia a dia e a cara parada", () => {
    expect(pecasDoPorquinho(null, "parado")).toEqual({ roupa: "comum", humor: "parado" });
    expect(pecasDoPorquinho(undefined).roupa).toBe("comum");
  });
  it("cada época tem a sua roupa", () => {
    for (const e of ["natal", "ano", "carnaval", "pascoa"]) expect(pecasDoPorquinho(e).roupa).toBe(e);
    expect(pecasDoPorquinho("festa-junina").roupa).toBe("comum");
  });
  it("a cara segue o humor, com qualquer roupa; humor estranho vira parado", () => {
    expect(pecasDoPorquinho(null, "feliz").humor).toBe("feliz");
    expect(pecasDoPorquinho("natal", "susto").humor).toBe("susto");
    expect(pecasDoPorquinho(null, "qualquer").humor).toBe("parado");
  });
});

describe("cara do mês", () => {
  it("Minhas contas: saldo negativo dá susto; zero ou positivo fica parado", () => {
    expect(humorDoMes({ saldo: -0.01 })).toBe("susto");
    expect(humorDoMes({ saldo: 0 })).toBe("parado");
    expect(humorDoMes({ saldo: 726.5 })).toBe("parado");
  });
  it("comemorando (marcou como pago) fica feliz, mesmo no vermelho", () => {
    expect(humorDoMes({ saldo: 100, festejando: true })).toBe("feliz");
    expect(humorDoMes({ saldo: -100, festejando: true })).toBe("feliz");
  });
  it("Casa: usado passando do previsto dá susto; igual ou abaixo fica parado", () => {
    expect(humorDoMes({ usado: 5786.9, orcado: 5786.89 })).toBe("susto");
    expect(humorDoMes({ usado: 5786.89, orcado: 5786.89 })).toBe("parado");
    expect(humorDoMes({ usado: 1000, orcado: 5786.89 })).toBe("parado");
  });
  it("mês sem previsto ou sem números não assusta", () => {
    expect(humorDoMes({ usado: 300, orcado: 0 })).toBe("parado");
    expect(humorDoMes({})).toBe("parado");
    expect(humorDoMes()).toBe("parado");
    expect(humorDoMes({ saldo: NaN })).toBe("parado");
  });
});

describe("componente", () => {
  let raiz, el;
  afterEach(() => { act(() => raiz.unmount()); el.remove(); });
  const montar = (props) => {
    el = document.createElement("div");
    document.body.appendChild(el);
    raiz = createRoot(el);
    act(() => raiz.render(React.createElement(Porquinho, props)));
    return el.querySelector(".pq");
  };

  it("é um desenho só, decorativo, com a roupa da época e as três caras dentro", () => {
    const pq = montar({ epoca: "carnaval", humor: "parado" });
    expect(pq.getAttribute("aria-hidden")).toBe("true");
    expect(pq.dataset.roupa).toBe("carnaval");
    expect(pq.querySelectorAll("svg").length).toBe(1);
    expect(pq.querySelectorAll("img").length).toBe(0);
    expect([...pq.querySelectorAll(".cara")].map((c) => c.getAttribute("class"))).toEqual(["cara c-normal", "cara c-feliz", "cara c-susto"]);
    expect(pq.querySelector(".p-aceno") && pq.querySelector(".p-moedinha") && pq.querySelector(".p-gota")).toBeTruthy();
  });
  it("a cara visível segue o humor", () => {
    expect(montar({ epoca: null, humor: "susto" }).dataset.humor).toBe("susto");
  });
  it("cutucado ri um instante, mesmo no mês do susto, e volta ao que era", () => {
    vi.useFakeTimers();
    const pq = montar({ epoca: null, humor: "susto" });
    act(() => pq.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(pq.dataset.humor).toBe("feliz");
    act(() => vi.advanceTimersByTime(2000));
    expect(pq.dataset.humor).toBe("susto");
    vi.useRealTimers();
  });
  it("dois porquinhos na mesma tela não dividem o recorte do braço", () => {
    const pq = montar({ epoca: null });
    const outro = document.createElement("div");
    document.body.appendChild(outro);
    const raiz2 = createRoot(outro);
    act(() => raiz2.render(React.createElement(Porquinho, { epoca: "natal" })));
    const ids = [pq, outro].map((x) => x.querySelector("clipPath").id);
    expect(ids[0]).not.toBe(ids[1]);
    expect(pq.querySelector(`[clip-path="url(#${ids[0]})"]`)).toBeTruthy();
    act(() => raiz2.unmount());
    outro.remove();
  });
});
