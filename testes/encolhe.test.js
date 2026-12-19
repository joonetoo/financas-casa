import { describe, it, expect } from "vitest";
import { quantoEncolheu, porcoNaFaixa } from "../src/pessoal/encolhe.js";

describe("cartão verde que encolhe", () => {
  const base = { h0: 213, h1: 72, topo: 10 };
  it("parado no alto da página fica aberto", () => {
    expect(quantoEncolheu({ ...base, fundo: 300 })).toBe(0);
  });
  it("acompanha a rolagem no meio do caminho", () => {
    const p = quantoEncolheu({ ...base, fundo: 10 + 142.5 });
    expect(p).toBeGreaterThan(0.49);
    expect(p).toBeLessThan(0.51);
  });
  it("rolou bastante: vira faixa e para ali", () => {
    expect(quantoEncolheu({ ...base, fundo: -500 })).toBe(1);
  });
  it("com reduzir movimento troca de uma vez", () => {
    expect(quantoEncolheu({ ...base, fundo: 10 + 200, reduz: true })).toBe(0);
    expect(quantoEncolheu({ ...base, fundo: 10 + 150, reduz: true })).toBe(1);
  });
  it("medida estranha não quebra (fica aberto)", () => {
    expect(quantoEncolheu({ h0: 0, h1: 72, topo: 10, fundo: 0 })).toBe(0);
  });
  it("porquinho encolhe e sobe pra ficar só a cabeça na faixa", () => {
    const r = porcoNaFaixa({ caixa: { esq: 180, cima: 20, larg: 171, alt: 171 }, largCartao: 343, tam: 118, topo: 5, direita: 8 });
    expect(r.s).toBeCloseTo(118 / 171, 3);
    expect(r.y).toBeLessThan(0);
  });
});
