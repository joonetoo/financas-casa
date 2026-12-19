// @vitest-environment jsdom
// Carnaval e Páscoa (proposta de dezembro, etapa 3): datas móveis calculadas pela Páscoa, aparência e avisos.
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, vi } from "vitest";
import { pascoa, carnaval, aparenciaDoDia, avisoDoDia, avisoPendente, marcarAvisoVisto } from "../src/festas.js";
import AvisoFesta from "../src/festas/AvisoFesta.jsx";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const dia = (a, m, d, h = 12, min = 0, s = 0) => new Date(a, m - 1, d, h, min, s);
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const memoria = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

describe("Páscoa e Carnaval", () => {
  it("Páscoa: 28/03/2027, 16/04/2028, 01/04/2029 (e anos conhecidos)", () => {
    expect(ymd(pascoa(2027))).toBe("2027-03-28");
    expect(ymd(pascoa(2028))).toBe("2028-04-16");
    expect(ymd(pascoa(2029))).toBe("2029-04-01");
    expect(ymd(pascoa(2026))).toBe("2026-04-05");
    expect(ymd(pascoa(2038))).toBe("2038-04-25"); // a mais tarde possível
    expect(ymd(pascoa(2285))).toBe("2285-03-22"); // a mais cedo possível
  });
  it("terça de Carnaval = Páscoa − 47: 09/02/2027, 29/02/2028 (bissexto)", () => {
    expect(ymd(carnaval(2027))).toBe("2027-02-09");
    expect(carnaval(2027).getDay()).toBe(2);
    expect(ymd(carnaval(2028))).toBe("2028-02-29");
    expect(ymd(carnaval(2026))).toBe("2026-02-17");
  });
});

describe("aparência nos limites de cada época", () => {
  it("Carnaval 2027: 05/02 (sexta) a 10/02 (quarta de cinzas)", () => {
    expect(aparenciaDoDia(dia(2027, 2, 4, 23, 59, 59))).toBe(null);
    expect(aparenciaDoDia(dia(2027, 2, 5, 0, 0, 0))).toBe("carnaval");
    expect(aparenciaDoDia(dia(2027, 2, 10, 23, 59, 59))).toBe("carnaval");
    expect(aparenciaDoDia(dia(2027, 2, 11, 0, 0, 0))).toBe(null);
  });
  it("Páscoa 2027: 21/03 (Ramos) a 28/03", () => {
    expect(aparenciaDoDia(dia(2027, 3, 20, 23, 59, 59))).toBe(null);
    expect(aparenciaDoDia(dia(2027, 3, 21, 0, 0, 0))).toBe("pascoa");
    expect(aparenciaDoDia(dia(2027, 3, 28, 23, 59, 59))).toBe("pascoa");
    expect(aparenciaDoDia(dia(2027, 3, 29, 0, 0, 0))).toBe(null);
  });
  it("Natal e Ano novo continuam iguais", () => {
    expect(aparenciaDoDia(dia(2026, 11, 30))).toBe(null);
    expect(aparenciaDoDia(dia(2026, 12, 1))).toBe("natal");
    expect(aparenciaDoDia(dia(2026, 12, 26, 23, 59))).toBe("natal");
    expect(aparenciaDoDia(dia(2026, 12, 27))).toBe("ano");
    expect(aparenciaDoDia(dia(2027, 1, 6, 23, 59))).toBe("ano");
    expect(aparenciaDoDia(dia(2027, 1, 7))).toBe(null);
  });
  it("as épocas nunca se encostam: cada dia de 2026 a 2040 tem no máximo uma, e cada uma dura o que deve", () => {
    for (let ano = 2026; ano <= 2040; ano++) {
      const dias = { natal: 0, ano: 0, carnaval: 0, pascoa: 0 };
      for (let d = new Date(ano, 0, 1, 12); d.getFullYear() === ano; d.setDate(d.getDate() + 1)) {
        const e = aparenciaDoDia(d);
        if (e) dias[e]++;
      }
      expect(dias).toEqual({ natal: 26, ano: 11, carnaval: 6, pascoa: 8 });
    }
  });
});

describe("avisos de Carnaval e Páscoa", () => {
  it("Bom Carnaval: sábado a terça (06 a 09/02/2027)", () => {
    expect(avisoDoDia(dia(2027, 2, 5, 23, 59, 59))).toBe(null);
    expect(avisoDoDia(dia(2027, 2, 6, 0, 0, 0))).toMatchObject({ tipo: "carnaval", ano: 2027, chave: "oink-festa-carnaval-2027", titulo: "Bom Carnaval" });
    expect(avisoDoDia(dia(2027, 2, 9, 23, 59, 59))).toMatchObject({ tipo: "carnaval" });
    expect(avisoDoDia(dia(2027, 2, 10, 0, 0, 0))).toBe(null);
  });
  it("Feliz Páscoa: domingo e a segunda seguinte (28 e 29/03/2027)", () => {
    expect(avisoDoDia(dia(2027, 3, 27, 23, 59, 59))).toBe(null);
    expect(avisoDoDia(dia(2027, 3, 28, 0, 0, 0))).toMatchObject({ tipo: "pascoa", chave: "oink-festa-pascoa-2027", titulo: "Feliz Páscoa" });
    expect(avisoDoDia(dia(2027, 3, 29, 23, 59, 59))).toMatchObject({ tipo: "pascoa" });
    expect(avisoDoDia(dia(2027, 3, 30, 0, 0, 0))).toBe(null);
  });
  it("uma vez por aparelho por ano", () => {
    const m = memoria();
    const a = avisoPendente(dia(2027, 2, 7), m);
    expect(a).toMatchObject({ tipo: "carnaval" });
    marcarAvisoVisto(a, m);
    expect(avisoPendente(dia(2027, 2, 8), m)).toBe(null);
    expect(avisoPendente(dia(2028, 2, 27), m)).toMatchObject({ chave: "oink-festa-carnaval-2028" });
    expect(avisoPendente(dia(2027, 3, 28), m)).toMatchObject({ tipo: "pascoa" });
  });
  it("o aviso de Páscoa mostra o porquinho de orelhas de coelho, sem arte de fora", async () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const raiz = createRoot(el);
    await act(async () => raiz.render(React.createElement(AvisoFesta, { aviso: avisoDoDia(dia(2027, 3, 28)), onFechar() {} })));
    // a arte da época é baixada sob demanda (Epoca.jsx, useArte)
    await vi.waitFor(() => expect(el.textContent).toContain("Feliz Páscoa"));
    expect(el.querySelector('img[src*="chapeu-pascoa"]')).toBeTruthy();
    expect(el.querySelector('img[src*="corpo-pascoa"]')).toBeTruthy();
    act(() => raiz.unmount());
    el.remove();
  });
});
