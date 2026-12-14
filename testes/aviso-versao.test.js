// @vitest-environment jsdom
// Aviso de "versão nova" (2026-12-14): só recarrega com tudo salvo e sem erro; "Depois" some; sem internet não confere.
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import AvisoVersao, { ehVersaoNova, buscarVersao, momentoLivre } from "../src/AvisoVersao.jsx";
import { registrarSalvamento, estadoSalvamento } from "../src/salvamento.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let raiz, caixa, sair = [];
const andar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const botao = (txt) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.trim().includes(txt));
const resposta = (versao) => () => Promise.resolve({ ok: true, json: () => Promise.resolve({ versao }) });

async function montar(props) {
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
  await act(async () => { raiz.render(React.createElement(AvisoVersao, props)); });
}
beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); });
afterEach(async () => {
  await act(async () => { raiz?.unmount(); });
  caixa?.remove();
  sair.forEach((f) => f()); sair = [];
  vi.useRealTimers();
});

describe("carimbo", () => {
  it("só é versão nova quando o carimbo publicado é outro (e nunca no servidor de teste)", () => {
    expect(ehVersaoNova("20261214-b", "20261214-a")).toBe(true);
    expect(ehVersaoNova("20261214-a", "20261214-a")).toBe(false);
    expect(ehVersaoNova(null, "20261214-a")).toBe(false);
    expect(ehVersaoNova("x", "dev")).toBe(false);
  });
  it("arquivo que falha ou vem estranho não vira aviso", async () => {
    expect(await buscarVersao(() => Promise.reject(new Error("rede")))).toBe(null);
    expect(await buscarVersao(() => Promise.resolve({ ok: false }))).toBe(null);
    expect(await buscarVersao(() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) }))).toBe(null);
    expect(await buscarVersao(resposta("v2"))).toBe("v2");
  });
});

describe("registro de salvamento", () => {
  it("junta todas as partes: qualquer uma ocupada ou com erro segura a atualização", () => {
    let a = { ocupado: false }, b = { ocupado: false };
    sair.push(registrarSalvamento(() => a), registrarSalvamento(() => b));
    expect(estadoSalvamento().tudoSalvo).toBe(true);
    b = { ocupado: true };
    expect(estadoSalvamento().tudoSalvo).toBe(false);
    b = { erro: true };
    expect(estadoSalvamento()).toMatchObject({ erro: true, tudoSalvo: false });
    const quebra = registrarSalvamento(() => { throw new Error("x"); });
    b = {};
    expect(estadoSalvamento().tudoSalvo).toBe(false); // na dúvida, espera
    quebra();
    expect(estadoSalvamento().tudoSalvo).toBe(true);
  });
});

describe("o cartãozinho", () => {
  it("Atualizar espera terminar de salvar e só então recarrega", async () => {
    let ocupado = false;
    sair.push(registrarSalvamento(() => ({ ocupado })));
    const recarregar = vi.fn();
    await montar({ buscar: resposta("nova"), recarregar });
    await andar(3500);
    expect(document.querySelector(".av-toast").textContent).toContain("Tem uma versão nova do Oink");
    ocupado = true;
    await act(async () => { botao("Atualizar").click(); });
    await andar(5000);
    expect(document.querySelector(".av-toast").textContent).toContain("Terminando de salvar");
    expect(recarregar).not.toHaveBeenCalled();
    ocupado = false;
    await andar(1200);
    expect(document.querySelector(".av-toast").textContent).toContain("Tudo salvo");
    await andar(1500);
    expect(recarregar).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem("oink-atualizou")).toBe("1");
  });

  it("com erro ao salvar nunca recarrega", async () => {
    sair.push(registrarSalvamento(() => ({ erro: true })));
    const recarregar = vi.fn();
    await montar({ buscar: resposta("nova"), recarregar });
    await andar(3500);
    // com erro o aviso nem sobe
    expect(document.querySelector(".av-toast")).toBe(null);
    await andar(60000);
    expect(recarregar).not.toHaveBeenCalled();
  });

  it("não sobe com um campo em uso nem com a folha de lançar aberta; Depois some", async () => {
    const campo = document.createElement("input");
    document.body.appendChild(campo);
    campo.focus();
    expect(momentoLivre()).toBe(false);
    await montar({ buscar: resposta("nova"), recarregar: vi.fn() });
    await andar(3500);
    expect(document.querySelector(".av-toast")).toBe(null);
    campo.blur(); campo.remove();
    const folha = document.createElement("div");
    folha.className = "mc-folha";
    document.body.appendChild(folha);
    await andar(1600);
    expect(document.querySelector(".av-toast")).toBe(null);
    folha.remove();
    await andar(1600);
    expect(document.querySelector(".av-toast")).toBeTruthy();
    await act(async () => { botao("Depois").click(); });
    await andar(400);
    expect(document.querySelector(".av-toast")).toBe(null);
    await andar(6 * 60 * 1000);
    expect(document.querySelector(".av-toast")).toBe(null);
  });

  it("mesma versão, ou sem internet: nada aparece", async () => {
    const buscar = vi.fn(resposta("teste"));
    await montar({ buscar, recarregar: vi.fn() });
    await andar(3500);
    expect(document.querySelector(".av-toast")).toBe(null);
    await act(async () => { raiz.unmount(); });
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const buscar2 = vi.fn(resposta("nova"));
    await montar({ buscar: buscar2, recarregar: vi.fn() });
    await andar(3500);
    expect(buscar2).not.toHaveBeenCalled();
    online.mockRestore();
  });

  it("depois de recarregar mostra \"Oink atualizado\" uma vez", async () => {
    sessionStorage.setItem("oink-atualizou", "1");
    await montar({ recarregar: vi.fn() });
    expect(document.body.textContent).toContain("Oink atualizado");
    expect(sessionStorage.getItem("oink-atualizou")).toBe(null);
    await andar(3000);
    expect(document.body.textContent).not.toContain("Oink atualizado");
  });
});
