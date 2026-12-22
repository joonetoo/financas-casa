// "Meu Faturamento Mensal" vem do TakeOne (src/pessoal/takeone.js). Nomes e números inventados.
import { describe, it, expect } from "vitest";
import { atualizar, leituraValida, comoMexida, trocarLancs, juntarAutomatica, sinais, textoAviso, CONTA } from "../src/pessoal/takeone.js";
import { cent } from "../src/pessoal/logica.js";

const M = "2026-12";
const dia = (iso, h = 12) => new Date(`${iso}T${String(h).padStart(2, "0")}:00:00`);
const NOMES = { aurora: ["Aurora", 8], bosque: ["Bosque", 5], cais: ["Cais", 10] };
const ag = (id, valor, fechado = false, mais = {}) => ({ id, nome: NOMES[id][0], dia: NOMES[id][1], valor, fechado, ...mais });
const leitura = (agora, ags, mes = M) => ({ v: 1, lidoEm: agora.toISOString(), meses: { [mes]: ags } });
const serie = { id: "s1", tipo: "fixo", dia: 10 };
const conta = (valor, data = "2027-01-10", mais = {}) => ({ id: `c-${data}`, tipo: "receita", desc: CONTA, valor, data, catId: "sal", pago: false, obs: "", serie, ...mais });
const outras = [
  { id: "luz", tipo: "despesa", desc: "Luz", valor: 100, data: "2027-01-10", catId: "casa", pago: false, obs: "" },
  { id: "ext", tipo: "receita", desc: "Ajuda da casa", valor: 900, data: "2027-01-05", catId: "outras", pago: false, obs: "" },
];
const docCom = (valor, mais) => ({ v: 1, categorias: [], lancamentos: [conta(5000, "2026-12-10"), conta(valor, "2027-01-10", mais), conta(6000, "2027-02-10"), ...outras] });

// aplica e já confere o que vale SEMPRE: repetir não muda mais nada, e o resto das contas fica igualzinho
function passo(doc, l, agora) {
  const r = atualizar(doc, l, agora);
  const novo = r ? r.doc : doc;
  expect(atualizar(novo, l, agora)).toBe(null);
  const ligadas = new Set([doc, novo].flatMap((d) => d.lancamentos.filter((x) => x.tk).map((x) => x.id)).concat("c-2027-01-10"));
  const alheias = (d) => d.lancamentos.filter((x) => !ligadas.has(x.id));
  expect(alheias(novo)).toEqual(alheias(doc));
  expect(new Set(novo.lancamentos.map((x) => x.id)).size).toBe(novo.lancamentos.length);
  return { doc: novo, eventos: r?.eventos || [], mudou: !!r };
}
const aConta = (d) => d.lancamentos.find((x) => x.id === "c-2027-01-10");
const sep = (d, id) => d.lancamentos.find((x) => x.tk?.ag === id);
const doTakeOne = (d) => d.lancamentos.filter((x) => x.tk?.mes === M).reduce((t, x) => t + cent(x.valor), 0) / 100;
const mexer = (d, id, mudanca) => ({ ...d, lancamentos: d.lancamentos.map((x) => (x.id === id ? { ...x, ...mudanca } : x)) });
const tirar = (d, id) => ({ ...d, lancamentos: d.lancamentos.filter((x) => x.id !== id) });
const rodar = (d, quando, ags) => { const t = dia(quando); return passo(d, leitura(t, ags), t); };

// números ao acaso, sempre os mesmos para a mesma semente (mulberry32: não repete no tamanho destes sorteios)
const sorteador = (semente) => (n) => {
  semente = (semente + 0x6d2b79f5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) % n;
};

