// "Meu Faturamento Mensal" vem do TakeOne (pedido de 2026-12-22): regras puras, sem tela e sem rede.
//
// Um serviço do Mac lê os totais do app de produção e grava numa linha SÓ DELE:
//   { v: 1, lidoEm: ISO, meses: { "AAAA-MM": [{ id, nome, dia, valor, fechado, nota? }] } }
// O que foi produzido no mês M cai na conta do mês seguinte. Aqui se decide o que muda nas contas:
//  - período aberto: a soma fica na conta; período fechado: a agência vira uma receita separada;
//  - conta aberta + separadas = total do mês (ou o mínimo do Joel, enquanto ele valer).
//
// Campos novos, todos opcionais:
//   conta.tk    = { mes, piso, aplicado, fora?: { agencia: centavos }, travado?, visto? }
//   separada.tk = { mes, ag, aplicado }
//   doc.takeone = { [mes]: { separadas: [agencia], guardada?: conta, voltou?: { agencia: separada } } }
// `piso` é o mínimo do Joel para o mês INTEIRO (em centavos); `aplicado` é o último valor que o app pôs:
// diferente do valor atual = o Joel mexeu, e a mexida dele vence.
import { cent, reais, somaYm, diasNoMes, p2, hojeISO, semAcento, fmtReais } from "./logica.js";
import { igualJson } from "../sinc.js";

export const CONTA = "Meu Faturamento Mensal";
export const MES_INICIAL = "2026-12"; // o que fechou antes da estreia não cria nada
const DIA_LIVRE = 20; // deste dia em diante a conta também desce abaixo do mínimo
const VALIDADE_MS = 24 * 3600e3;

const ehObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
const agenciaValida = (a) => ehObj(a) && typeof a.id === "string" && !!a.id && typeof a.nome === "string" && !!a.nome
  && typeof a.valor === "number" && Number.isFinite(a.valor) && a.valor >= 0 && typeof a.fechado === "boolean"
  && Number.isInteger(a.dia) && a.dia >= 1 && a.dia <= 31;

export const leituraValida = (l) => ehObj(l) && l.v === 1 && Number.isFinite(Date.parse(l.lidoEm)) && ehObj(l.meses)
  && Object.entries(l.meses).every(([m, ags]) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && Array.isArray(ags) && ags.every(agenciaValida)
    && new Set(ags.map((a) => a.id)).size === ags.length);

// leitura com menos de 24 h (relógio do aparelho atrasado: tolera 10 min)
export const leituraRecente = (l, agora = new Date()) => {
  const idade = agora - Date.parse(l.lidoEm);
  return idade < VALIDADE_MS && idade > -600e3;
};

const soma = (o) => Object.values(o || {}).reduce((t, c) => t + c, 0);
const mexida = (l) => cent(l.valor) !== cent(l.tk.aplicado);
const ehConta = (l) => l.tipo === "receita" && !l.tk?.ag && semAcento(l.desc) === semAcento(CONTA);

// A conta aberta de um mês de produção. Duas iguais, ou nenhuma: null (na dúvida, não mexe).
function acharConta(lancs, mes) {
  const ligada = lancs.filter((l) => ehConta(l) && l.tk?.mes === mes);
  const c = ligada.length ? ligada : lancs.filter((l) => ehConta(l) && !l.tk && l.data.startsWith(somaYm(mes, 1)));
  return c.length === 1 ? c[0] : null;
}

// O Joel já dividiu o mês à mão? (outra receita dele, na mesma categoria ou com o nome de uma agência)
const divididaAMao = (lancs, mes, conta, ags) => lancs.some((l) =>
  l.tipo === "receita" && !l.tk && l.id !== conta?.id && l.data.startsWith(somaYm(mes, 1)) &&
  ((!!conta?.catId && l.catId === conta.catId) || ags.some((a) => semAcento(l.desc) === semAcento(a.nome))));

function novaSeparada(a, mes, catId, antiga) {
  const [ano, m] = somaYm(mes, 1).split("-").map(Number);
  return {
    // id fixo por agência + mês: dois aparelhos criam a MESMA, nunca duas
    id: `tk-${mes}-${a.id}`, tipo: "receita", desc: a.nome, data: `${ano}-${p2(m)}-${p2(Math.min(a.dia, diasNoMes(ano, m)))}`,
    catId, pago: false, obs: "", ...antiga, valor: a.valor, tk: { mes, ag: a.id, aplicado: a.valor },
  };
}

