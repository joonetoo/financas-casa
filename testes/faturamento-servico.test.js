// O serviço do Mac que lê o TakeOne (ferramentas/faturamento.mjs), com os dois bancos de mentira. Nomes e números inventados.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { volta, montar, mesesDaVolta, precisaGravar } from "../ferramentas/faturamento.mjs";
import { leituraValida } from "../src/pessoal/takeone.js";

const AGORA = new Date(2026, 11, 22, 17);
let pasta, cfg, banco, pedidos;
const sessao = (nome, minutos) => {
  const arq = join(pasta, `${nome}.json`);
  writeFileSync(arq, JSON.stringify({ [nome]: JSON.stringify({ access_token: "tok", refresh_token: "r", expires_at: AGORA.getTime() / 1000 + minutos * 60 }) }));
  return arq;
};
const buscar = async (url, op) => {
  const u = new URL(url), tabela = u.pathname.split("/").pop();
  pedidos.push({ de: u.host, tabela, metodo: op.method || "GET", corpo: op.body && JSON.parse(op.body) });
  if (banco.erro === tabela) return new Response("{}", { status: 500 });
  if (op.method === "POST") { const l = JSON.parse(op.body); banco.app_data = [{ data: l.data }]; return new Response(null, { status: 201 }); }
  const linhas = banco[tabela];
  return new Response(JSON.stringify(linhas), { status: 200, headers: { "content-range": `0-9/${banco.cortado === tabela ? linhas.length + 1 : linhas.length}` } });
};
const gravacoes = () => pedidos.filter((p) => p.metodo !== "GET");

beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), "fat-"));
  pedidos = [];
  banco = {
    agencias: [{ id: "a", nome: "AURORA FILMES LTDA" }, { id: "b", nome: "Bosque" }],
    lancamentos: [{ agencia_id: "a", mes: "2026-12", valor: 70.1 }, { agencia_id: "a", mes: "2026-12", valor: "70.2" }, { agencia_id: "b", mes: "2026-12", valor: 50 }],
    fechamentos: [{ agencia_id: "a", mes: "2026-12", dados: { data: "2026-12-22", valor: 150 } }, { agencia_id: "b", mes: "2026-12", dados: { aberto: true } }],
    app_data: [],
  };
  cfg = {
    linha: "financas-takeone-x", desde: "2026-12", agencias: { a: { nome: "Aurora", dia: 8 } },
    takeone: { nome: "takeone", url: "http://takeone.test", chave: "p", sessao: sessao("takeone", 50) },
    oink: { nome: "ritmo", url: "http://oink.test", chave: "p", sessao: sessao("ritmo", 50) },
  };
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