describe("valor da conta aberta", () => {
  it("antes do dia 20, total menor ou igual ao mínimo: não mexe no valor nem registra", () => {
    for (const v of [100, 5999.99, 6000]) {
      const r = rodar(docCom(6000), "2026-12-15", [ag("aurora", v)]);
      expect(aConta(r.doc).valor).toBe(6000);
      expect(r.eventos).toEqual([]);
    }
  });
  it("passou do mínimo: recebe o total, com antes e depois no registro; caiu: desce junto, até o mínimo", () => {
    let r = rodar(docCom(6000), "2026-12-15", [ag("aurora", 4000), ag("bosque", 2001)]);
    expect(aConta(r.doc).valor).toBe(6001);
    expect(r.eventos).toHaveLength(1);
    expect(r.eventos[0].antes[0].valor).toBe(6000);
    expect(r.eventos[0].depois[0].valor).toBe(6001);
    r = rodar(r.doc, "2026-12-16", [ag("aurora", 6400)]);
    expect(aConta(r.doc).valor).toBe(6400);
    r = rodar(r.doc, "2026-12-16", [ag("aurora", 6100)]);
    expect(aConta(r.doc).valor).toBe(6100);
    r = rodar(r.doc, "2026-12-16", [ag("aurora", 5000)]);
    expect(aConta(r.doc).valor).toBe(6000);
  });
  it("dia 19 segura no mínimo; dia 20 recebe o total, para menos também, e diz quanto falta", () => {
    let r = rodar(docCom(6000), "2026-12-19", [ag("aurora", 5000)]);
    expect(aConta(r.doc).valor).toBe(6000);
    expect(sinais(r.doc, leitura(dia("2026-12-19"), [ag("aurora", 5000)]), dia("2026-12-19")).get("c-2027-01-10")).toEqual({ veio: false });
    r = rodar(r.doc, "2026-12-20", [ag("aurora", 5000)]);
    expect(aConta(r.doc).valor).toBe(5000);
    expect(sinais(r.doc, leitura(dia("2026-12-20"), [ag("aurora", 5000)]), dia("2026-12-20")).get("c-2027-01-10")).toEqual({ veio: true, falta: 1000, meta: 6000 });
  });
  it("mexida antes do dia 20 vira o mínimo novo; no dia 20 volta a seguir o total", () => {
    let r = rodar(docCom(6000), "2026-12-10", [ag("aurora", 6500)]);
    r = rodar(mexer(r.doc, "c-2027-01-10", { valor: 7000 }), "2026-12-11", [ag("aurora", 6500)]);
    expect(aConta(r.doc).valor).toBe(7000);
    r = rodar(r.doc, "2026-12-12", [ag("aurora", 7100)]);
    expect(aConta(r.doc).valor).toBe(7100);
    r = rodar(r.doc, "2026-12-13", [ag("aurora", 6900)]);
    expect(aConta(r.doc).valor).toBe(7000);
    r = rodar(r.doc, "2026-12-20", [ag("aurora", 6900)]);
    expect(aConta(r.doc).valor).toBe(6900);
  });
  it("mexida depois do dia 20: não baixa mais daquele número, só sobe", () => {
    let r = rodar(docCom(6000), "2026-12-21", [ag("aurora", 5000)]);
    r = rodar(mexer(r.doc, "c-2027-01-10", { valor: 5500 }), "2026-12-22", [ag("aurora", 5000)]);
    expect(aConta(r.doc).valor).toBe(5500);
    r = rodar(r.doc, "2027-01-03", [ag("aurora", 5200)]);
    expect(aConta(r.doc).valor).toBe(5500);
    r = rodar(r.doc, "2027-01-04", [ag("aurora", 5600)]);
    expect(aConta(r.doc).valor).toBe(5600);
  });
  it("mexida para MENOS do que o total fica, até entrar vídeo novo", () => {
    let r = rodar(docCom(6000), "2026-12-22", [ag("aurora", 7000)]);
    r = rodar(mexer(r.doc, "c-2027-01-10", { valor: 6800 }), "2026-12-22", [ag("aurora", 7000)]);
    expect(aConta(r.doc).valor).toBe(6800);
    r = rodar(r.doc, "2026-12-23", [ag("aurora", 7000)]);
    expect(aConta(r.doc).valor).toBe(6800);
    r = rodar(r.doc, "2026-12-23", [ag("aurora", 7070)]);
    expect(aConta(r.doc).valor).toBe(7070);
  });
  it("mudou só a data dentro ou fora do mês: continua sendo a mesma conta", () => {
    let r = rodar(docCom(6000), "2026-12-22", [ag("aurora", 6500)]);
    r = rodar(mexer(r.doc, "c-2027-01-10", { data: "2027-02-02" }), "2026-12-23", [ag("aurora", 6600)]);
    expect(aConta(r.doc).valor).toBe(6600);
    expect(r.doc.lancamentos.find((x) => x.id === "c-2027-02-10").valor).toBe(6000);
  });
  it("virada de mês e de ano: segue atualizando dezembro em janeiro; janeiro cai em 10/02", () => {
    let r = rodar(docCom(6000), "2026-12-30", [ag("aurora", 6500)]);
    const t = dia("2027-01-04");
    r = passo(r.doc, { v: 1, lidoEm: t.toISOString(), meses: { "2026-12": [ag("aurora", 6700)], "2027-01": [ag("aurora", 300)] } }, t);
    expect(aConta(r.doc).valor).toBe(6700);
    expect(r.doc.lancamentos.find((x) => x.id === "c-2027-02-10").valor).toBe(6000);
    const t2 = dia("2027-01-20");
    r = passo({ ...r.doc }, { v: 1, lidoEm: t2.toISOString(), meses: { "2026-12": [ag("aurora", 6700)], "2027-01": [ag("aurora", 300)] } }, t2);
    expect(r.doc.lancamentos.find((x) => x.id === "c-2027-02-10").valor).toBe(300);
  });
  it("mês que ainda não começou e mês de antes da estreia: não mexe, nem com período fechado", () => {
    const t = dia("2026-12-22");
    expect(atualizar(docCom(6000), leitura(t, [ag("aurora", 9000, true)], "2027-01"), t)).toBe(null);
    expect(atualizar({ ...docCom(6000) }, leitura(t, [ag("aurora", 9000, true)], "2026-11"), t)).toBe(null);
  });
});

describe("quando não mexe", () => {
  const t = dia("2026-12-22");
  const nada = (d, ags = [ag("aurora", 7000)]) => expect(atualizar(d, leitura(t, ags), t)).toBe(null);
  it("paga, renomeada, apagada, fora da soma ou repetida: não toca e nunca recria", () => {
    nada(docCom(6000, { pago: true }), [ag("aurora", 7000, true)]);
    nada(docCom(6000, { desc: "Outro nome" }), [ag("aurora", 7000, true)]);
    nada(docCom(6000, { foraSoma: true }));
    nada(tirar(docCom(6000), "c-2027-01-10"), [ag("aurora", 7000, true)]);
    const dupla = docCom(6000);
    nada({ ...dupla, lancamentos: dupla.lancamentos.concat(conta(1, "2027-01-20")) });
  });
  it("apagada ou renomeada DEPOIS de o app já ter atualizado: também para", () => {
    const r = rodar(docCom(6000), "2026-12-21", [ag("aurora", 7000)]);
    nada(tirar(r.doc, "c-2027-01-10"), [ag("aurora", 7100, true)]);
    nada(mexer(r.doc, "c-2027-01-10", { desc: "Só o Cais" }), [ag("aurora", 7100, true)]);
  });
  it("dividida à mão (outra receita na mesma categoria, ou com o nome da agência): não atualiza nem separa", () => {
    const d = docCom(6000);
    const com = (mais) => ({ ...d, lancamentos: d.lancamentos.concat({ id: "x", tipo: "receita", valor: 1000, data: "2027-01-08", pago: false, obs: "", ...mais }) });
    nada(com({ desc: "Pagamento do Zé", catId: "sal" }), [ag("aurora", 7000, true)]);
    nada(com({ desc: "aurora", catId: null }), [ag("aurora", 7000, true)]);
    expect(atualizar(com({ desc: "Venda", catId: "outras" }), leitura(t, [ag("aurora", 7000)]), t)).not.toBe(null);
  });
  it("leitura vazia, com total zero ou estragada: não mexe", () => {
    nada(docCom(6000), []);
    nada(docCom(6000), [ag("aurora", 0, true)]);
    const boa = leitura(t, [ag("aurora", 7000)]);
    for (const l of [null, undefined, {}, [], "x", { ...boa, v: 2 }, { ...boa, lidoEm: "ontem" }, { ...boa, meses: null },
      leitura(t, [{ ...ag("aurora", 7000), valor: "7000" }]), leitura(t, [{ ...ag("aurora", 7000), valor: NaN }]),
      leitura(t, [{ ...ag("aurora", 7000), valor: -1 }]), leitura(t, [ag("aurora", 1), ag("aurora", 2)])]) {
      expect(leituraValida(l)).toBe(false);
      expect(atualizar(docCom(6000), l, t)).toBe(null);
    }
  });
  it("leitura com mais de 24 h: sobe, mas não baixa, não separa e não junta de volta", () => {
    const velha = (ags) => leitura(dia("2026-12-21", 11), ags);
    expect(aConta(passo(docCom(6000), velha([ag("aurora", 5000)]), t).doc).valor).toBe(6000);
    expect(aConta(passo(docCom(6000), velha([ag("aurora", 7000)]), t).doc).valor).toBe(7000);
    const r = passo(docCom(6000), velha([ag("aurora", 5000, true), ag("cais", 2000)]), t);
    expect(sep(r.doc, "aurora")).toBeUndefined();
    expect(aConta(r.doc).valor).toBe(7000);
    const s = rodar(docCom(6000), "2026-12-22", [ag("aurora", 5000, true), ag("cais", 2000)]);
    const v = passo(s.doc, velha([ag("aurora", 5000), ag("cais", 2000)]), t);
    expect(sep(v.doc, "aurora").valor).toBe(5000);
    expect(aConta(v.doc).valor).toBe(2000);
  });
});

