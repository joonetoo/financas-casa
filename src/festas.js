// Festas do Oink (pedido do Joel, 2026-12-14): tudo que depende da época do ano mora aqui.
// Repete sozinho todo ano, pela data e hora DO APARELHO. Não lê nem grava nada no banco:
// o "já vi" de cada aviso fica só neste aparelho (localStorage), com o ano na chave.
//
//   Aviso "Feliz Natal" ......... 25/12 a 31/12 (uma vez por aparelho por ano)
//   Aviso "Feliz <ano>" ......... 01/01 a 07/01 (uma vez por aparelho por ano; o ano é calculado)
//   Aparência de Natal .......... 01/12 a 26/12 às 23:59   (ainda não programada: esperando o ok do quadro)
//   Aparência de Ano novo ....... 27/12 a 06/01            (idem)
//
// As datas são [mês, dia], com o último dia valendo inteiro (até 23:59:59).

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

// "natal" | "ano" | null — pra aparência do app (pisca, balões, cor dos botões), quando for programada
export function aparenciaDoDia(data = new Date()) {
  if (dentro(data, DATAS.aparenciaNatal)) return "natal";
  if (dentro(data, DATAS.aparenciaAno)) return "ano";
  return null;
}

// o aviso que vale hoje (visto ou não), ou null
export function avisoDoDia(data = new Date()) {
  const ano = data.getFullYear();
  if (dentro(data, DATAS.avisoNatal)) {
    return { tipo: "natal", ano, chave: `oink-festa-natal-${ano}`, titulo: "Feliz Natal" };
  }
  if (dentro(data, DATAS.avisoAno)) {
    return { tipo: "ano", ano, chave: `oink-festa-ano-${ano}`, titulo: `Feliz ${ano}` };
  }
  return null;
}

function armazenamentoPadrao() {
  try { return window.localStorage; } catch (e) { return null; }
}

// o aviso de hoje, se este aparelho ainda não viu; senão null
export function avisoPendente(data = new Date(), armazenamento = armazenamentoPadrao()) {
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
