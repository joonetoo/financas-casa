// Festas do Oink (pedido do Joel, 2026-12-14): tudo que depende da época do ano mora aqui.
// Repete sozinho todo ano, pela data e hora DO APARELHO. Não lê nem grava nada no banco:
// o "já vi" de cada aviso fica só neste aparelho (localStorage), com o ano na chave.
//
//   Aviso "Feliz Natal" ......... 25/12 a 31/12 (uma vez por aparelho por ano)
//   Aviso "Feliz <ano>" ......... 01/01 a 07/01 (uma vez por aparelho por ano; o ano é calculado)
//   Aparência de Natal .......... 01/12 a 26/12 às 23:59
//   Aparência de Ano novo ....... 27/12 a 06/01
//   Carnaval e Páscoa (proposta de dezembro, 2026-12-18) mudam de data todo ano; P = domingo de Páscoa:
//   Aparência de Carnaval ....... P−51 (sexta) a P−46 (quarta de cinzas); terça de Carnaval = P−47
//   Aviso "Bom Carnaval" ........ P−50 (sábado) a P−47 (terça)
//   Aparência de Páscoa ......... P−7 (domingo de Ramos) a P
//   Aviso "Feliz Páscoa" ........ P e a segunda seguinte (P+1)
//
// As datas fixas são [mês, dia], com o último dia valendo inteiro (até 23:59:59).

export const DATAS = {
  avisoNatal: { de: [12, 25], ate: [12, 31] },
  avisoAno: { de: [1, 1], ate: [1, 7] },
  aparenciaNatal: { de: [12, 1], ate: [12, 26] },
  aparenciaAno: { de: [12, 27], ate: [1, 6] },
};

// a data está dentro do período? (períodos que passam da virada do ano funcionam: 27/12 → 06/01)
export function dentro(data, { de, ate }) {
  const v = (data.getMonth() + 1) * 100 + data.getDate();
  const a = de[0] * 100 + de[1];
  const b = ate[0] * 100 + ate[1];
  return a <= b ? v >= a && v <= b : v >= a || v <= b;
}

// domingo de Páscoa do ano (algoritmo de Meeus/Jones/Butcher, calendário gregoriano)
export function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}

// terça-feira de Carnaval: 47 dias antes da Páscoa
export function carnaval(ano) {
  return somaDias(pascoa(ano), -47);
}

function somaDias(data, n) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate() + n);
}

// a data cai entre P+de e P+ate (dias inteiros, P = Páscoa do ano da data)?
function pertoDaPascoa(data, de, ate) {
  const p = pascoa(data.getFullYear());
  const dia = new Date(data.getFullYear(), data.getMonth(), data.getDate());
  return dia >= somaDias(p, de) && dia <= somaDias(p, ate);
}

// "hoje" do aparelho. Só na prévia (nunca no app publicado): ?data=AAAA-MM-DD finge outro dia, pra conferir as épocas.
export function hoje() {
  if (import.meta.env.DEV && typeof location !== "undefined") {
    const q = /^(\d{4})-(\d{2})-(\d{2})$/.exec(new URLSearchParams(location.search).get("data") || "");
    if (q) return new Date(+q[1], +q[2] - 1, +q[3], 12);
  }
  return new Date();
}

// "natal" | "ano" | "carnaval" | "pascoa" | null — pra aparência do app (pisca, balões, cor dos botões, roupa do porquinho)
export function aparenciaDoDia(data = hoje()) {
  if (dentro(data, DATAS.aparenciaNatal)) return "natal";
  if (dentro(data, DATAS.aparenciaAno)) return "ano";
  if (pertoDaPascoa(data, -51, -46)) return "carnaval";
  if (pertoDaPascoa(data, -7, 0)) return "pascoa";
  return null;
}

// o aviso que vale hoje (visto ou não), ou null
export function avisoDoDia(data = hoje()) {
  const ano = data.getFullYear();
  if (dentro(data, DATAS.avisoNatal)) {
    return { tipo: "natal", ano, chave: `oink-festa-natal-${ano}`, titulo: "Feliz Natal" };
  }
  if (dentro(data, DATAS.avisoAno)) {
    return { tipo: "ano", ano, chave: `oink-festa-ano-${ano}`, titulo: `Feliz ${ano}` };
  }
  if (pertoDaPascoa(data, -50, -47)) {
    return { tipo: "carnaval", ano, chave: `oink-festa-carnaval-${ano}`, titulo: "Bom Carnaval" };
  }
  if (pertoDaPascoa(data, 0, 1)) {
    return { tipo: "pascoa", ano, chave: `oink-festa-pascoa-${ano}`, titulo: "Feliz Páscoa" };
  }
  return null;
}

function armazenamentoPadrao() {
  try { return window.localStorage; } catch (e) { return null; }
}

// o aviso de hoje, se este aparelho ainda não viu; senão null
export function avisoPendente(data = hoje(), armazenamento = armazenamentoPadrao()) {
  const aviso = avisoDoDia(data);
  if (!aviso || !armazenamento) return null;
  try {
    return armazenamento.getItem(aviso.chave) ? null : aviso;
  } catch (e) {
    return null; // sem acesso ao armazenamento do aparelho: não insiste
  }
}

export function marcarAvisoVisto(aviso, armazenamento = armazenamentoPadrao()) {
  if (!aviso || !armazenamento) return;
  try { armazenamento.setItem(aviso.chave, "visto"); } catch (e) { /* só neste aparelho */ }
}
