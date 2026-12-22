// Guardar e buscar as abas novas (Minhas contas, Investimentos) no Supabase.
//
// É a MESMA proteção que já roda na aba da casa (App.jsx), só que num
// "gancho" reutilizável — cada aba tem a sua linha, então um problema numa
// nunca estraga a outra. Regras (skill zero-data-loss):
//  1. ler distingue "linha vazia" de "falhou"; falhou 4x → tela de erro e
//     NUNCA grava (sem `carregado`, nada salva);
//  2. uma gravação por vez, sempre com o estado mais novo;
//  3. só grava se houve edição aqui (abrir/esconder não grava);
//  4. grava só se ninguém gravou desde a versão que este aparelho tem
//     (setIfUnchanged); se outro aparelho gravou → guarda a versão daqui numa
//     linha "-conflito-", carrega a da nuvem e avisa;
//  5. erro ao salvar aparece na tela e tenta de novo a cada 5s;
//  6. busca a versão nova ao voltar pra tela, ao clicar na janela e a cada 30s;
//  7. foto diária (backup) depois de uma leitura boa.
// E o novo: cada alteração vai também pro "cofre" (tabela app_historico), onde
// o app só consegue ACRESCENTAR — nem um erro do app consegue apagar o passado.

import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "../supa.js";
import { registrarSalvamento } from "../salvamento.js";
import {
  comLimiteOuErro, comSinal, erroDeGravacao, podeTerChegado, acharMinhaGravacao, lembrarTentativa, idDaCopiaDeConflito, mesmoInstante,
} from "../sinc.js";

// mesmo cliente da aba da casa (supa.js): a entrada vale pras duas
export { supabase };

const p2 = (n) => String(n).padStart(2, "0");
const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
};

// Sem internet de verdade, o pedido pode demorar bem mais que uma falha
// normal pra desistir sozinho (às vezes minutos) — trava a tela de
// "carregando" sem nunca chegar no aviso. Limite de tempo: sem resposta em
// 6s, trata como falha (nunca como "vazio").
const comLimite = (prom, ms = 6000) => Promise.race([prom, new Promise((r) => setTimeout(() => r({ limite: true }), ms))]);

export const nuvem = {
  async get(key) {
    try {
      const res = await comLimite(supabase.from("app_data").select("data, updated_at").eq("id", key).maybeSingle());
      if (res.limite) return { failed: true };
      const { data, error } = res;
      if (error) return { failed: true };
      if (!data) return { value: null };
      return { value: data.data, updatedAt: data.updated_at };
    } catch (e) {
      return { failed: true };
    }
  },
  async getStamp(key) {
    try {
      const res = await comLimite(supabase.from("app_data").select("updated_at").eq("id", key).maybeSingle());
      if (res.limite) return { failed: true };
      const { data, error } = res;
      if (error) return { failed: true };
      return { updatedAt: data ? data.updated_at : null };
    } catch (e) {
      return { failed: true };
    }
  },
  // cópias (backup/conflito): grava sempre; lança erro se falhar
  // (gravações têm limite de tempo: estourou, o pedido é cancelado de verdade
  // e vira falha comum — não trava nem se empilha com a próxima tentativa)
  async set(key, doc) {
    const { error, status } = await comLimiteOuErro((sinal) => comSinal(supabase
      .from("app_data").upsert({ id: key, data: doc, updated_at: new Date().toISOString() }), sinal));
    if (error) throw erroDeGravacao(error, status);
  },
  async setIfUnchanged(key, doc, esperado, novoCarimbo) {
    if (!esperado) {
      const { error, status } = await comLimiteOuErro((sinal) => comSinal(
        supabase.from("app_data").insert({ id: key, data: doc, updated_at: novoCarimbo }), sinal));
      if (error) {
        if (error.code === "23505") return { conflict: true };
        throw erroDeGravacao(error, status);
      }
      return { ok: true };
    }
    const { data, error, status } = await comLimiteOuErro((sinal) => comSinal(supabase
      .from("app_data")
      .update({ data: doc, updated_at: novoCarimbo })
      .eq("id", key).eq("updated_at", esperado)
      .select("updated_at"), sinal));
    if (error) throw erroDeGravacao(error, status);
    if (!data || data.length === 0) return { conflict: true };
    return { ok: true };
  },
};