describe("fechou o período, separa", () => {
  const TRES = (a, b, c) => [ag("aurora", 1500, a), ag("bosque", 3100, b), ag("cais", 2700, c)];
  it("fecha uma: nasce a receita dela, a aberta baixa, a soma é a mesma, num registro só", () => {
    let r = rodar(docCom(7200), "2026-12-22", TRES());
    expect(aConta(r.doc).valor).toBe(7300);
    r = rodar(r.doc, "2026-12-22", TRES(true));
    expect(sep(r.doc, "aurora")).toEqual({ id: "tk-2026-12-aurora", tipo: "receita", desc: "Aurora", valor: 1500, data: "2027-01-08",
      catId: "sal", pago: false, obs: "", tk: { mes: M, ag: "aurora", aplicado: 1500 } });
    expect(aConta(r.doc).valor).toBe(5800);
    expect(doTakeOne(r.doc)).toBe(7300);
    expect(r.eventos).toHaveLength(1);
    expect(r.eventos[0].antes.map((x) => x.valor)).toEqual([7300]);
    expect(r.eventos[0].depois.map((x) => x.valor)).toEqual([5800, 1500]);
  });
  it("estreia com a agência já fechada: separa do mesmo jeito, de uma vez", () => {
    const r = rodar(docCom(7200), "2026-12-22", TRES(true));
    expect([aConta(r.doc).valor, sep(r.doc, "aurora").valor]).toEqual([5800, 1500]);
  });
  it("fecha duas e depois todas: a conta aberta sai, o resto da série fica", () => {
    let r = rodar(docCom(7300), "2026-12-22", TRES(true, true));
    expect(aConta(r.doc).valor).toBe(2700);
    r = rodar(r.doc, "2027-01-08", TRES(true, true, true));
    expect(aConta(r.doc)).toBeUndefined();
    expect(doTakeOne(r.doc)).toBe(7300);
    expect(r.doc.lancamentos.filter((x) => x.serie).map((x) => [x.data, x.valor])).toEqual([["2026-12-10", 5000], ["2027-02-10", 6000]]);
    expect(r.eventos[0].antes.map((x) => x.id)).toEqual(["c-2027-01-10"]);
    // vídeo novo depois de tudo fechado, numa agência aberta: a conta que o app tirou volta só com isso
    const quarta = { id: "avulsos", nome: "Avulsos", dia: 10, valor: 250, fechado: false };
    r = rodar(r.doc, "2027-01-09", [...TRES(true, true, true), quarta]);
    expect(aConta(r.doc)).toMatchObject({ valor: 250, data: "2027-01-10", serie });
  });
  it("antes do dia 20 o mínimo é do mês inteiro: aberta = mínimo menos o separado; no dia 20 sai o que não existe", () => {
    let r = rodar(docCom(6000), "2026-12-10", [ag("aurora", 1500, true)]);
    expect(aConta(r.doc).valor).toBe(4500);
    r = rodar(r.doc, "2026-12-20", [ag("aurora", 1500, true)]);
    expect(aConta(r.doc)).toBeUndefined();
    expect(doTakeOne(r.doc)).toBe(1500);
  });
  it("número digitado depois do dia 20 e tudo fechado: a aberta fica com a diferença e mostra o que falta", () => {
    let r = rodar(docCom(6000), "2026-12-21", TRES());
    r = rodar(mexer(r.doc, "c-2027-01-10", { valor: 8000 }), "2026-12-21", TRES());
    r = rodar(r.doc, "2026-12-22", TRES(true, true, true));
    expect(aConta(r.doc).valor).toBe(700);
    expect(sinais(r.doc, leitura(dia("2026-12-22"), TRES(true, true, true)), dia("2026-12-22")).get("c-2027-01-10").falta).toBe(700);
  });
  it("mexida na aberta depois de separar: o mínimo do mês conta o que já saiu", () => {
    let r = rodar(docCom(6000), "2026-12-22", TRES(true));
    r = rodar(mexer(r.doc, "c-2027-01-10", { valor: 6000 }), "2026-12-22", TRES(true));
    expect(aConta(r.doc).valor).toBe(6000);
    r = rodar(r.doc, "2026-12-23", TRES(true, true));
    expect(aConta(r.doc).valor).toBe(2900);
    expect(doTakeOne(r.doc)).toBe(7500);
  });
  it("fechada antes e depois da virada do ano", () => {
    let r = rodar(docCom(6000), "2026-12-31", TRES(true));
    r = rodar(r.doc, "2027-01-04", TRES(true, true));
    expect([sep(r.doc, "bosque").data, sep(r.doc, "bosque").valor, aConta(r.doc).valor]).toEqual(["2027-01-05", 3100, 2700]);
  });
  it("mudou nome, data e categoria da separada: continua ligada e atualizando", () => {
    let r = rodar(docCom(6000), "2026-12-22", TRES(true));
    r = rodar(mexer(r.doc, "tk-2026-12-aurora", { desc: "Nota de dezembro", data: "2027-02-03", catId: "outras" }), "2026-12-23",
      [ag("aurora", 1570, true), ag("bosque", 3100), ag("cais", 2700)]);
    expect(sep(r.doc, "aurora")).toMatchObject({ valor: 1570, desc: "Nota de dezembro", data: "2027-02-03", catId: "outras" });
    expect(aConta(r.doc).valor).toBe(5800);
  });
  it("mexida, paga ou apagada: o app larga a separada e a aberta não engole o valor dela", () => {
    const base = rodar(docCom(6000), "2026-12-22", TRES(true)).doc;
    for (const d of [mexer(base, "tk-2026-12-aurora", { valor: 1400 }), mexer(base, "tk-2026-12-aurora", { pago: true }), tirar(base, "tk-2026-12-aurora")]) {
      const r = rodar(d, "2026-12-23", TRES(true));
      expect(aConta(r.doc).valor).toBe(5800);
      expect(sep(r.doc, "aurora")).toEqual(sep(d, "aurora"));
      // o que entrar depois disso naquela agência não se perde: fica na conta aberta
      const mais = rodar(r.doc, "2026-12-24", [ag("aurora", 1570, true), ag("bosque", 3100), ag("cais", 2700)]);
      expect(aConta(mais.doc).valor).toBe(5870);
      expect(sep(mais.doc, "aurora")).toEqual(sep(d, "aurora"));
    }
  });
  it("reabriu, não paga nem mexida: volta para a aberta; fechou de novo: separa outra vez", () => {
    let r = rodar(docCom(6000), "2026-12-22", TRES(true));
    r = rodar(mexer(r.doc, "tk-2026-12-aurora", { data: "2027-01-28" }), "2026-12-22", TRES());
    expect(sep(r.doc, "aurora")).toBeUndefined();
    expect(aConta(r.doc).valor).toBe(7300);
    r = rodar(r.doc, "2026-12-23", TRES(true));
    expect(sep(r.doc, "aurora")).toMatchObject({ valor: 1500, data: "2027-01-28" });
    expect(aConta(r.doc).valor).toBe(5800);
  });
  it("reabriu com a separada paga ou mexida: não toca nela e avisa", () => {
    const base = rodar(docCom(6000), "2026-12-22", TRES(true)).doc;
    for (const m of [{ pago: true }, { valor: 1400 }]) {
      const d = mexer(base, "tk-2026-12-aurora", m);
      const r = rodar(d, "2026-12-23", TRES());
      expect(sep(r.doc, "aurora")).toEqual(sep(d, "aurora"));
      expect(aConta(r.doc).valor).toBe(5800);
      expect(sinais(r.doc, leitura(dia("2026-12-23"), TRES()), dia("2026-12-23")).get("tk-2026-12-aurora").reabriu).toBe(m.pago ? "paga" : "mexida");
    }
  });
  it("todas fechadas e uma reabre: a conta que o app tirou volta, igual à de antes", () => {
    let r = rodar(docCom(7300), "2026-12-22", TRES(true, true, true));
    expect(aConta(r.doc)).toBeUndefined();
    r = rodar(r.doc, "2026-12-23", TRES(true, false, true));
    expect(aConta(r.doc)).toMatchObject({ valor: 3100, data: "2027-01-10", serie, pago: false });
    expect(doTakeOne(r.doc)).toBe(7300);
  });
  it("fechou com outro valor (desconto depois da nota): usa a soma dos vídeos e mostra o da nota", () => {
    const l = [ag("aurora", 1500, true, { nota: 1620 }), ag("cais", 2700, true, { nota: 2700 }), ag("bosque", 10)];
    const r = rodar(docCom(6000), "2026-12-22", l);
    const s = sinais(r.doc, leitura(dia("2026-12-22"), l), dia("2026-12-22"));
    expect(sep(r.doc, "aurora").valor).toBe(1500);
    expect(s.get("tk-2026-12-aurora")).toEqual({ veio: true, nota: 1620, videos: 1500 });
    expect(s.get("tk-2026-12-cais")).toEqual({ veio: true });
  });
  it("a conta aberta já paga: quem fecha depois não vira receita nova", () => {
    let r = rodar(docCom(6000), "2026-12-22", TRES());
    const pago = mexer(r.doc, "c-2027-01-10", { pago: true });
    expect(atualizar(pago, leitura(dia("2027-01-10"), TRES(true)), dia("2027-01-10"))).toBe(null);
  });
});