function umMes(doc, mes, agencias, recente, hoje) {
  const ags = agencias.filter((a) => cent(a.valor) > 0);
  const total = ags.reduce((t, a) => t + cent(a.valor), 0);
  if (!total) return null;
  const lancs = doc.lancamentos;
  const memo = doc.takeone?.[mes] || {};
  const conta = acharConta(lancs, mes);
  if (divididaAMao(lancs, mes, conta || memo.guardada, ags)) return null;
  // `base`: a conta em que dá para mexer, ou a que o próprio app tirou quando tudo fechou
  const livre = conta ? !conta.pago && !conta.foraSoma : !!memo.guardada && !lancs.some((l) => l.id === memo.guardada.id);
  const base = livre ? conta || memo.guardada : null;

  const mudou = new Map(); // id → item novo (ou null = sai)
  const criadas = [];
  const feito = [];
  let separadas = memo.separadas || [];
  const voltou = { ...memo.voltou };
  const fora = { ...base?.tk?.fora };
  let foraAgora = 0; // quanto do total do mês já está fora da conta aberta

  for (const a of ags) {
    const v = cent(a.valor);
    let sep = lancs.find((l) => l.tk?.ag === a.id && l.tk.mes === mes);
    const solta = sep && !sep.pago && !mexida(sep); // o app ainda cuida dela
    if (solta && !a.fechado && base && recente) {
      mudou.set(sep.id, null);
      separadas = separadas.filter((x) => x !== a.id);
      voltou[a.id] = sep;
      delete fora[a.id];
      feito.push(`${a.nome} reabriu e voltou para ${CONTA}`);
      continue;
    }
    if (solta && a.fechado && v !== cent(sep.valor) && (v > cent(sep.valor) || recente)) {
      feito.push(`${sep.desc} de ${fmtReais(sep.valor)} para ${fmtReais(a.valor)}`);
      sep = { ...sep, valor: a.valor, tk: { ...sep.tk, aplicado: a.valor } };
      mudou.set(sep.id, sep);
    } else if (!sep && a.fechado && base && recente && !separadas.includes(a.id)) {
      sep = novaSeparada(a, mes, base.catId, voltou[a.id]);
      criadas.push(sep);
      separadas = separadas.concat(a.id);
      delete voltou[a.id];
      fora[a.id] = v;
      feito.push(`${a.nome} fechou e virou uma receita separada de ${fmtReais(a.valor)}`);
    }
    if (fora[a.id] === undefined) continue; // está na conta aberta
    // paga, mexida ou apagada: vale o que saiu da conta naquela hora (o que entrar depois fica na conta aberta)
    if (sep && !sep.pago && !mexida(sep)) fora[a.id] = cent(sep.valor);
    foraAgora += Math.min(fora[a.id], sep && !sep.pago && !mexida(sep) ? Infinity : v);
  }

  let guardada = conta ? undefined : memo.guardada;
  if (base) {
    const atual = cent(base.valor);
    let { piso = atual, travado, visto } = base.tk || {};
    const depoisDoDia = hoje >= `${mes}-${DIA_LIVRE}`;
    if (conta && base.tk && mexida(base)) {
      piso = atual + soma(base.tk.fora);
      travado = depoisDoDia || undefined;
      visto = total; // o número dele fica até o TakeOne passar do total de agora
    }
    if (visto !== undefined && total > visto) visto = undefined;
    const alvo = depoisDoDia && !travado ? total : visto !== undefined ? piso : Math.max(piso, total);
    let aberta = Math.max(0, alvo - foraAgora);
    if (aberta < atual && !recente) aberta = atual;
    const tk = { mes, piso, aplicado: reais(aberta) };
    if (travado) tk.travado = true;
    if (visto !== undefined) tk.visto = visto;
    if (Object.keys(fora).length) tk.fora = fora;
    const nova = { ...base, valor: reais(aberta), tk };
    if (!aberta && ags.every((a) => fora[a.id] !== undefined)) {
      guardada = nova;
      if (conta) { mudou.set(conta.id, null); feito.push(`${CONTA} saiu: tudo do mês já está separado`); }
    } else {
      guardada = undefined;
      if (!conta) { criadas.push(nova); feito.push(`${CONTA} voltou com ${fmtReais(nova.valor)}`); }
      else if (!igualJson(nova, conta)) {
        mudou.set(conta.id, nova);
        if (aberta !== atual) feito.push(`${CONTA} de ${fmtReais(conta.valor)} para ${fmtReais(nova.valor)}`);
      }
    }
  }

  const novoMemo = {};
  if (separadas.length) novoMemo.separadas = separadas;
  if (guardada) novoMemo.guardada = guardada;
  if (Object.keys(voltou).length) novoMemo.voltou = voltou;
  if (!mudou.size && !criadas.length && igualJson(novoMemo, memo)) return null;

  const eventos = feito.length ? [{
    acao: "lanc:takeone", resumo: `TakeOne: ${feito.join("; ")}`,
    antes: lancs.filter((l) => mudou.has(l.id)), depois: [...mudou.values()].filter(Boolean).concat(criadas),
  }] : [];
  return {
    doc: {
      ...doc,
      lancamentos: lancs.filter((l) => mudou.get(l.id) !== null).map((l) => mudou.get(l.id) || l).concat(criadas),
      takeone: { ...doc.takeone, [mes]: novoMemo },
    },
    eventos,
  };
}

