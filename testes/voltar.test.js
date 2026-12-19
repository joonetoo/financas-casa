// @vitest-environment jsdom
// O voltar do aparelho fecha o que está aberto, um de cada vez (src/voltar.js). Só histórico do navegador: nada de dados.
import { describe, it, expect, vi } from "vitest";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { useVoltar } from "../src/voltar.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const espera = (ms = 30) => act(() => new Promise((r) => setTimeout(r, ms)));

function Tela({ expor }) {
  const [a, setA] = useState(false);
  const [b, setB] = useState(false);
  useVoltar(a, () => setA(false));
  useVoltar(b, () => setB(false));
  expor.setA = setA; expor.setB = setB; expor.a = a; expor.b = b;
  return null;
}

describe("voltar do aparelho", () => {
  it("fecha o de cima primeiro, depois o de baixo, e não deixa entrada sobrando", async () => {
    const expor = {};
    const raiz = createRoot(document.createElement("div"));
    await act(async () => raiz.render(React.createElement(Tela, { expor })));
    const antes = window.history.length;

    await act(async () => expor.setA(true));
    await espera();
    expect(window.history.length).toBe(antes + 1); // uma entrada por coisa aberta
    await act(async () => expor.setB(true));
    await espera();
    expect(window.history.length).toBe(antes + 2);
    const empurra = vi.spyOn(window.history, "pushState");

    window.history.back(); // o gesto de voltar
    await espera(80);
    expect(expor.b).toBe(false);
    expect(expor.a).toBe(true);

    window.history.back();
    await espera(80);
    expect(expor.a).toBe(false);
    // depois de um voltar, nunca cria entrada nova (o Chrome do Android pula entrada criada sem toque e sai do app)
    expect(empurra).not.toHaveBeenCalled();
    empurra.mockRestore();
  });

  it("fechar pelo botão da tela gasta a nossa entrada sem fechar mais nada", async () => {
    const expor = {};
    const raiz = createRoot(document.createElement("div"));
    await act(async () => raiz.render(React.createElement(Tela, { expor })));
    const volta = vi.spyOn(window.history, "go");
    await act(async () => expor.setA(true));
    await espera();
    await act(async () => expor.setA(false));
    await espera(80);
    expect(volta).toHaveBeenCalledTimes(1);
    expect(window.history.state).toBe(null);
    // abrir de novo e voltar ainda funciona
    await act(async () => expor.setB(true));
    await espera();
    volta.mockRestore();
    window.history.back();
    await espera(80);
    expect(expor.b).toBe(false);
  });
});