describe("voltar como estava é uma mexida do Joel", () => {
  const TRES = (a) => [ag("aurora", 1500, a), ag("cais", 2700)];
  // o que a tela faz: troca os "depois" pelos "antes"
  const voltar = (d, ev) => {
    const antes = comoMexida(ev.antes, ev.depois);
    const ids = new Set(ev.depois.map((x) => x.id).concat(antes.map((x) => x.id)));
    return { ...d, lancamentos: d.lancamentos.filter((x) => !ids.has(x.id)).concat(antes) };
  };
  it("voltar o valor: fica no de antes até entrar vídeo novo", () => {
    let r = rodar(docCom(4000), "2026-12-22", TRES());
    r = rodar(voltar(r.doc, r.eventos[0]), "2026-12-22", TRES());
    expect(aConta(r.doc).valor).toBe(4000);
    r = rodar(r.doc, "2026-12-23", [ag("aurora", 1600), ag("cais", 2700)]);
    expect(aConta(r.doc).valor).toBe(4300);
  });
  it("voltar a separação: a separada não nasce de novo e o dinheiro dela fica na aberta", () => {
    let r = rodar(docCom(4200), "2026-12-22", TRES());
    r = rodar(r.doc, "2026-12-22", TRES(true));
    r = rodar(voltar(r.doc, r.eventos[0]), "2026-12-22", TRES(true));
    expect(sep(r.doc, "aurora")).toBeUndefined();
    expect(aConta(r.doc).valor).toBe(4200);
  });
  it("voltar a saída da conta aberta: ela volta com o valor que tinha", () => {
    let r = rodar(docCom(1500), "2026-12-22", [ag("aurora", 1500)]);
    r = rodar(r.doc, "2026-12-22", [ag("aurora", 1500, true)]);
    expect(aConta(r.doc)).toBeUndefined();
    r = rodar(voltar(r.doc, r.eventos[0]), "2026-12-22", [ag("aurora", 1500, true)]);
    expect(aConta(r.doc).valor).toBe(1500);
    expect(r.doc.takeone[M].guardada).toBeUndefined();
    expect(sep(r.doc, "aurora")).toBeUndefined();
  });
});

