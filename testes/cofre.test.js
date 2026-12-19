// @vitest-environment jsdom
// A fila do cofre (src/pessoal/nuvem.js): cada registro fica guardado no aparelho
// até o cofre (app_historico) aceitar. Nada pode se perder no caminho.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { criarNuvemFalsa } from "./ajuda/nuvemFalsa.js";

vi.mock("../src/supa.js", () => ({
  supabase: { from: (t) => globalThis.__nuvemFalsa.supabase.from(t) },
}));

let nuvem, cofre;
const A = "linha-a";
const B = "linha-b";
const naFilaDoAparelho = (chave) => JSON.parse(localStorage.getItem(`fc-hist-fila:${chave}`) || "[]");
const resumos = (lista) => lista.map((e) => e.resumo);
const respirar = async (n = 20) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };

beforeEach(async () => {
  localStorage.clear();
  nuvem = criarNuvemFalsa();
  globalThis.__nuvemFalsa = nuvem;
  vi.resetModules(); // cada teste começa com a fila na memória zerada
  cofre = await import("../src/pessoal/nuvem.js");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("fila do cofre", () => {
  it("caminho feliz: vai pro cofre e sai da fila, sem o número interno da fila", async () => {
    cofre.registrar(A, { acao: "lançou", resumo: "Mercado" });
    await respirar();
    expect(resumos(nuvem.historico)).toEqual(["Mercado"]);
    expect(nuvem.historico[0]._fila).toBeUndefined();
    expect(cofre.filaToda(A)).toEqual([]);
  });

  it("duas linhas ao mesmo tempo: uma presa não segura a outra", async () => {
    nuvem.quandoCofre((itens) => (itens[0].chave === A ? "pendura" : "ok"));
    cofre.registrar(A, { acao: "x", resumo: "da A" });
    cofre.registrar(B, { acao: "x", resumo: "da B" });
    await respirar();
    expect(resumos(nuvem.historico)).toEqual(["da B"]);
    expect(resumos(cofre.filaToda(A))).toEqual(["da A"]); // a da A continua guardada
    expect(resumos(naFilaDoAparelho(A))).toEqual(["da A"]);
  });

  it("erro no envio (recusa ou sem rede): tudo fica na fila, na ordem; depois vai tudo", async () => {
    nuvem.quandoCofre(() => "falha");
    cofre.registrar(A, { acao: "x", resumo: "1" });
    await respirar();
    nuvem.quandoCofre(() => "sem-rede");
    cofre.registrar(A, { acao: "x", resumo: "2" });
    cofre.registrar(A, { acao: "x", resumo: "3" });
    await respirar();
    expect(nuvem.historico).toHaveLength(0);
    expect(resumos(naFilaDoAparelho(A))).toEqual(["1", "2", "3"]);
    nuvem.quandoCofre(() => "ok");
    await cofre.enviarFila(A);
    expect(resumos(nuvem.historico)).toEqual(["1", "2", "3"]);
    expect(cofre.filaToda(A)).toEqual([]);
  });

  it("manda em remessas de 20, na ordem", async () => {
    nuvem.quandoCofre(() => "falha");
    for (let i = 1; i <= 45; i++) cofre.registrar(A, { acao: "x", resumo: String(i) });
    await respirar();
    nuvem.envios.length = 0;
    nuvem.quandoCofre(() => "ok");
    await cofre.enviarFila(A);
    expect(nuvem.envios.map((e) => e.itens.length)).toEqual([20, 20, 5]);
    expect(resumos(nuvem.historico)).toEqual(Array.from({ length: 45 }, (_, i) => String(i + 1)));
  });

  it("só sai da fila o que foi enviado: o que entrou durante o envio fica e vai depois", async () => {
    let terminar;
    nuvem.quandoCofre(() => new Promise((r) => { terminar = r; }));
    cofre.registrar(A, { acao: "x", resumo: "1" });
    await respirar();
    nuvem.quandoCofre(() => "ok");
    cofre.registrar(A, { acao: "x", resumo: "2" }); // entra enquanto o 1 está a caminho
    expect(resumos(naFilaDoAparelho(A))).toEqual(["1", "2"]);
    terminar("ok");
    await respirar();
    expect(resumos(nuvem.historico)).toEqual(["1", "2"]);
    expect(cofre.filaToda(A)).toEqual([]);
  });

  it("outra janela mexeu na fila durante o envio: tira só os enviados, não pela posição", async () => {
    let terminar;
    nuvem.quandoCofre(() => new Promise((r) => { terminar = r; }));
    cofre.registrar(A, { acao: "x", resumo: "1" });
    await respirar();
    // outra janela do app pôs um registro NA FRENTE da fila
    localStorage.setItem(`fc-hist-fila:${A}`, JSON.stringify([{ chave: A, quando: "2026-01-01T00:00:00.000Z", acao: "x", resumo: "da outra janela" }, ...naFilaDoAparelho(A)]));
    nuvem.quandoCofre(() => "falha");
    terminar("ok");
    await respirar();
    expect(resumos(nuvem.historico)).toEqual(["1"]);
    expect(resumos(naFilaDoAparelho(A))).toEqual(["da outra janela"]);
  });

  it("registros iguais no mesmo milissegundo, separados entre duas remessas: nenhum some", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-18T12:00:00.000Z") });
    nuvem.quandoCofre(() => "falha");
    for (let i = 0; i < 21; i++) cofre.registrar(A, { acao: "x", resumo: "igual" });
    await respirar();
    let vez = 0;
    nuvem.quandoCofre(() => (vez++ === 0 ? "ok" : "falha")); // 1ª remessa vai, a 2ª falha
    await cofre.enviarFila(A);
    expect(nuvem.historico).toHaveLength(20);
    expect(cofre.filaToda(A)).toHaveLength(1); // o 21º continua esperando
  });

  it("aparelho sem espaço: o registro espera na memória e vai pro cofre depois", async () => {
    nuvem.quandoCofre(() => "falha");
    cofre.registrar(A, { acao: "x", resumo: "guardado" });
    await respirar();
    const cheio = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("cheio", "QuotaExceededError");
    });
    cofre.registrar(A, { acao: "x", resumo: "só na memória" });
    await respirar();
    expect(resumos(cofre.filaToda(A))).toEqual(["guardado", "só na memória"]);
    expect(resumos(naFilaDoAparelho(A))).toEqual(["guardado"]);
    // o cofre volta e o aparelho continua cheio: vai tudo, na ordem, e nada é mandado duas vezes
    nuvem.quandoCofre(() => "ok");
    await cofre.enviarFila(A);
    expect(resumos(nuvem.historico)).toEqual(["guardado", "só na memória"]);
    expect(cofre.filaToda(A)).toEqual([]);
    expect(nuvem.envios.filter((e) => e.modo === "ok")).toHaveLength(1);
    cheio.mockRestore();
  });

  it("aparelho sem espaço e cofre fora do ar: o que está na memória entra no histórico como 'ainda no aparelho'", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("cheio", "QuotaExceededError"); });
    nuvem.quandoCofre(() => "falha");
    cofre.registrar(A, { acao: "x", resumo: "na memória" });
    await respirar();
    expect(resumos(cofre.filaToda(A))).toEqual(["na memória"]);
  });

  // Etapa 5 (2026-12-19): antes, se o cofre recusasse UM registro (erro 4xx), a remessa inteira
  // falhava toda vez e a fila daquela linha ficava presa pra sempre, crescendo no aparelho.
  describe("registro recusado pelo cofre", () => {
    const ruimRecusa = (itens) => (itens.some((e) => e.resumo === "ruim") ? "recusa" : "ok");
    async function filaCom(resumosNaOrdem) {
      nuvem.quandoCofre(() => "falha");
      for (const r of resumosNaOrdem) cofre.registrar(A, { acao: "x", resumo: r });
      await respirar();
      nuvem.envios.length = 0;
    }

    it("não prende a fila: os outros vão pro cofre e ele continua guardado no aparelho", async () => {
      await filaCom(["1", "ruim", "3"]);
      nuvem.quandoCofre(ruimRecusa);
      await cofre.enviarFila(A);
      expect(resumos(nuvem.historico)).toEqual(["1", "3"]);
      expect(resumos(naFilaDoAparelho(A))).toEqual(["ruim"]);
      // e aparece no histórico como "ainda no aparelho"
      const h = await cofre.lerHistorico(A);
      expect(h.itens.filter((e) => e.pendente).map((e) => e.resumo)).toEqual(["ruim"]);
    });

    it("é tentado de novo depois: se o cofre passar a aceitar, sai da fila", async () => {
      await filaCom(["1", "ruim"]);
      nuvem.quandoCofre(ruimRecusa);
      await cofre.enviarFila(A);
      nuvem.quandoCofre(() => "ok");
      cofre.registrar(A, { acao: "x", resumo: "4" });
      await respirar();
      expect(resumos(nuvem.historico)).toEqual(["1", "ruim", "4"]);
      expect(cofre.filaToda(A)).toEqual([]);
    });

    it("cofre recusa tudo (ex.: sem permissão): nada sai da fila, na ordem, e para logo", async () => {
      await filaCom(["1", "2", "3"]);
      nuvem.quandoCofre(() => "recusa");
      await cofre.enviarFila(A);
      expect(nuvem.historico).toHaveLength(0);
      expect(resumos(naFilaDoAparelho(A))).toEqual(["1", "2", "3"]);
      expect(nuvem.envios).toHaveLength(4); // a remessa + um por um, uma vez só
    });

    it("rede cai no meio do um por um: o que foi sai, o resto espera, nada some", async () => {
      await filaCom(["1", "ruim", "3", "4"]);
      nuvem.quandoCofre((itens) => {
        if (itens.length > 1) return "recusa";
        if (itens[0].resumo === "ruim") return "recusa";
        if (itens[0].resumo === "3") return "sem-rede";
        return "ok";
      });
      await cofre.enviarFila(A);
      expect(resumos(nuvem.historico)).toEqual(["1"]);
      expect(resumos(naFilaDoAparelho(A))).toEqual(["ruim", "3", "4"]);
      nuvem.quandoCofre(ruimRecusa);
      await cofre.enviarFila(A);
      expect(resumos(nuvem.historico)).toEqual(["1", "3", "4"]);
      expect(resumos(naFilaDoAparelho(A))).toEqual(["ruim"]);
    });

    it("cofre fora do ar (5xx) ou sem rede: não tenta um por um, só espera", async () => {
      await filaCom(["1", "2"]);
      nuvem.quandoCofre(() => "falha");
      await cofre.enviarFila(A);
      nuvem.quandoCofre(() => "sem-rede");
      await cofre.enviarFila(A);
      expect(nuvem.envios).toHaveLength(2);
      expect(resumos(naFilaDoAparelho(A))).toEqual(["1", "2"]);
    });
  });
});