/* ---------------- cofre (registro de atividades) ---------------- */

export const aparelho = () => {
  try {
    return window.matchMedia("(pointer: coarse)").matches ? "celular" : "computador";
  } catch (e) {
    return "";
  }
};

const filaKey = (chave) => `fc-hist-fila:${chave}`;
const lerFila = (chave) => {
  try {
    const f = JSON.parse(localStorage.getItem(filaKey(chave)) || "[]");
    return Array.isArray(f) ? f : [];
  } catch (e) {
    return [];
  }
};
const gravarFila = (chave, fila) => {
  try {
    localStorage.setItem(filaKey(chave), JSON.stringify(fila));
    return true;
  } catch (e) {
    return false; // aparelho sem espaço
  }
};

// O que não coube no aparelho (sem espaço) espera aqui, na memória, até ser enviado.
// A fila inteira é sempre: o que está guardado no aparelho + o que está na memória, nessa ordem.
const filaMemoria = {};
const enviando = {}; // uma remessa por vez POR LINHA (uma aba presa não segura a outra)
const LOTE = 20;
// Cada registro ganha um número só dele (`_fila`), que fica só no aparelho (sai antes de ir pro
// cofre): é por ele que se sabe o que já foi. Registros antigos, sem número, usam carimbo+ação+resumo.
let contadorFila = 0;
const marca = (e) => e._fila || `${e.quando}|${e.acao}|${e.resumo || ""}`;
const semMarca = ({ _fila, ...e }) => e;
export const filaToda = (chave) => lerFila(chave).concat(filaMemoria[chave] || []);

// Guarda o registro primeiro NO APARELHO e depois manda pro cofre; se estiver
// sem internet (ou o cofre ainda não existir), tenta de novo depois — nada se
// perde no caminho.
export function registrar(chave, entrada) {
  const quando = new Date().toISOString();
  const item = { chave, quando, aparelho: aparelho(), ...entrada, _fila: `${quando}#${Math.random().toString(36).slice(2, 8)}${++contadorFila}` };
  const fila = filaToda(chave).concat([item]);
  if (gravarFila(chave, fila)) filaMemoria[chave] = [];
  else filaMemoria[chave] = (filaMemoria[chave] || []).concat([item]);
  enviarFila(chave);
}

// O cofre recusou o que foi mandado (erro 4xx: permissão, registro grande ou estragado). Rede caída,
// cofre fora do ar (5xx), sessão vencendo (401), demora (408) e excesso de pedidos (429) não contam:
// nesses casos não é culpa do registro e tudo só espera a próxima tentativa.
const recusaDoRegistro = (status) => status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429;

// Manda a fila em remessas pequenas, na ordem. Deu certo: tira da fila SÓ o que foi
// enviado (pelo carimbo de cada registro, não pela posição: outra janela do app pode
// ter mexido na fila nesse meio-tempo). Deu errado: fica tudo na fila pra próxima.
// Se o cofre recusar a remessa, manda um por um: os que ele aceita saem da fila e os que ele
// recusa CONTINUAM nela (nada se perde) e são tentados de novo da próxima vez. Antes, um único
// registro recusado prendia a fila inteira daquela linha pra sempre.
export async function enviarFila(chave) {
  if (enviando[chave]) return;
  enviando[chave] = true;
  const recusados = new Set(); // marcas recusadas NESTA passada (só pra não tentar de novo agora)
  try {
    for (;;) {
      const lote = filaToda(chave).filter((e) => !recusados.has(marca(e))).slice(0, LOTE);
      if (!lote.length) return;
      const { error, status } = await supabase.from("app_historico").insert(lote.map(semMarca));
      let foram = lote;
      if (error) {
        if (!recusaDoRegistro(status)) return;
        foram = [];
        for (const e of lote) {
          let r;
          try { r = await supabase.from("app_historico").insert([semMarca(e)]); } catch (x) { break; } // a rede caiu no meio
          if (!r.error) foram.push(e);
          else if (recusaDoRegistro(r.status)) recusados.add(marca(e));
          else break;
        }
        // ninguém passou: não é coisa de um registro só (ex.: sem permissão pra nada); espera a próxima
        if (!foram.length) return;
      }
      if (!tirarDaFila(chave, foram)) return; // o aparelho não deixou mexer na fila: para aqui (senão mandaria de novo)
    }
  } catch (e) {
    /* sem rede: fica na fila */
  } finally {
    enviando[chave] = false;
  }
}