describe("sorteio: fechar, reabrir e produzir em qualquer ordem", () => {
  it("sem mexida do Joel, aberta + separadas = total do mês (ou o mínimo), e dois aparelhos chegam no mesmo lugar", () => {
    const dado = sorteador(7);
    for (let vez = 0; vez < 150; vez++) {
      let d = docCom(3000 + dado(5) * 1000);
      const minimo = aConta(d).valor;
      const ags = Object.keys(NOMES).map((id) => ag(id, dado(40) * 70 + 35.5));
      for (let i = 0, n = 0; i < 14; i++) {
        n += dado(4);
        const a = ags[dado(3)];
        if (dado(2)) a.valor += (dado(5) - 1) * 35; else a.fechado = !a.fechado;
        a.valor = Math.max(35.5, a.valor);
        const t = new Date(2026, 11, 5 + n, 12);
        const l = leitura(t, ags.map((x) => ({ ...x })));
        const outro = atualizar(JSON.parse(JSON.stringify(d)), l, t);
        const r = passo(d, l, t);
        if (outro) expect(outro.doc).toEqual(r.doc);
        d = r.doc;
        const total = ags.reduce((s, x) => s + cent(x.valor), 0) / 100;
        const passou20 = t >= new Date(2026, 11, 20);
        expect(doTakeOne(d)).toBe(passou20 ? total : Math.max(minimo, total));
        for (const x of ags) expect(!!sep(d, x.id)).toBe(x.fechado);
      }
    }
  }, 30000); // o sorteio é longo: com o Mac ocupado passa dos 5 s de costume
});

describe("a faixa de aviso da linha", () => {
  const v = (n) => String(n);
  it("nada a contar: vazia", () => { expect(textoAviso({ veio: true }, v)).toBe(""); });
  it("cada aviso diz o que houve, e valor escondido fica escondido", () => {
    expect(textoAviso({ veio: true, falta: 1000, meta: 6000 }, v)).toBe("Faltam 1000 para os seus 6000.");
    expect(textoAviso({ veio: true, nota: 1620, videos: 1500 }, () => "••••")).toBe("A nota foi de •••• e os vídeos somam ••••.");
    expect(textoAviso({ veio: true, reabriu: "paga" }, v)).toMatch(/marcado como recebida/);
    expect(textoAviso({ veio: false, reabriu: "mexida" }, v)).toMatch(/mudado o valor/);
  });
  it("leitura com mais de 24 h avisa na conta aberta, com a hora; com menos, não", () => {
    const l = [ag("aurora", 6500)];
    const r = rodar(docCom(6000), "2026-12-22", l);
    const lida = leitura(new Date(2026, 11, 22, 17, 5), l);
    const em = (d) => sinais(r.doc, lida, d).get("c-2027-01-10");
    expect(em(new Date(2026, 11, 23, 16, 0)).velha).toBeUndefined();
    const d = new Date(2026, 11, 23, 18, 0);
    expect(textoAviso(em(d), v, d)).toBe("Sem notícia do TakeOne desde ontem, 17h05. O valor pode ter mudado.");
    const depois = new Date(2026, 11, 26, 9, 0);
    expect(textoAviso(em(depois), v, depois)).toMatch(/desde 22\/12, 17h05/);
  });
});

