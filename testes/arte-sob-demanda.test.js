// @vitest-environment jsdom
// Limpeza (etapa 5): a arte das épocas (src/festas/arte.js) virou um pedaço baixado só quando precisa.
// O aviso de festa tem de funcionar com a arte chegando depois e também se ela nunca chegar.
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, vi, afterEach } from "vitest";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const natal = { tipo: "natal", ano: 2026, chave: "oink-festa-natal-2026", titulo: "Feliz Natal" };

async function montar(AvisoFesta, aviso, onFechar = () => {}) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const raiz = createRoot(el);
  await act(async () => raiz.render(React.createElement(AvisoFesta, { aviso, onFechar })));
  return { el, fim: () => { act(() => raiz.unmount()); el.remove(); } };
}

afterEach(() => { vi.doUnmock("../src/festas/arte.js"); vi.resetModules(); });

describe("arte das épocas sob demanda", () => {
  it("com a arte: o aviso de Natal mostra o palco desenhado, o texto e o botão", async () => {
    vi.resetModules();
    const { default: AvisoFesta } = await import("../src/festas/AvisoFesta.jsx");
    const { el, fim } = await montar(AvisoFesta, natal);
    await vi.waitFor(() => expect(el.querySelector(".fx-palco-f .fx-neve")).toBeTruthy());
    expect(el.textContent).toContain("Feliz Natal");
    expect(el.querySelector("button.fx-bt")).toBeTruthy();
    expect(el.querySelector("style").textContent).toContain(".fx-porco-svg"); // CSS_FESTA entrou
    fim();
  });

  it("nos quatro avisos o porquinho é o do app, com a roupa da festa (nunca mais o antigo)", async () => {
    vi.resetModules();
    const { default: AvisoFesta } = await import("../src/festas/AvisoFesta.jsx");
    for (const tipo of ["natal", "ano", "carnaval", "pascoa"]) {
      const { el, fim } = await montar(AvisoFesta, { tipo, ano: 2027, chave: "x", titulo: "Festa" });
      await vi.waitFor(() => expect(el.querySelectorAll(".pq")).toHaveLength(1));
      expect(el.querySelector(".pq").dataset.roupa).toBe(tipo);
      expect(el.querySelector(".fx-porco")).toBeNull();
      expect(!!el.querySelector(".fx-garrafa")).toBe(tipo === "ano");
      fim();
    }
  });

  it("sem a arte (falhou ao baixar): o aviso aparece só com texto e botão, e o botão fecha", async () => {
    vi.resetModules();
    vi.doMock("../src/festas/arte.js", () => { throw new Error("sem internet"); });
    const { default: AvisoFesta } = await import("../src/festas/AvisoFesta.jsx");
    const onFechar = vi.fn();
    const { el, fim } = await montar(AvisoFesta, natal, onFechar);
    await vi.waitFor(() => expect(el.textContent).toContain("Feliz Natal"));
    expect(el.querySelector(".fx-palco-f, .pq")).toBeNull();
    vi.useFakeTimers();
    act(() => el.querySelector("button.fx-bt").click());
    act(() => vi.advanceTimersByTime(400));
    vi.useRealTimers();
    expect(onFechar).toHaveBeenCalledTimes(1);
    fim();
  });

  it("o logo sem arte não quebra: só fica sem o gorrinho", async () => {
    vi.resetModules();
    vi.doMock("../src/festas/arte.js", () => { throw new Error("sem internet"); });
    const { LogoTexto, EpocaProvider } = await import("../src/festas/Epoca.jsx");
    const el = document.createElement("div");
    document.body.appendChild(el);
    const raiz = createRoot(el);
    await act(async () => raiz.render(React.createElement(EpocaProvider, { epoca: "natal" },
      React.createElement(LogoTexto))));
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(el.textContent).toContain("oink");
    expect(el.querySelector(".fx-logo-gorro")).toBeNull();
    act(() => raiz.unmount());
    el.remove();
  });
});
