// @vitest-environment jsdom
// O porquinho 3D vivo (etapa 3 da proposta de dezembro): peças certas por época e humor.
import { describe, it, expect, afterEach } from "vitest";
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import Porquinho, { pecasDoPorquinho, humorDoMes } from "../src/visual/Porquinho.jsx";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const nome = (src) => (src ? String(src).split("/").pop().replace(/\.webp$/, "") : null);

describe("peças do porquinho", () => {
  it("dia comum: gravata verde, sem chapéu", () => {
    const p = pecasDoPorquinho(null, "parado");
    expect(nome(p.corpo)).toBe("corpo-largo");
    expect(nome(p.braco)).toBe("braco");
    expect(nome(p.cabeca)).toBe("cabeca-parado");
    expect(p.chapeu).toBe(null);
  });
  it("cada época troca o corpo e põe o chapéu dela", () => {
    expect(nome(pecasDoPorquinho("natal").corpo)).toBe("corpo-natal");
    expect(nome(pecasDoPorquinho("natal").chapeu)).toBe("chapeu-natal");
    expect(nome(pecasDoPorquinho("ano").corpo)).toBe("corpo-anonovo");
    expect(nome(pecasDoPorquinho("ano").chapeu)).toBe("chapeu-anonovo");
    expect(nome(pecasDoPorquinho("carnaval").corpo)).toBe("corpo-carnaval");
    expect(nome(pecasDoPorquinho("carnaval").chapeu)).toBe("chapeu-carnaval");
    expect(nome(pecasDoPorquinho("pascoa").corpo)).toBe("corpo-pascoa");
    expect(nome(pecasDoPorquinho("pascoa").chapeu)).toBe("chapeu-pascoa");
  });
  it("o humor escolhe a cabeça; humor desconhecido vira parado", () => {
    expect(nome(pecasDoPorquinho(null, "feliz").cabeca)).toBe("cabeca-feliz");
    expect(nome(pecasDoPorquinho("natal", "susto").cabeca)).toBe("cabeca-susto");
    expect(pecasDoPorquinho(null, "qualquer").humor).toBe("parado");
  });
});

describe("humor do mês", () => {
  it("Minhas contas: saldo negativo dá susto; zero ou positivo fica parado", () => {
    expect(humorDoMes({ saldo: -0.01 })).toBe("susto");
    expect(humorDoMes({ saldo: 0 })).toBe("parado");
    expect(humorDoMes({ saldo: 726.5 })).toBe("parado");
  });
  it("comemorando (lançou ou pagou) fica feliz, mesmo no vermelho", () => {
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
    return [...el.querySelectorAll("img")].map((i) => nome(i.getAttribute("src")));
  };

  it("empilha corpo, braço, cabeça e chapéu, nessa ordem, decorativo", () => {
    const imgs = montar({ epoca: "carnaval", humor: "parado" });
    expect(imgs.slice(0, 3)).toEqual(["corpo-carnaval", "braco", "cabeca-parado"]);
    expect(imgs[imgs.length - 1]).toBe("chapeu-carnaval");
    expect(el.querySelector(".pq").getAttribute("aria-hidden")).toBe("true");
    expect([...el.querySelectorAll("img")].every((i) => i.getAttribute("alt") === "")).toBe(true);
  });
  it("a cara visível segue o humor", () => {
    montar({ epoca: null, humor: "susto" });
    const on = [...el.querySelectorAll(".pq-cara.on")].map((i) => nome(i.getAttribute("src")));
    expect(on).toEqual(["cabeca-susto"]);
    expect(el.querySelector(".pq").dataset.humor).toBe("susto");
  });
  it("só carrega as peças da época do dia", () => {
    const imgs = montar({ epoca: "pascoa" });
    expect(imgs.some((n) => /natal|anonovo|carnaval|largo/.test(n))).toBe(false);
    const comum = (() => { act(() => raiz.unmount()); el.remove(); return montar({ epoca: null }); })();
    expect(comum.some((n) => /chapeu|natal|anonovo|carnaval|pascoa/.test(n))).toBe(false);
  });
});