// Cenários achados pela revisão independente (22/12/2026): o mesmo dinheiro não pode ficar em dois lugares.
describe("nunca conta em dobro", () => {
  const G = (a = 1500, b = 5800, fechadoA = true) => [ag("aurora", a, fechadoA), ag("bosque", b)];
  const ID = "c-2027-01-10", SEP = "tk-2026-12-aurora";
  // o mesmo que a tela faz em Desfazer e "Voltar como estava"
  const trocar = (d, sai, volta) => ({ ...d, lancamentos: trocarLancs(d.lancamentos, sai, volta) });
  it("voltar um registro do TakeOne anterior à separação", () => {
    const a = rodar(docCom(7200), "2026-12-22", G(1500, 5800, false));
    let d = rodar(a.doc, "2026-12-22", G()).doc;
    const e = a.eventos[0];
    d = rodar(trocar(d, e.depois, comoMexida(e.antes, e.depois)), "2026-12-22", G()).doc;
    expect(doTakeOne(d)).toBe(7200); // o mês volta aos 7200 dele
    d = rodar(d, "2026-12-23", G(1500, 5870)).doc;
    expect(aConta(d).valor).toBe(5870);
    expect(doTakeOne(d)).toBe(7370);
  });
  it("voltar uma edição antiga da conta, com ou sem a ligação do TakeOne", () => {
    const ligado = rodar(docCom(7200), "2026-12-22", G(1500, 5800, false)).doc;
    for (const antiga of [aConta(ligado), aConta(docCom(7300))]) {
      let d = rodar(ligado, "2026-12-22", G()).doc;
      d = rodar(trocar(d, [aConta(d)], [antiga]), "2026-12-22", G()).doc;
      expect(aConta(d).valor).toBe(5800);
      expect(doTakeOne(d)).toBe(7300);
    }
  });
  it("apagou a conta e lançou outra com o mesmo nome, já com o que restava", () => {
    let d = tirar(rodar(docCom(7200), "2026-12-22", G()).doc, ID);
    d = rodar({ ...d, lancamentos: d.lancamentos.concat({ ...conta(5800), id: ID, serie: undefined }) }, "2026-12-22", G()).doc;
    expect(doTakeOne(d)).toBe(7300);
  });
  it("Desfazer de um Recebido depois que tudo, ou só uma parte, foi separado", () => {
    for (const [todas, sobra] of [[true, undefined], [false, 5800]]) {
      const ags = [ag("aurora", 1500, true), ag("bosque", 5800, todas)];
      let d = rodar(docCom(7200), "2026-12-22", G(1500, 5800, false)).doc;
      const paga = { ...aConta(d), pago: true }, novo = { ...paga, pago: false };
      d = rodar(mexer(d, ID, { pago: false }), "2027-01-12", ags).doc;
      d = rodar(trocar(d, [novo], [paga]), "2027-01-12", ags).doc;
      expect(aConta(d)?.valor).toBe(sobra);
      expect(doTakeOne(d)).toBe(7300);
    }
  });
  it("a conta já foi paga com a agência dentro: voltar a separada antiga não põe o valor duas vezes", () => {
    let d = rodar(docCom(1000), "2026-12-22", [ag("aurora", 1500, true)]).doc;
    const antiga = sep(d, "aurora");
    d = mexer(rodar(d, "2026-12-23", [ag("aurora", 1600)]).doc, ID, { pago: true });
    d = rodar(trocar(d, [], [antiga]), "2026-12-23", [ag("aurora", 1600)]).doc;
    expect(doTakeOne(d)).toBe(1600);
  });
  it("dois \"Voltar como estava\" seguidos: a separada que voltou sai da conta que volta paga", () => {
    const junta = G(1500, 5800, false);
    let d = rodar(docCom(7200), "2026-12-22", junta).doc;
    const paga = { ...aConta(d), pago: true };
    d = rodar(d, "2026-12-22", G()).doc;
    const r = rodar(d, "2026-12-23", junta), e = r.eventos[0]; // reabriu
    d = trocar(r.doc, e.depois, comoMexida(e.antes, e.depois));
    d = rodar(trocar(d, [aConta(d)], [paga]), "2026-12-23", junta).doc;
    expect(sep(d, "aurora").valor).toBe(1500);
    expect(doTakeOne(d)).toBe(7300);
  });
  it("a versão antiga da conta não pode voltar: fica a de agora, e o dinheiro novo não some", () => {
    const M = (a, b, c) => [ag("aurora", 1500, a), ag("bosque", 3000, b), ...(c ? [ag("cais", 2000)] : [])];
    let d = rodar(docCom(4500), "2026-12-22", M(false, false)).doc;
    const conta0 = aConta(d), luz = d.lancamentos.find((x) => x.id === "luz");
    d = rodar(d, "2026-12-23", M(true, true, true)).doc;
    expect(aConta(d).valor).toBe(2000);
    d = trocar(d, [conta0, luz], [{ ...conta0, pago: true }, { ...luz, pago: true }]);
    expect(d.lancamentos.find((x) => x.id === "luz").pago).toBe(true);
    expect([aConta(d).valor, aConta(d).pago, doTakeOne(d)]).toEqual([2000, false, 6500]);
  });
  it("voltar conta e separada juntas: a separada se confere com a conta que ficou, não com a que foi recusada", () => {
    const M = (a, b) => [ag("aurora", 1500, a), ag("bosque", 3000, b)], em = "2026-12-23";
    let d = rodar(docCom(4500), "2026-12-22", M(true, false)).doc;
    const lote = [aConta(d), sep(d, "aurora")], pagas = lote.map((x) => ({ ...x, pago: true }));
    d = rodar(d, em, M(false, true)).doc; // Aurora reabre, Bosque fecha
    d = mexer(d, ID, { pago: true });
    expect(doTakeOne(d)).toBe(4500);
    d = rodar(trocar(d, lote, pagas), em, M(false, true)).doc;
    expect(doTakeOne(d)).toBe(4500);
  });
  it("conta paga e separada legítima: apagar, desfazer, marcar e desmarcar a separada não some com ela", () => {
    const base = mexer(rodar(docCom(7200), "2026-12-22", G()).doc, ID, { pago: true });
    const s = sep(base, "aurora"), p = { ...s, pago: true };
    expect(doTakeOne(trocar(tirar(base, SEP), [], [s]))).toBe(7300);
    expect(doTakeOne(trocar(mexer(base, SEP, { pago: true }), [p], [s]))).toBe(7300);
    // conta relançada à mão, ainda sem a ligação
    const mao = mexer(base, ID, { tk: undefined });
    expect(sep(trocar(tirar(mao, SEP), [], [s]), "aurora").valor).toBe(1500);
    expect(sep(trocar(mexer(mao, SEP, { pago: true }), [p], [s]), "aurora").valor).toBe(1500);
  });
  it("separada aumentada à mão e o TakeOne alcança", () => {
    let d = rodar(docCom(7200), "2026-12-22", G()).doc;
    d = rodar(mexer(d, SEP, { valor: 1600 }), "2026-12-22", G()).doc;
    d = rodar(d, "2026-12-23", G(1600)).doc;
    expect(sep(d, "aurora").valor).toBe(1600);
    expect(doTakeOne(d)).toBe(7400);
  });
  it("separada paga, a agência cai e o Joel digita na aberta: o número dele fica", () => {
    let d = mexer(rodar(docCom(7200), "2026-12-22", G()).doc, SEP, { pago: true });
    d = rodar(d, "2026-12-23", G(1400)).doc;
    d = rodar(mexer(d, ID, { valor: 6000 }), "2026-12-23", G(1400)).doc;
    expect(aConta(d).valor).toBe(6000);
  });
  it("agência separada que ficou sem vídeo no mês: a separada sai, a não ser que já esteja paga", () => {
    const base = rodar(docCom(7200), "2026-12-22", G()).doc;
    for (const l of [[ag("bosque", 5800)], G(0), G(0, 5800, false)]) {
      const r = rodar(base, "2026-12-23", l);
      expect(sep(r.doc, "aurora")).toBeUndefined();
      expect(doTakeOne(r.doc)).toBe(5800);
      const paga = rodar(mexer(base, SEP, { pago: true }), "2026-12-23", l);
      expect(sep(paga.doc, "aurora").valor).toBe(1500);
    }
    expect(sep(rodar(base, "2026-12-23", G(0, 0)).doc, "aurora").valor).toBe(1500); // tudo zerado: na dúvida, não mexe
  });
});