describe("uma volta do serviço", () => {
  it("soma por agência, marca o que fechou e grava só na linha própria do Oink", async () => {
    expect(await volta(cfg, { agora: AGORA, buscar })).toBe("gravei");
    expect(gravacoes()).toHaveLength(1);
    expect(gravacoes()[0]).toMatchObject({ de: "oink.test", tabela: "app_data", corpo: { id: "financas-takeone-x" } });
    const l = banco.app_data[0].data;
    expect(leituraValida(l)).toBe(true);
    expect(l.meses).toEqual({ "2026-12": [
      { id: "a", nome: "Aurora", dia: 8, valor: 140.3, fechado: true, nota: 150 },
      { id: "b", nome: "Bosque", dia: 10, valor: 50, fechado: false }] });
  });
  it("nada mudou: não grava; depois de uma hora, regrava a hora da leitura", async () => {
    await volta(cfg, { agora: AGORA, buscar });
    // o banco devolve os campos em outra ordem
    banco.app_data[0].data.meses["2026-12"] = banco.app_data[0].data.meses["2026-12"].map((a) => Object.fromEntries(Object.entries(a).reverse()));
    expect(await volta(cfg, { agora: new Date(+AGORA + 60e3), buscar })).toBe("igual");
    for (const n of ["takeone", "ritmo"]) sessao(n, 200);
    expect(await volta(cfg, { agora: new Date(+AGORA + 3600e3), buscar })).toBe("gravei");
  });
  it("leitura que falha ou vem cortada, valor estranho e login vencido: erro, sem gravar", async () => {
    for (const t of ["agencias", "lancamentos", "fechamentos"]) {
      banco.erro = t; await expect(volta(cfg, { agora: AGORA, buscar })).rejects.toThrow();
      banco.erro = null; banco.cortado = t; await expect(volta(cfg, { agora: AGORA, buscar })).rejects.toThrow("incompleta");
      banco.cortado = null;
    }
    banco.lancamentos.push({ agencia_id: "a", mes: "2026-12", valor: "abc" });
    await expect(volta(cfg, { agora: AGORA, buscar })).rejects.toThrow("valor estranho");
    banco.lancamentos.pop();
    sessao("takeone", -1);
    await expect(volta(cfg, { agora: AGORA, buscar })).rejects.toThrow("venceu");
    expect(gravacoes()).toHaveLength(0);
  });
  it("com os carimbos do lançador em dia e iguais, não pergunta nada; mudou, velho, falhou ou passou uma hora, lê", async () => {
    let g = null;
    const memoria = { ler: () => g, guardar: (o) => { g = o; } }, c = { agencias: "1", fechamentos: "1", lancamentos: "1", videos: "1" };
    const em = async (min, arquivo = min) => {
      writeFileSync(join(pasta, "carimbos.json"), JSON.stringify({ em: +AGORA + arquivo * 60e3, carimbos: c }));
      pedidos = []; const r = await volta(cfg, { agora: new Date(+AGORA + min * 60e3), buscar, memoria }); return [r, pedidos.length];
    };
    expect(await em(0)).toEqual(["gravei", 5]);
    expect(await em(1)).toEqual(["igual", 0]);
    c.videos = "2"; expect(await em(2)).toEqual(["igual", 0]);
    c.lancamentos = "2"; banco.lancamentos[2].valor = 60; expect(await em(3)).toEqual(["gravei", 5]);
    expect(banco.app_data[0].data.meses["2026-12"][1].valor).toBe(60);
    expect(await em(10, 5)).toEqual(["igual", 4]); // o lançador parou de deixar carimbo: lê como sempre
    c.fechamentos = "2"; banco.erro = "fechamentos"; await expect(em(11)).rejects.toThrow(); banco.erro = null;
    expect(await em(12)).toEqual(["igual", 4]);
    expect(await em(13)).toEqual(["igual", 0]);
    for (const n of ["takeone", "ritmo"]) sessao(n, 200);
    expect(await em(62)).toEqual(["igual", 0]);
    expect(await em(63)).toEqual(["gravei", 5]); // uma hora depois da última hora gravada
  });
  it("só lê o login: o arquivo do lançador fica como estava", async () => {
    const antes = readFileSync(cfg.takeone.sessao, "utf8");
    await volta(cfg, { agora: AGORA, buscar });
    expect(readFileSync(cfg.takeone.sessao, "utf8")).toBe(antes);
  });
});

it("meses: o atual e os dois de antes, nunca antes da estreia", () => {
  expect(mesesDaVolta(AGORA, "2026-12")).toEqual(["2026-12"]);
  expect(mesesDaVolta(new Date(2027, 1, 3), "2026-12")).toEqual(["2026-12", "2027-01", "2027-02"]);
});
it("agência fora do cadastro é erro, não some da conta", () => {
  expect(() => montar({ agencias: [], lancamentos: [{ agencia_id: "z", mes: "2026-12", valor: 1 }], fechamentos: [], meses: ["2026-12"], agora: AGORA })).toThrow();
  expect(precisaGravar(undefined, { meses: {} })).toBe(true);
});