// tira da fila (aparelho + memória) os registros que já chegaram no cofre; false = não conseguiu
function tirarDaFila(chave, foram) {
  const enviados = new Set(foram.map(marca));
  const fica = (e) => !enviados.has(marca(e));
  const noAparelho = lerFila(chave).filter(fica);
  const naMemoria = (filaMemoria[chave] || []).filter(fica);
  // aproveita pra tentar guardar no aparelho o que estava só na memória
  if (gravarFila(chave, noAparelho.concat(naMemoria))) filaMemoria[chave] = [];
  else if (gravarFila(chave, noAparelho)) filaMemoria[chave] = naMemoria;
  else {
    // nem a fila menor coube: tudo passa pra memória (senão o que já foi seria mandado de novo sem parar)
    try { localStorage.removeItem(filaKey(chave)); } catch (e) { filaMemoria[chave] = naMemoria; return false; }
    filaMemoria[chave] = noAparelho.concat(naMemoria);
  }
  return true;
}

// Quando chegou no cofre a última "foto do dia" desta linha (2026-12-18, pro "Último backup"
// das Configurações valer pra todos os aparelhos). { quando: ISO | null } ou { failed: true }.
export async function ultimaFoto(chave) {
  try {
    const { data, error } = await supabase
      .from("app_historico")
      .select("quando")
      .eq("chave", chave).eq("acao", "foto")
      .order("quando", { ascending: false })
      .limit(1);
    if (error) return { failed: true };
    return { quando: data?.[0]?.quando || null };
  } catch (e) {
    return { failed: true };
  }
}

export async function lerHistorico(chave, limite = 300) {
  try {
    const { data, error } = await supabase
      .from("app_historico")
      .select("id, quando, acao, resumo, antes, depois, aparelho")
      .eq("chave", chave).neq("acao", "foto")
      .order("quando", { ascending: false })
      .limit(limite);
    if (error) return { failed: true, error };
    const pendentes = filaToda(chave).filter((e) => e.acao !== "foto").reverse();
    return { itens: pendentes.map((e) => ({ ...e, pendente: true })).concat(data || []) };
  } catch (e) {
    return { failed: true };
  }
}

/* ---------------- o gancho ---------------- */