describe("aparelhos em desacordo", () => {
  const nova = [ag("aurora", 1500, true), ag("bosque", 5800)];
  it("leitura mais velha que a já aplicada não desfaz nada", () => {
    const d = rodar(docCom(7200), "2026-12-22", nova).doc;
    const velha = leitura(dia("2026-12-22", 10), [ag("aurora", 1500), ag("bosque", 9000)]);
    expect(atualizar(d, velha, dia("2026-12-22"))).toBe(null);
  });
  it("tudo separado e o Mac parado há mais de um dia: a conta que saiu não volta", () => {
    const d = rodar(docCom(4000), "2026-12-05", [ag("aurora", 4025, true)]).doc;
    expect(aConta(d)).toBeUndefined();
    expect(atualizar(d, leitura(dia("2026-12-05"), [ag("aurora", 3995, true)]), dia("2026-12-07"))).toBe(null);
  });
  it("um no dia 19 e outro no dia 20: quem já desceu não volta", () => {
    let d = docCom(6000), n = 0;
    const l = leitura(dia("2026-12-19"), [ag("aurora", 5000)]);
    for (let i = 0; i < 10; i++) {
      const r = atualizar(d, l, dia(i % 2 ? "2026-12-19" : "2026-12-20", i % 2 ? 23 : 0));
      if (r) { n++; d = r.doc; }
    }
    expect(n).toBe(1);
    expect(aConta(d).valor).toBe(5000);
  });
  it("editou aqui e o outro aplicou o TakeOne: ficam as duas mudanças", () => {
    const base = docCom(7200), nuvem = rodar(base, "2026-12-22", nova).doc;
    // a primeira ligação mexe na conta, que ainda não tinha a marca: ela ganha a marca na nuvem
    const junto = juntarAutomatica(base, mexer(base, "luz", { pago: true }), nuvem);
    expect(junto.lancamentos.find((x) => x.id === "luz").pago).toBe(true);
    expect(tirar(junto, "luz")).toEqual({ ...tirar(nuvem, "luz"), lancamentos: expect.arrayContaining(tirar(nuvem, "luz").lancamentos) });
    // `undefined` na memória não existe na nuvem: não conta como mudança
    expect(juntarAutomatica(mexer(base, "ext", { foraSoma: undefined }), mexer(mexer(base, "ext", { foraSoma: undefined }), "luz", { pago: true }), nuvem)).toBeTruthy();
    // o outro mexeu à mão em coisa que não é do TakeOne: conflito
    expect(juntarAutomatica(base, mexer(base, "luz", { pago: true }), mexer(nuvem, "ext", { valor: 1 }))).toBe(null);
  });
  it("mexeu aqui em qualquer coisa do TakeOne: é conflito, nunca mistura as duas versões", () => {
    const aberta = [ag("aurora", 1500), ag("bosque", 5800)], S = "tk-2026-12-aurora", C = "c-2027-01-10";
    const junta = rodar(docCom(7200), "2026-12-22", aberta).doc, separada = rodar(docCom(7200), "2026-12-22", nova).doc;
    for (const [base, l] of [[docCom(7200), nova], [junta, nova], [separada, aberta]]) {
      const nuvem = rodar(base, "2026-12-22", l).doc;
      const mexidas = [{ valor: 8000 }, { pago: true }, { obs: "oi" }, { data: "2027-01-12" }, { catId: "x" }, { desc: "Outro nome" }, { foraSoma: true }];
      for (const id of [C, S].filter((i) => base.lancamentos.some((x) => x.id === i))) {
        for (const m of mexidas) expect(juntarAutomatica(base, mexer(base, id, m), nuvem), JSON.stringify([id, m])).toBe(null);
        expect(juntarAutomatica(base, tirar(base, id), nuvem)).toBe(null);
      }
      expect(juntarAutomatica(base, mexer(base, "luz", { valor: 1 }), nuvem)).toBeTruthy();
    }
  });
});

describe("receita solta e conta já recebida", () => {
  const solta = { id: "free", tipo: "receita", desc: "Trabalho solto", valor: 300, data: "2027-01-20", catId: "sal", pago: false, obs: "" };
  const com = (d, x) => ({ ...d, lancamentos: d.lancamentos.concat(x) });
  it("depois que o app separou, outra receita na categoria não para nada", () => {
    let d = rodar(docCom(7200), "2026-12-22", [ag("aurora", 1500, true), ag("bosque", 5800)]).doc;
    d = passo(com(d, solta), leitura(dia("2026-12-23"), [ag("aurora", 1500, true), ag("bosque", 6500)]), dia("2026-12-23")).doc;
    expect(aConta(d).valor).toBe(6500);
  });
  it("se ela divide o mês, o app para e avisa", () => {
    const d = com(rodar(docCom(7200), "2026-12-22", [ag("aurora", 7300)]).doc, solta);
    const l = leitura(dia("2026-12-23"), [ag("aurora", 7400)]);
    expect(atualizar(d, l, dia("2026-12-23"))).toBe(null);
    expect(sinais(d, l, dia("2026-12-23")).get("c-2027-01-10")).toEqual({ veio: false, parada: true });
    expect(textoAviso({ parada: true }, String)).toMatch(/parei de atualizar/);
  });
  it("reabriu com a conta do mês já recebida: a separada fica e avisa", () => {
    const d = mexer(rodar(docCom(7200), "2026-12-22", [ag("aurora", 1500, true), ag("bosque", 5800)]).doc, "c-2027-01-10", { pago: true });
    const l = leitura(dia("2027-01-10"), [ag("aurora", 1500), ag("bosque", 5800)]);
    expect(atualizar(d, l, dia("2027-01-10"))).toBe(null);
    expect(sinais(d, l, dia("2027-01-10")).get("tk-2026-12-aurora").reabriu).toBe("conta");
  });
});