// Aplica a leitura do TakeOne nas contas. null = nada a mudar. Mesma entrada, mesma saída (dois aparelhos chegam no mesmo
// lugar), e aplicar de novo não muda mais nada.
export function atualizar(doc, leitura, agora = new Date()) {
  if (!leituraValida(leitura)) return null;
  const hoje = hojeISO(agora);
  let atual = doc;
  const eventos = [];
  for (const mes of Object.keys(leitura.meses).sort()) {
    if (mes < MES_INICIAL || mes > hoje.slice(0, 7)) continue;
    const r = umMes(atual, mes, leitura.meses[mes], leituraRecente(leitura, agora), hoje);
    if (r) { atual = r.doc; eventos.push(...r.eventos); }
  }
  return atual === doc ? null : { doc: atual, eventos };
}

// "Voltar como estava" numa mudança do TakeOne é uma mexida do Joel: sem esta marca, o app refaria a mudança na hora.
export function comoMexida(antes, depois) {
  const agora = Object.fromEntries(depois.map((l) => [l.id, l]));
  return antes.map((l) => {
    const mes = l.tk?.mes || agora[l.id]?.tk?.mes;
    return mes ? { ...l, tk: { ...(l.tk || { mes, piso: cent(l.valor) }), aplicado: agora[l.id]?.valor ?? 0 } } : l;
  });
}

// O que a tela conta de cada lançamento ligado ao TakeOne (só lê): Map id → { veio, falta?, meta?, nota?, videos?, reabriu?, velha? }
//  veio = o valor é o do TakeOne; falta/meta = do dia 20 em diante, quanto falta para o mínimo do Joel;
//  nota/videos = o período fechou com outro valor; reabriu = o período reabriu e esta já foi "paga" ou "mexida" por ele;
//  velha = o Mac não lê o TakeOne há mais de 24 h (hora da última leitura).
export function sinais(doc, leitura, agora = new Date()) {
  const r = new Map();
  if (!doc || !leituraValida(leitura)) return r;
  for (const l of doc.lancamentos) {
    const ags = l.tk && leitura.meses[l.tk.mes];
    if (!ags) continue;
    if (l.tk.ag) {
      const a = ags.find((x) => x.id === l.tk.ag);
      if (!a) continue;
      const s = { veio: !mexida(l) };
      if (a.fechado && a.nota !== undefined && cent(a.nota) !== cent(a.valor)) { s.nota = a.nota; s.videos = a.valor; }
      if (!a.fechado && (l.pago || mexida(l))) s.reabriu = l.pago ? "paga" : "mexida";
      r.set(l.id, s);
    } else if (ehConta(l) && !l.pago) {
      const total = ags.reduce((t, a) => t + cent(a.valor), 0);
      const s = { veio: !mexida(l) && cent(l.valor) === total - soma(l.tk.fora) };
      if (l.tk.piso > total && hojeISO(agora) >= `${l.tk.mes}-${DIA_LIVRE}`) { s.falta = reais(l.tk.piso - total); s.meta = reais(l.tk.piso); }
      if (!leituraRecente(leitura, agora)) s.velha = leitura.lidoEm;
      r.set(l.id, s);
    }
  }
  return r;
}

const quando = (iso, agora) => {
  const d = new Date(iso), ontem = new Date(agora);
  ontem.setDate(ontem.getDate() - 1);
  const dia = hojeISO(d) === hojeISO(ontem) ? "ontem" : `${p2(d.getDate())}/${p2(d.getMonth() + 1)}`;
  return `${dia}, ${d.getHours()}h${p2(d.getMinutes())}`;
};

// A faixa amarela da linha ("" = nada a avisar). `v` escreve os valores: com "esconder valores" ligado, eles somem aqui também.
export function textoAviso(s, v, agora = new Date()) {
  const t = [];
  if (s.reabriu) t.push(`O período reabriu no TakeOne. Você já tinha ${s.reabriu === "paga" ? "marcado como recebida" : "mudado o valor"}, então não mexi nela.`);
  if (s.nota !== undefined) t.push(`A nota foi de ${v(s.nota)} e os vídeos somam ${v(s.videos)}.`);
  if (s.falta) t.push(`Faltam ${v(s.falta)} para os seus ${v(s.meta)}.`);
  if (s.velha) t.push(`Sem notícia do TakeOne desde ${quando(s.velha, agora)}. O valor pode ter mudado.`);
  return t.join(" ");
}