// `valido(valor)`: o que veio da nuvem tem o formato desta aba? Se a linha existe mas veio
// num formato estranho, é tela de erro e NADA grava — nunca "começa do zero" por cima dela.
// `juntar(base, local, nuvem)`, opcional: outro aparelho gravou antes; dá pra ficar com as duas mudanças? (doc junto ou null)
export function useDocNuvem(chave, { vazio, normalizar = (d) => d, valido = () => true, juntar }) {
  const [doc, setDoc] = useState(null);
  const [carregado, setCarregado] = useState(false);
  const [erroCarregar, setErroCarregar] = useState(false);
  const [erroSalvar, setErroSalvar] = useState(false);
  const [conflito, setConflito] = useState(null);

  const docRef = useRef(null);
  docRef.current = doc;
  const lastSyncedRef = useRef(null);
  const baseRef = useRef(null); // o documento que está na nuvem com esse carimbo
  const dirtyRef = useRef(false);
  const fromServerRef = useRef(false);
  const savingRef = useRef(false);
  const pendingRef = useRef(false);
  const retryRef = useRef(null);
  const puxandoRef = useRef(false);
  // gravações deste aparelho que ficaram SEM RESPOSTA (rede caiu no meio,
  // estourou o tempo): podem ter chegado na nuvem. Guardadas pra, na hora de
  // um "conflito", reconhecer a própria gravação em vez de acusar outro aparelho.
  const tentativasRef = useRef([]);
  // nome da linha "-conflito-" do conflito em andamento (reaproveitado até resolver)
  const idConflitoRef = useRef(null);
  // mudança automática gravada SEM RESPOSTA: o registro dela só vai pro cofre quando se confirma que chegou
  const semRespostaRef = useRef([]); // [{ carimbo, eventos }]

  useEffect(() => {
    let vivo = true;
    (async () => {
      // Sem internet, já se sabe de cara — vai direto pro aviso, sem tentar
      // a rede (senão a tela de "carregando" fica presa até as tentativas
      // abaixo desistirem uma por uma).
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        setErroCarregar(true);
        return;
      }
      let res = await nuvem.get(chave);
      for (let t = 0; res.failed && t < 3; t++) {
        await new Promise((r) => setTimeout(r, 800 * (t + 1)));
        res = await nuvem.get(chave);
      }
      if (!vivo) return;
      if (res.failed) {
        setErroCarregar(true);
        return;
      }
      let d;
      if (res.value != null && !valido(res.value)) {
        setErroCarregar(true);
        return;
      }
      if (res.value) {
        d = normalizar(res.value);
        lastSyncedRef.current = res.updatedAt || null;
        baseRef.current = d;
        fromServerRef.current = true; // carregar não é editar
        fotoDoDia(chave, res.value);
      } else {
        d = normalizar(vazio()); // linha nova: é criada já ao abrir, só com "inserir se não existe" (se outro aparelho criou antes, vira conflito com cópia)
      }
      setDoc(d);
      setCarregado(true);
    })();
    enviarFila(chave);
    return () => {
      vivo = false;
    };
  }, [chave]);

  const flushSave = useCallback(async () => {
    if (savingRef.current) {
      pendingRef.current = true;
      return;
    }
    clearTimeout(retryRef.current);
    retryRef.current = null;
    if (!dirtyRef.current) return;
    savingRef.current = true;
    dirtyRef.current = false;
    const agora = docRef.current;
    const carimbo = new Date().toISOString();
    const offlineAntes = typeof navigator !== "undefined" && navigator.onLine === false;
    let ok = false, bateu = false;
    try {
      const r = await nuvem.setIfUnchanged(chave, agora, lastSyncedRef.current, carimbo);
      if (r.conflict) bateu = true;
      else {
        lastSyncedRef.current = carimbo;
        baseRef.current = agora;
        tentativasRef.current = []; // a linha mudou de carimbo: nenhuma antiga chega mais
        idConflitoRef.current = null;
        ok = true;
      }
    } catch (e) {
      dirtyRef.current = true;
      // se PODE ter chegado (rede caiu no meio, tempo estourou), lembra o que foi
      // enviado e com qual carimbo. Sem internet desde antes, ou recusada pelo
      // servidor, comprovadamente não entrou: não ocupa lugar na lista.
      if (podeTerChegado(e, { offlineAntes })) {
        tentativasRef.current = lembrarTentativa(tentativasRef.current, { carimbo, doc: agora });
      }
    } finally {
      // em conflito, a "vez" de gravar continua presa até ele ser resolvido:
      // senão uma edição feita nesse meio-tempo disparava outra gravação em paralelo
      if (!bateu) savingRef.current = false;
    }
    if (bateu) {
      let regravar = false;
      try {
        regravar = (await resolverRef.current(agora)) === "regravar";
      } catch (e) {
        dirtyRef.current = true;
        setErroSalvar(true);
        clearTimeout(retryRef.current);
        retryRef.current = setTimeout(flushSave, 5000);
      } finally {
        savingRef.current = false;
      }
      if (regravar) flushSave();
      return;
    }
    setErroSalvar(!ok);
    if (pendingRef.current) {
      pendingRef.current = false;
      flushSave();
    } else if (!ok) {
      retryRef.current = setTimeout(flushSave, 5000);
    }
  }, [chave]);

  const resolverRef = useRef(null);
  resolverRef.current = async (docLocal) => {
    const d = new Date();
    const falhou = () => {
      dirtyRef.current = true;
      setErroSalvar(true);
      clearTimeout(retryRef.current);
      retryRef.current = setTimeout(flushSave, 5000);
    };
    // Antes de acusar conflito: se alguma gravação daqui ficou sem resposta,
    // confere se o que está na nuvem é ela mesma (mesmo carimbo E mesmo
    // conteúdo). Se for, a gravação tinha chegado — não é conflito.
    if (tentativasRef.current.length) {
      const linha = await nuvem.get(chave);
      if (linha.failed) return falhou(); // não deu pra conferir: tenta de novo, sem criar cópia
      const minha = acharMinhaGravacao(tentativasRef.current, linha);
      if (minha) {
        lastSyncedRef.current = linha.updatedAt;
        baseRef.current = minha.doc;
        tentativasRef.current = [];
        idConflitoRef.current = null;
        pendingRef.current = false;
        // mudou algo aqui depois daquela gravação? então ainda falta mandar
        const falta = docRef.current !== minha.doc;
        dirtyRef.current = falta;
        setErroSalvar(false);
        return falta ? "regravar" : undefined; // quem chamou grava de novo, depois de soltar a vez
      }
    }
    if (juntar && baseRef.current) {
      const linha = await nuvem.get(chave);
      if (linha.failed) return falhou();
      const base = baseRef.current;
      let daOutra = null, junto = null;
      try {
        // mesmo carimbo = ninguém gravou, foi a nuvem que recusou: juntar tentaria de novo sem parar
        if (!mesmoInstante(linha.updatedAt, lastSyncedRef.current) && linha.value && valido(linha.value)) { daOutra = normalizar(linha.value); junto = juntar(base, docRef.current, daOutra); }
      } catch (e) { junto = null; } // formato estranho: segue pelo caminho da cópia
      if (junto) {
        lastSyncedRef.current = linha.updatedAt;
        baseRef.current = daOutra;
        tentativasRef.current = [];
        idConflitoRef.current = null;
        pendingRef.current = false;
        dirtyRef.current = true;
        docRef.current = junto; // quem chamou grava já esta versão, sem esperar a tela
        setDoc((atual) => juntar(base, atual, daOutra) || junto);
        setErroSalvar(false);
        return "regravar";
      }
    }
    if (!idConflitoRef.current) idConflitoRef.current = idDaCopiaDeConflito(chave, d);
    const idCopia = idConflitoRef.current;
    try {
      await nuvem.set(idCopia, docLocal);
    } catch (e) {
      return falhou();
    }
    const res = await nuvem.get(chave);
    if (res.failed || !res.value || !valido(res.value)) return falhou();
    // Arruma a versão da nuvem ANTES de mexer em qualquer marca: se ela vier
    // num formato que quebra o `normalizar`, nada pode ter mudado aqui (senão,
    // 5 s depois, este aparelho gravaria o dele por cima da versão do outro).
    let daNuvem;
    try { daNuvem = normalizar(res.value); } catch (e) { return falhou(); }
    if (dirtyRef.current) {
      // editou durante a resolução: a cópia precisa levar essa edição também.
      // Se não der pra gravar, NÃO segue (senão a edição sumia em silêncio):
      // fica com o que está aqui e tenta tudo de novo.
      try { await nuvem.set(idCopia, docRef.current); } catch (e) { return falhou(); }
    }
    lastSyncedRef.current = res.updatedAt || null;
    baseRef.current = daNuvem;
    tentativasRef.current = [];
    idConflitoRef.current = null; // resolvido: um conflito novo ganha linha nova
    dirtyRef.current = false;
    pendingRef.current = false;
    fromServerRef.current = true;
    setDoc(daNuvem);
    setErroSalvar(false);
    setConflito({ quando: `${p2(d.getDate())}/${p2(d.getMonth() + 1)} às ${p2(d.getHours())}:${p2(d.getMinutes())}` });
  };

  const puxarSeMudou = useCallback(async () => {
    if (!carregado || dirtyRef.current || savingRef.current || puxandoRef.current) return;
    puxandoRef.current = true;
    try {
      const s = await nuvem.getStamp(chave);
      if (s.failed || !s.updatedAt) return;
      if (lastSyncedRef.current && Date.parse(s.updatedAt) === Date.parse(lastSyncedRef.current)) return;
      const res = await nuvem.get(chave);
      if (res.failed || !res.value || !valido(res.value)) return;
      if (dirtyRef.current || savingRef.current) return;
      let daNuvem; // arruma antes de mexer nas marcas: se quebrar, nada muda aqui
      try { daNuvem = normalizar(res.value); } catch (e) { return; }
      lastSyncedRef.current = res.updatedAt || null;
      baseRef.current = daNuvem;
      fromServerRef.current = true;
      setDoc(daNuvem);
      semRespostaRef.current.find((s) => mesmoInstante(s.carimbo, res.updatedAt))?.eventos.forEach((e) => registrar(chave, e));
      semRespostaRef.current = [];
    } finally {
      puxandoRef.current = false;
    }
    enviarFila(chave);
  }, [carregado, chave]);

  // toda mudança de `doc` que não veio da nuvem é edição: marca e grava
  useEffect(() => {
    if (!carregado || !doc) return;
    if (fromServerRef.current) {
      fromServerRef.current = false;
      return;
    }
    dirtyRef.current = true;
    flushSave();
  }, [doc, carregado, flushSave]);

  // o aviso de "versão nova" pergunta aqui antes de recarregar (src/salvamento.js)
  const erroSalvarRef = useRef(false);
  erroSalvarRef.current = erroSalvar;
  useEffect(() => registrarSalvamento(() => ({ ocupado: dirtyRef.current || savingRef.current || pendingRef.current, erro: erroSalvarRef.current })), []);

  useEffect(() => {
    if (!erroSalvar) return;
    const antes = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", antes);
    return () => window.removeEventListener("beforeunload", antes);
  }, [erroSalvar]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        if (carregado && dirtyRef.current) flushSave();
      } else {
        puxarSeMudou();
      }
    };
    const onPageHide = () => {
      if (carregado && dirtyRef.current) flushSave();
    };
    const onFocus = () => puxarSeMudou();
    const iv = setInterval(() => {
      if (document.visibilityState === "visible") puxarSeMudou();
    }, 30000);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("focus", onFocus);
      clearInterval(iv);
    };
  }, [carregado, flushSave, puxarSeMudou]);

  // editar(fn): fn recebe o documento atual e devolve o novo (sem mexer no antigo)
  const editar = useCallback((fn) => setDoc((atual) => (atual ? fn(atual) : atual)), []);

  // Mudança feita pelo app, não pelo Joel (hoje só o faturamento do TakeOne). fn(doc) → { doc, eventos } ou null.
  // É uma gravação só, com a mesma trava de versão das outras, mas a tela só muda DEPOIS de a nuvem aceitar: se outro
  // aparelho gravou antes, não há cópia de conflito nem aviso, só busca a versão nova (e quem chamou confere de novo).
  const aplicarSozinho = useCallback(async (fn) => {
    if (!carregado || dirtyRef.current || savingRef.current || puxandoRef.current || !lastSyncedRef.current) return;
    const base = docRef.current;
    const r = fn(base);
    if (!r) return;
    savingRef.current = true;
    const carimbo = new Date().toISOString();
    let ok = false, bateu = false;
    try {
      const w = await nuvem.setIfUnchanged(chave, r.doc, lastSyncedRef.current, carimbo);
      if (w.conflict) bateu = true;
      else ok = true;
    } catch (e) {
      if (podeTerChegado(e)) {
        semRespostaRef.current = semRespostaRef.current.concat({ carimbo, eventos: r.eventos });
        tentativasRef.current = lembrarTentativa(tentativasRef.current, { carimbo, doc: r.doc });
      }
    }
    if (ok) {
      lastSyncedRef.current = carimbo;
      baseRef.current = r.doc;
      tentativasRef.current = [];
      semRespostaRef.current = [];
      r.eventos.forEach((e) => registrar(chave, e));
      if (docRef.current === base && !dirtyRef.current) {
        fromServerRef.current = true;
        setDoc(r.doc);
      } else {
        setDoc((atual) => fn(atual)?.doc || atual); // o Joel mexeu no meio: refaz a conta em cima do que ele fez
      }
    }
    savingRef.current = false;
    if (pendingRef.current) {
      pendingRef.current = false;
      flushSave();
    } else if (bateu) puxarSeMudou();
  }, [carregado, chave, flushSave, puxarSeMudou]);

  return {
    doc, editar, aplicarSozinho, carregado, erroCarregar, erroSalvar, conflito,
    fecharConflito: () => setConflito(null),
  };
}

// Backup do dia: 1x por dia, só de uma leitura que deu certo.
//  - rotativo de 7 dias em app_data (igual à casa);
//  - e uma "foto" no cofre, que ninguém consegue apagar pelo app.
async function fotoDoDia(chave, docBom) {
  const flag = `fc-backup:${chave}`;
  try {
    if (localStorage.getItem(flag) === hoje()) return;
    await nuvem.set(`${chave}-backup-${new Date().getDay()}`, docBom);
    localStorage.setItem(flag, hoje());
    registrar(chave, { acao: "foto", resumo: "Backup do dia", depois: docBom });
  } catch (e) {
    /* tenta de novo no próximo carregamento */
  }
}