describe("sorteio: milhares de sequências ao acaso", () => {
  it("nunca some nem sobra dinheiro, a mexida dele vence e paga não muda", () => {
    const R = sorteador(2026);
    const ID = "c-2027-01-10";
    for (let v = 0; v < 1500; v++) {
      let d = docCom(3000 + R(5) * 1000), d0 = 5, apagou = false;
      const ags = ["aurora", "bosque", "cais"].map((i) => ag(i, R(40) * 70 + 35));
      const passos = [];
      for (let i = 0; i < 16; i++) {
        const op = R(13), c = aConta(d), seps = d.lancamentos.filter((x) => x.tk?.ag), sp = seps[R(seps.length || 1)];
        let digitou = null;
        if (op < 4) { const a = ags[R(3)]; a.valor = Math.max(35, a.valor + (R(5) - 1) * 35); }
        else if (op < 7) { const a = ags[R(3)]; a.fechado = !a.fechado; }
        else if (op === 7 && c && !c.pago && c.tk) { const n = c.valor + (R(9) - 4) * 50; if (n > 0 && n !== c.valor) { d = mexer(d, ID, { valor: n }); digitou = [ID, n]; } }
        else if (op === 8 && sp && !sp.pago) { const n = sp.valor + (R(5) - 2) * 20; if (n > 0 && n !== sp.valor && n !== sp.tk.aplicado) { d = mexer(d, sp.id, { valor: n }); digitou = [sp.id, n]; } }
        else if (op === 9 && sp) d = mexer(d, sp.id, { pago: !sp.pago });
        else if (op === 10 && c && R(3) === 0) d = mexer(d, ID, { pago: !c.pago });
        else if (op === 11 && sp && R(4) === 0) { d = tirar(d, sp.id); apagou = true; }
        else d0 += R(4);
        const agora = new Date(2026, 11, d0, 12, i), antes = d;
        passos.push([op, d0, digitou, ags.map((a) => [a.valor, a.fechado])]);
        const r = passo(d, leitura(agora, ags.map((a) => ({ ...a }))), agora);
        d = r.doc;
        const onde = JSON.stringify(passos);
        for (const x of antes.lancamentos) if (x.pago) expect(d.lancamentos.find((y) => y.id === x.id), onde).toEqual(x);
        const nc = aConta(d);
        // a conta só fica fora da regra quando saiu com a agência que ele mexeu na mesma hora em que outra fechou
        if (digitou && !r.eventos.length) expect(d.lancamentos.find((x) => x.id === digitou[0]).valor, onde).toBe(digitou[1]);
        if (nc && !nc.pago && !apagou && d0 >= 20 && !nc.tk?.travado && nc.tk?.visto === undefined) {
          const total = ags.reduce((t, a) => t + cent(a.valor), 0);
          const dele = d.lancamentos.filter((x) => x.tk?.ag).reduce((t, x) => t + cent(x.valor) - Math.min(cent(x.valor), cent(ags.find((a) => a.id === x.tk.ag).valor)), 0);
          const tem = cent(doTakeOne(d));
          expect(tem, onde).toBeLessThanOrEqual(total + dele);
          expect(tem + 100 * 100, onde).toBeGreaterThanOrEqual(total); // folga: o que ele mesmo baixou numa separada
        }
      }
    }
  }, 30000);
  it("dois aparelhos: ou vira conflito, ou fica igual a ter feito uma coisa depois da outra", () => {
    const R = sorteador(77);
    let juntou = 0, conflito = 0;
    for (let v = 0; v < 3000; v++) {
      const ags = ["aurora", "bosque", "cais"].map((i) => ag(i, R(40) * 70 + 35, R(2) === 0));
      const lerDe = (t) => leitura(t, ags.map((a) => ({ ...a })));
      const t1 = new Date(2026, 11, 5 + R(20), 12), t2 = new Date(+t1 + (1 + R(3)) * 3600e3);
      let base = docCom(3000 + R(5) * 1000);
      if (R(4)) base = passo(base, lerDe(t1), t1).doc; // às vezes a conta ainda não tem a ligação
      for (let k = 0; k <= R(3); k++) { const a = ags[R(3)]; if (R(2)) a.fechado = !a.fechado; else a.valor += 35; }
      const l2 = lerDe(t2), nuvem = passo(base, l2, t2).doc; // o que o outro aparelho gravou
      const x = base.lancamentos[R(base.lancamentos.length)], op = R(5);
      const faz = (d) => op === 0 ? tirar(d, x.id) : op === 1 ? { ...d, lancamentos: d.lancamentos.concat({ ...x, id: "novo", tk: undefined, tipo: "despesa" }) }
        : mexer(d, x.id, op === 2 ? { pago: !x.pago } : op === 3 ? { obs: "oi" } : { valor: x.valor + 10 });
      const junto = juntarAutomatica(base, faz(base), nuvem);
      if (!junto) { conflito++; continue; }
      juntou++;
      const ordem = (d) => ({ ...d, lancamentos: [...d.lancamentos].sort((p, q) => (p.id < q.id ? -1 : 1)) });
      expect(ordem(junto), JSON.stringify([v, op, x.id])).toEqual(ordem(faz(nuvem)));
      expect(atualizar(junto, l2, t2)).toBe(null); // nada a corrigir depois
    }
    expect(juntou).toBeGreaterThan(500);
    expect(conflito).toBeGreaterThan(300);
  }, 30000);
});
