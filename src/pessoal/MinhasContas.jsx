import React, { useState, useMemo, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import { useVoltar } from "../voltar.js";
import { createPortal } from "react-dom";
import {
  ChevronLeft, ChevronRight, ChevronDown, Plus, X, Eye, EyeOff, ThumbsUp, MessageSquare, Repeat,
  Tags, Trash2, Copy, ArrowRight, Check, Undo2, Search, Pencil, ShieldCheck,
  Archive, ArchiveRestore, Info, Settings, CheckSquare, Calculator,
  Icone, nomeCat, Relogio, Filtro, Caneta2, LayoutGrid, Sobe, Atualizar,
} from "../visual/Icone.jsx";
import Porquinho, { humorDoMes } from "../visual/Porquinho.jsx";
import { useDocNuvem, registrar, lerHistorico } from "./nuvem.js";
import { ICONES, CORES, CATEGORIAS_PADRAO } from "./categorias.js";
import {
  uid, hojeISO, ymHoje, somaYm, criarLancamentos, totais, aplicarNasProximas,
  proximasDaSerie, foraSomaNasProximas, proxMes, normalizar, docValido, nomeMes, nomeDia, fmtValor, fmtReais, lerValor, MESES, p2,
  periodoCom, andarPeriodo, nomePeriodo, dentroDo, doPeriodo, semAcento, saidasPorCategoria, maioresEOutras, somaMarcados, maisUsadas, sugestoesDesc,
  podeVoltar, cent,
} from "./logica.js";
import { MCStyles } from "./estilo.jsx";
import { usePrefs, Carregando, SemInternet, usePilula } from "../tema.jsx";
import { Pisca, Enfeite, LogoTexto } from "../festas/Epoca.jsx";
import { NumeroRola } from "../visual/NumeroRola.jsx";
import { useCartaoEncolhe } from "./encolhe.js";
import { useTakeOne } from "./useTakeOne.js";
import { comoMexida, juntarAutomatica, semDobrar, textoAviso, trocarLancs } from "./takeone.js";

const OLHO_KEY = "fc-hide-values";

function vazio() {
  return { v: 1, categorias: CATEGORIAS_PADRAO.map((c) => ({ id: uid(), ...c })), lancamentos: [] };
}

function useLarga() {
  const q = "(min-width: 1000px)";
  const [larga, setLarga] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setLarga(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return larga;
}

/* Balãozinho da observação. Fica "por cima de tudo" (no fim da página) e é
   posicionado pela conta: assim nunca é cortado na borda da tela nem fica por
   baixo de outra linha/dia da lista. Abre por toque (celular) ou passando o
   mouse (Mac). */
function BalaoObs({ texto, aberto, onAlternar }) {
  const iconeRef = useRef(null);
  const balaoRef = useRef(null);
  const [mouse, setMouse] = useState(false);
  const [pos, setPos] = useState(null);
  const mostrar = aberto || mouse;
  const medir = useCallback(() => {
    const ic = iconeRef.current, b = balaoRef.current;
    if (!ic || !b) return;
    const r = ic.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const w = b.offsetWidth, h = b.offsetHeight, m = 12;
    // preferência: embaixo do ícone, com a ponta do lado direito (como antes)
    let left = Math.min(Math.max(m, r.right + 6 - w), vw - m - w);
    const cabeEmbaixo = r.bottom + 10 + h <= vh - 96; // 96 = abas de baixo do celular
    const top = cabeEmbaixo ? r.bottom + 10 : Math.max(m, r.top - 10 - h);
    const seta = Math.min(Math.max(16, r.left + r.width / 2 - left), w - 16);
    const cs = getComputedStyle(ic);
    setPos({
      left, top, seta, embaixo: cabeEmbaixo,
      cores: { background: cs.getPropertyValue("--ink"), color: cs.getPropertyValue("--bg"), fontFamily: cs.fontFamily },
    });
  }, []);
  useLayoutEffect(() => {
    if (!mostrar) { setPos(null); return undefined; }
    medir();
    window.addEventListener("scroll", medir, true);
    window.addEventListener("resize", medir);
    return () => { window.removeEventListener("scroll", medir, true); window.removeEventListener("resize", medir); };
  }, [mostrar, medir]);
  const temMouse = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(hover:hover)").matches;
  return (
    <span
      ref={iconeRef}
      className={"mc-obs" + (mostrar ? " aberta" : "")}
      aria-label={"Observação: " + texto}
      onClick={(e) => { e.stopPropagation(); onAlternar(); }}
      onMouseEnter={temMouse ? () => setMouse(true) : undefined}
      onMouseLeave={temMouse ? () => setMouse(false) : undefined}
    >
      <MessageSquare size={17} />
      {mostrar && createPortal(
        <span
          ref={balaoRef}
          className={"mc-balao" + (pos ? " on" : "") + (pos && !pos.embaixo ? " em-cima" : "")}
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
          style={pos ? { left: pos.left, top: pos.top, "--seta": pos.seta + "px", ...pos.cores } : { left: 0, top: 0 }}
        >
          <small>Observação</small>{texto}
        </span>,
        document.body
      )}
    </span>
  );
}

export function CatIcone({ cat, size = 38 }) {
  const cor = cat?.cor || "#8C959B";
  return (
    <span className="mc-ic o-tile" style={{ width: size, height: size, "--cat": cor }} aria-hidden="true">
      <Icone nome={nomeCat(cat?.icone)} size={Math.round(size * 0.56)} />
    </span>
  );
}

// Texto de uma linha: "Macbook 2/12"
const nomeCompleto = (l) =>
  l.desc + (l.serie?.tipo === "parcela" ? ` ${l.serie.n}/${l.serie.total}` : "");

const VeioDoTakeOne = () => <span className="mc-veio"><Atualizar size={14} /> veio do TakeOne</span>;

export default function MinhasContas({ chave, chaveTakeOne, ativo = true, larga: largaProp }) {
  const nv = useDocNuvem(chave, { vazio, normalizar, valido: docValido, juntar: juntarAutomatica });
  const { doc, editar } = nv;
  const largaInterna = useLarga();
  const larga = largaProp ?? largaInterna;
  const [prefs] = usePrefs();
  // cartão verde que encolhe ao rolar a lista (fica preso no alto e vira uma faixa)
  const [cartaoEl, setCartaoEl] = useState(null);
  useCartaoEncolhe(cartaoEl, larga);

  // o app sempre abre no período de HOJE (mês, semana ou dia, conforme a preferência)
  const [periodo, setPeriodo] = useState(() => periodoCom(prefs.periodo));
  const ym = periodo.de.slice(0, 7);
  const irPara = (iso) => setPeriodo((p) => (dentroDo(p, iso) ? p : periodoCom(p.tipo === "intervalo" ? "mes" : p.tipo, iso)));
  const [menuPeriodo, setMenuPeriodo] = useState(false);
  const [escolhendoIntervalo, setEscolhendoIntervalo] = useState(false);
  const [busca, setBusca] = useState(null); // null = fechada; texto = buscando
  const [selecionando, setSelecionando] = useState(false);
  const [sel, setSel] = useState(() => new Set());
  const [escolhendoCatSel, setEscolhendoCatSel] = useState(false);
  const [moedaCaindo, setMoedaCaindo] = useState(0);
  const [festa, setFesta] = useState(0); // o porquinho comemora: marcou pago/recebido (ao lançar, ele gira a moeda: moedaCaindo)
  const [festejando, setFestejando] = useState(false); // cara feliz por 1,5 s depois de comemorar
  useEffect(() => {
    if (!festa) return undefined;
    setFestejando(true);
    const t = setTimeout(() => setFestejando(false), 1500);
    return () => clearTimeout(t);
  }, [festa]);
  const [novoId, setNovoId] = useState(null); // linha recém-lançada: pisca uma vez (só aparência)
  useEffect(() => {
    if (!novoId) return undefined;
    const t = setTimeout(() => setNovoId(null), 2600); // garante que a marca sai mesmo sem animação
    return () => clearTimeout(t);
  }, [novoId]);
  const [obsAberta, setObsAberta] = useState(null); // balãozinho da observação aberto por toque
  const buscaRef = useRef(null);
  // fecha o balãozinho da observação ao tocar em qualquer outro lugar
  useEffect(() => {
    if (!obsAberta) return;
    const fechar = () => setObsAberta(null);
    document.addEventListener("click", fechar);
    return () => document.removeEventListener("click", fechar);
  }, [obsAberta]);
  const [estado, setEstado] = useState("todas"); // todas | apagar | pagas
  const [catsFiltro, setCatsFiltro] = useState(() => new Set());
  const [filtrosRef, pilulaFiltros] = usePilula([estado, busca, [...catsFiltro].join(), selecionando, ativo, larga, nv.carregado]);
  const [escolhendoFiltro, setEscolhendoFiltro] = useState(false);
  const [painel, setPainel] = useState(null); // {modo:'novo'} | {modo:'editar', id}
  const [perguntaProximas, setPerguntaProximas] = useState(null); // item editado
  const [perguntaSoma, setPerguntaSoma] = useState(null); // item que entrou/saiu da soma (série)
  const [perguntaExcluir, setPerguntaExcluir] = useState(null); // item
  const [tela, setTela] = useState(null); // null | 'categorias' | 'atividades'
  // o voltar do aparelho fecha o que estiver aberto, um de cada vez (src/voltar.js)
  // Categorias e Atividades abrem pelas Configurações: ao fechar, volta pra lá
  const veioDaConfig = useRef(false);
  const fecharTela = () => {
    setTela(null);
    if (veioDaConfig.current) { veioDaConfig.current = false; window.dispatchEvent(new Event("oink-config")); }
  };
  useVoltar(busca !== null, () => setBusca(null));
  useVoltar(selecionando, () => { setSelecionando(false); setSel(new Set()); });
  useVoltar(!!tela, fecharTela);
  useVoltar(!!painel, () => setPainel(null));
  const [toast, setToast] = useState(null);
  // "Meu Faturamento Mensal" vem do TakeOne: espera fechar o formulário e passar o Desfazer
  const comPainel = painel && (painel.modo === "novo" || !!doc?.lancamentos.some((l) => l.id === painel.id));
  const doTakeOne = useTakeOne(chaveTakeOne, nv, !!(comPainel || selecionando || perguntaProximas || perguntaSoma || perguntaExcluir || toast?.desfazer));
  const toastId = useRef(0);
  const [oculto, setOculto] = useState(() => {
    try { return localStorage.getItem(OLHO_KEY) === "1"; } catch (e) { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem(OLHO_KEY, oculto ? "1" : "0"); } catch (e) { /* só neste aparelho */ }
  }, [oculto]);

  const v = useCallback((n) => (oculto ? "••••" : fmtValor(n)), [oculto]);
  const vR = useCallback((n) => (oculto ? "R$ ••••" : fmtReais(n)), [oculto]);

  const mostrarToast = useCallback((msg, desfazer) => {
    const id = ++toastId.current;
    setToast({ id, msg, desfazer });
    setTimeout(() => setToast((t) => (t && t.id === id ? null : t)), 10000);
  }, []);

  const cats = doc?.categorias || [];
  const catPorId = useMemo(() => Object.fromEntries(cats.map((c) => [c.id, c])), [cats]);
  const lancs = doc?.lancamentos || [];

  const doMesTodos = useMemo(() => doPeriodo(lancs, periodo, prefs.ordem), [lancs, periodo, prefs.ordem]);
  const tot = useMemo(() => totais(doMesTodos), [doMesTodos]);
  const aPagar = useMemo(() => totais(doMesTodos.filter((l) => !l.pago)).saidas, [doMesTodos]);
  // quantas contas formam o "A pagar" (mesma regra do total: saídas não pagas que contam na soma)
  const nAPagar = useMemo(() => doMesTodos.filter((l) => !l.pago && l.tipo !== "receita" && !l.foraSoma).length, [doMesTodos]);
  const visiveis = useMemo(
    () => doMesTodos.filter((l) =>
      (estado === "todas" || (estado === "receitas" ? l.tipo === "receita" : estado === "pagas" ? l.pago : !l.pago)) &&
      (!catsFiltro.size || catsFiltro.has(l.catId))),
    [doMesTodos, estado, catsFiltro]
  );
  const filtrando = estado !== "todas" || catsFiltro.size > 0;
  const totFiltro = useMemo(() => totais(visiveis), [visiveis]);
  const catsEscolhidas = [...catsFiltro].map((id) => catPorId[id] || { id, nome: "Sem categoria" });
  // soma das categorias escolhidas no filtro (com o quanto já foi pago e o que falta)
  const somaCats = useMemo(() => {
    if (!catsFiltro.size) return null;
    return {
      total: totFiltro.resultado,
      pago: totais(visiveis.filter((l) => l.pago)).resultado,
      apagar: totais(visiveis.filter((l) => !l.pago)).resultado,
    };
  }, [catsFiltro, visiveis, totFiltro]);
  const rotSoma = catsEscolhidas.length === 1 ? `Soma de ${catsEscolhidas[0].nome}` : `Soma das ${catsFiltro.size} categorias`;
  const abrirFiltroCat = () => { setBusca(null); setEscolhendoFiltro(true); };
  // "Para onde foi" (só no Mac): as saídas do período por categoria. Mesma base
  // do cartão do saldo (o período inteiro, sem os filtros da lista). Só lê.
  const ondeFoi = useMemo(() => maioresEOutras(saidasPorCategoria(doMesTodos)), [doMesTodos]);
  const filtroEh = (ids) => catsFiltro.size === ids.length && ids.every((id) => catsFiltro.has(id));
  // tocar numa categoria liga o MESMO filtro de categorias da lista; tocar de novo tira
  const filtrarPorCats = (ids) => { setBusca(null); setCatsFiltro(filtroEh(ids) ? new Set() : new Set(ids)); };

  const grupos = useMemo(() => {
    const g = [];
    for (const l of visiveis) {
      if (!g.length || g[g.length - 1].data !== l.data) g.push({ data: l.data, itens: [] });
      g[g.length - 1].itens.push(l);
    }
    return g;
  }, [visiveis]);

  /* ---------------- ações (todas passam pelo registro de atividades) ---------------- */

  const registrarLanc = (acao, resumo, antes, depois) =>
    registrar(chave, { acao: `lanc:${acao}`, resumo, antes, depois });

  // desfaz trocando exatamente os itens "depois" pelos "antes"
  const trocar = useCallback((tirar, por) => editar((d) => ({ ...d, lancamentos: trocarLancs(d.lancamentos, tirar, por) })), [editar]);

  const salvarNovo = (form) => {
    const novos = criarLancamentos(form);
    editar((d) => ({ ...d, lancamentos: d.lancamentos.concat(novos) }));
    const p = novos[0];
    const extra = p.serie?.tipo === "parcela" ? ` em ${novos.length}× de ${fmtReais(p.valor)}`
      : p.serie?.tipo === "fixo" ? " (todo mês)" : "";
    registrarLanc("lancou", `Você lançou ${p.desc}${extra}`, [], novos);
    irPara(p.data);
    setNovoId(p.id);
    setMoedaCaindo((n) => n + 1);
    mostrarToast(`${p.desc} lançado`, () => {
      trocar(novos, []);
      registrarLanc("desfez", `Você desfez o lançamento de ${p.desc}`, novos, []);
    });
  };

  // escopo "esta" só vem da folha de trocar o valor (celular) num avulso: Desfazer na hora. Série sempre cai na pergunta.
  // `aberto` = o lançamento como estava quando o formulário abriu: o que o Joel não mudou nele fica como está AGORA
  // (outro aparelho, ou o TakeOne, pode ter mudado o lançamento com o formulário aberto).
  const salvarEdicao = (antigo, formDele, escopo, aberto = antigo) => {
    const igual = (k, vazio) => (formDele[k] || vazio) === (aberto[k] || vazio);
    const mudouValor = cent(lerValor(formDele.valorTxt)) !== cent(aberto.valor);
    const valor = mudouValor ? lerValor(formDele.valorTxt) : antigo.valor;
    const form = { ...formDele, obs: igual("obs", "") ? antigo.obs || "" : formDele.obs };
    for (const k of ["tipo", "desc", "data", "catId", "pago", "foraSoma"]) if (igual(k, null)) form[k] = antigo[k];
    const novo = {
      ...antigo, tipo: form.tipo, desc: form.desc.trim() || antigo.desc, valor,
      data: form.data, catId: form.catId, pago: form.pago, obs: form.obs.trim(),
    };
    novo.pago = !!form.pago;
    // digitou olhando para o valor velho: o número dele vale para o mês como estava na tela
    if (mudouValor && antigo.tk && aberto.valor !== antigo.valor) novo.tk = aberto.tk || { mes: antigo.tk.mes, piso: cent(valor), aplicado: aberto.valor };
    // e já marcou como recebida: o app não mexe em conta paga, então o que virou separada com o formulário aberto sai aqui
    if (novo.pago && novo.tk) Object.assign(novo, semDobrar(novo, lancs, true));
    // um avulso que ganhou "repetir": vira uma série a partir desta data
    if (!antigo.serie && form.repetir) {
      const serie = criarLancamentos({ ...form, valor, pago: form.pago });
      trocar([antigo], serie);
      registrarLanc("mudou", `Você passou ${novo.desc} a ${form.repetir === "fixo" ? "repetir todo mês" : `${serie.length} parcelas`}`, [antigo], serie);
      return;
    }
    // "fora da soma": campo novo, só existe quando ligado (dados antigos não mudam)
    delete novo.foraSoma;
    if (form.foraSoma) novo.foraSoma = true;
    const mudouSoma = !!novo.foraSoma !== !!antigo.foraSoma;
    const mudou = mudouSoma || ["tipo", "desc", "valor", "data", "catId", "pago", "obs"].some((k) => novo[k] !== antigo[k]);
    if (!mudou) return;
    editar((d) => ({ ...d, lancamentos: d.lancamentos.map((l) => (l.id === antigo.id ? novo : l)) }));
    // só pergunta se mudou algo que faz sentido levar pras próximas
    const levaveis = ["tipo", "desc", "valor", "catId", "obs"].some((k) => novo[k] !== antigo[k]) ||
      novo.data.slice(8) !== antigo.data.slice(8);
    const txtSoma = novo.foraSoma ? `Você tirou ${nomeCompleto(antigo)} da soma` : `Você voltou a contar ${nomeCompleto(antigo)} na soma`;
    registrarLanc("mudou", mudouSoma && !levaveis ? txtSoma : `Você mudou ${nomeCompleto(antigo)}`, [antigo], [novo]);
    irPara(novo.data);
    const temProximas = antigo.serie && proximasDaSerie(lancs, antigo).length;
    if (escopo === "esta" && !temProximas) {
      mostrarToast(`Valor trocado: ${fmtReais(novo.valor)}`, () => {
        trocar([novo], [antigo]);
        registrarLanc("desfez", `Você desfez a troca de valor de ${nomeCompleto(antigo)}`, [novo], [antigo]);
      });
      return;
    }
    if (temProximas && levaveis) {
      // o valor do TakeOne é só daquele mês; o que ele digitou vai inteiro, sem o desconto das separadas
      setPerguntaProximas(novo.tk && !mudouValor ? { ...novo, manterValor: true } : { ...novo, valor });
    }
    else if (temProximas && mudouSoma) setPerguntaSoma(novo);
  };

  const somaProximas = (item) => {
    const antes = proximasDaSerie(lancs, item);
    const idsAntes = new Set(antes.map((l) => l.id));
    const depois = foraSomaNasProximas(lancs, item, !!item.foraSoma).filter((l) => idsAntes.has(l.id));
    editar((d) => ({ ...d, lancamentos: foraSomaNasProximas(d.lancamentos, item, !!item.foraSoma) }));
    const acao = item.foraSoma ? "tirou da soma" : "voltou a contar na soma";
    registrarLanc("mudou", `Você ${acao} os próximos de ${item.desc} (${antes.length})`, antes, depois);
    mostrarToast(`${antes.length === 1 ? "O próximo" : `${antes.length} próximos`} ${item.foraSoma ? "fora da soma" : "de volta na soma"}`, () => {
      trocar(depois, antes);
      registrarLanc("desfez", `Você desfez a mudança na soma dos próximos de ${item.desc}`, depois, antes);
    });
  };

  const aplicarProximas = (editado) => {
    const antes = proximasDaSerie(lancs, editado);
    const novoLista = aplicarNasProximas(lancs, editado);
    const idsAntes = new Set(antes.map((l) => l.id));
    const depois = novoLista.filter((l) => idsAntes.has(l.id));
    editar((d) => ({ ...d, lancamentos: aplicarNasProximas(d.lancamentos, editado) }));
    registrarLanc("mudou", `Você mudou os próximos de ${editado.desc} (${antes.length})`, antes, depois);
    mostrarToast(`${antes.length} próximos atualizados`, () => {
      trocar(depois, antes);
      registrarLanc("desfez", `Você desfez a mudança nos próximos de ${editado.desc}`, depois, antes);
    });
  };

  const excluir = (item, escopo) => {
    const tirar = escopo === "proximas" ? [item, ...proximasDaSerie(lancs, item)] : [item];
    trocar(tirar, []);
    const txt = tirar.length > 1 ? `${item.desc} e os próximos (${tirar.length})` : nomeCompleto(item);
    registrarLanc("apagou", `Você apagou ${txt}`, tirar, []);
    setPainel(null);
    mostrarToast(`Apagado: ${txt}`, () => {
      trocar([], tirar);
      registrarLanc("desfez", `Você recuperou ${txt}`, [], tirar);
    });
  };

  const pedirExcluir = (item) => {
    if (item.serie && proximasDaSerie(lancs, item).length) setPerguntaExcluir(item);
    else excluir(item, "esta");
  };

  const alternarPago = (item) => {
    const novo = { ...item, pago: !item.pago };
    editar((d) => ({ ...d, lancamentos: d.lancamentos.map((l) => (l.id === item.id ? novo : l)) }));
    const verbo = item.tipo === "receita" ? (novo.pago ? "marcou como recebido" : "desmarcou o recebido de")
      : (novo.pago ? "marcou como pago" : "desmarcou o pago de");
    registrarLanc(novo.pago ? "pagou" : "despagou", `Você ${verbo} ${nomeCompleto(item)}`, [item], [novo]);
    if (novo.pago) setFesta((n) => n + 1);
    // desmarcar costuma ser toque sem querer: dá 10 s pra voltar
    if (!novo.pago) {
      mostrarToast(`${item.tipo === "receita" ? "Recebido desmarcado" : "Pago desmarcado"}: ${item.desc}`, () => {
        trocar([novo], [item]);
        registrarLanc("desfez", `Você voltou a marcar ${nomeCompleto(item)}`, [novo], [item]);
      });
    }
  };

  const moverProxMes = (item) => {
    const novo = proxMes(item);
    editar((d) => ({ ...d, lancamentos: d.lancamentos.map((l) => (l.id === item.id ? novo : l)) }));
    registrarLanc("mudou", `Você passou ${nomeCompleto(item)} para ${nomeMes(novo.data.slice(0, 7)).toLowerCase()}`, [item], [novo]);
    setPainel(null);
    mostrarToast(`Passou para ${nomeMes(novo.data.slice(0, 7))}`, () => {
      trocar([novo], [item]);
      registrarLanc("desfez", `Você desfez a mudança de mês de ${nomeCompleto(item)}`, [novo], [item]);
    });
  };

  const copiar = (item) => {
    const c = { ...item, id: uid(), pago: false };
    delete c.serie;
    delete c.tk; // a cópia é do Joel: não fica ligada ao TakeOne
    editar((d) => ({ ...d, lancamentos: d.lancamentos.concat([c]) }));
    registrarLanc("lancou", `Você copiou ${nomeCompleto(item)}`, [], [c]);
    setPainel({ modo: "editar", id: c.id });
    mostrarToast("Cópia criada — é só ajustar", () => {
      trocar([c], []);
      setPainel(null);
    });
  };

  // "Voltar como estava" (registro de atividades)
  const voltarComoEstava = (ev) => {
    if (!podeVoltar(ev)) return; // nada guardado pra trocar: não finge que voltou
    const [alvo] = String(ev.acao).split(":");
    const depois = Array.isArray(ev.depois) ? ev.depois : [];
    const guardado = Array.isArray(ev.antes) ? ev.antes : [];
    const antes = ev.acao === "lanc:takeone" ? comoMexida(guardado, depois) : guardado;
    if (alvo === "cat") {
      const ids = new Set(depois.map((c) => c.id));
      editar((d) => ({ ...d, categorias: d.categorias.filter((c) => !ids.has(c.id)).concat(antes) }));
      registrar(chave, { acao: "cat:desfez", resumo: `Você voltou como estava: ${ev.resumo.replace(/^Você /, "")}`, antes: depois, depois: antes });
    } else {
      // recusado = não entrou na lista, ou ficou o que já estava nela
      const fica = new Map(trocarLancs(lancs, depois, antes).map((l) => [l.id, l]));
      const recusados = antes.filter((l) => !fica.has(l.id) || lancs.includes(fica.get(l.id)));
      const semEles = (lista) => lista.filter((l) => !recusados.some((r) => r.id === l.id));
      const recusado = recusados[0];
      if (!recusado || semEles(antes).length) {
        trocar(depois, antes);
        registrarLanc("desfez", `Você voltou como estava: ${ev.resumo.replace(/^Você /, "")}`, semEles(depois), semEles(antes));
      }
      if (recusado) {
        mostrarToast(recusado.tk?.ag ? `${recusado.desc} não voltou: a conta do mês já foi recebida. Se faltar, lance à mão.`
          : `${recusado.desc} não voltou: o valor dela já está nas receitas separadas.`);
        return semEles(antes).length > 0; // nada voltou: o registro continua com o botão
      }
    }
    mostrarToast("Voltou como estava");
  };

  const salvarCategoria = (antiga, nova) => {
    editar((d) => ({
      ...d,
      categorias: antiga ? d.categorias.map((c) => (c.id === antiga.id ? nova : c)) : d.categorias.concat([nova]),
    }));
    const txt = !antiga ? `criou a categoria ${nova.nome}`
      : antiga.arquivada !== nova.arquivada ? `${nova.arquivada ? "arquivou" : "desarquivou"} a categoria ${nova.nome}`
      : `mudou a categoria ${nova.nome}`;
    registrar(chave, { acao: "cat:mudou", resumo: `Você ${txt}`, antes: antiga ? [antiga] : [], depois: [nova] });
  };
  // Arquivar (ou desarquivar) várias de uma vez: muda só o campo "arquivada" delas.
  // Lançamentos não mudam. Vai pro cofre (dá pra "voltar como estava" no registro) e tem Desfazer de 10 s.
  const arquivarVarias = (ids, arquivar) => {
    const alvo = new Set(ids);
    const antes = cats.filter((c) => alvo.has(c.id) && !!c.arquivada !== arquivar);
    if (!antes.length) return;
    const depois = antes.map((c) => ({ ...c, arquivada: arquivar }));
    const porId = Object.fromEntries(depois.map((c) => [c.id, c]));
    editar((d) => ({ ...d, categorias: d.categorias.map((c) => porId[c.id] || c) }));
    const verbo = arquivar ? "arquivou" : "desarquivou";
    const nomes = antes.map((c) => c.nome).join(", ");
    const resumo = antes.length === 1 ? `Você ${verbo} a categoria ${nomes}` : `Você ${verbo} ${antes.length} categorias: ${nomes}`;
    registrar(chave, { acao: "cat:mudou", resumo, antes, depois });
    const n = antes.length;
    mostrarToast(n === 1 ? `Categoria ${verbo.replace("ou", "ada")}` : `${n} categorias ${verbo.replace("ou", "adas")}`, () => {
      const voltar = Object.fromEntries(antes.map((c) => [c.id, c]));
      // volta só o campo "arquivada", sem desfazer outra mudança feita nesses 10 s
      editar((d) => ({ ...d, categorias: d.categorias.map((c) => (voltar[c.id] ? { ...c, arquivada: voltar[c.id].arquivada } : c)) }));
      registrar(chave, { acao: "cat:desfez", resumo: `Você desfez: ${resumo.replace(/^Você /, "")}`, antes: depois, depois: antes });
    });
  };
  // Criar categoria na hora de lançar (2026-12-09): se já existe uma ativa do mesmo tipo com o mesmo nome
  // (sem ligar pra acento/maiúscula), usa ela em vez de criar outra igual. Fica salva mesmo se o lançamento for cancelado.
  const criarCategoriaNaHora = ({ nome, icone, cor, tipo }) => {
    const igual = cats.find((c) => c.tipo === tipo && !c.arquivada && semAcento(c.nome) === semAcento(nome));
    if (igual) return igual;
    const nova = { id: uid(), tipo, nome: nome.trim(), icone, cor, arquivada: false };
    salvarCategoria(null, nova);
    return nova;
  };
  const excluirCategoria = (cat) => {
    editar((d) => ({ ...d, categorias: d.categorias.filter((c) => c.id !== cat.id) }));
    registrar(chave, { acao: "cat:apagou", resumo: `Você apagou a categoria ${cat.nome}`, antes: [cat], depois: [] });
    mostrarToast(`Categoria ${cat.nome} apagada`, () =>
      editar((d) => ({ ...d, categorias: d.categorias.concat([cat]) })));
  };

  // busca: em TODOS os meses, sem ligar pra acento (nome, categoria ou observação)
  const resultadosBusca = useMemo(() => {
    const q = semAcento(busca);
    if (!q) return { total: 0, grupos: [] };
    const achados = lancs
      .filter((l) => semAcento(l.desc).includes(q) || semAcento(catPorId[l.catId]?.nome).includes(q) || semAcento(l.obs).includes(q))
      .sort((a, b) => (a.data < b.data ? 1 : -1));
    const grupos = [];
    for (const l of achados.slice(0, 300)) {
      const g = l.data.slice(0, 7);
      if (!grupos.length || grupos[grupos.length - 1].ym !== g) grupos.push({ ym: g, itens: [] });
      grupos[grupos.length - 1].itens.push(l);
    }
    return { total: achados.length, grupos };
  }, [busca, lancs, catPorId]);

  // o "+" da barra de baixo (celular) e as Configurações conversam com esta aba por avisos
  useEffect(() => {
    if (!ativo) return undefined;
    const novo = () => { setBusca(null); setSelecionando(false); setPainel({ modo: "novo", n: Date.now() }); };
    window.addEventListener("oink-novo", novo);
    return () => window.removeEventListener("oink-novo", novo);
  }, [ativo]);
  useEffect(() => {
    const abrir = (e) => { veioDaConfig.current = true; setTela(e.detail); };
    window.addEventListener("oink-abrir", abrir);
    return () => window.removeEventListener("oink-abrir", abrir);
  }, []);

  // celular: quando o teclado abre, a folha de lançar sobe junto com ele, pra os
  // botões de salvar não ficarem escondidos atrás. Só muda a posição na tela.
  const folhaRef = useRef(null);
  const folhaAberta = !larga && !!painel;
  useEffect(() => {
    const vv = window.visualViewport;
    const el = folhaRef.current;
    if (!folhaAberta || !vv || !el) return undefined;
    const medir = () => {
      const falta = Math.round(window.innerHeight - vv.height - vv.offsetTop);
      el.style.setProperty("--teclado", (vv.scale > 1.01 || falta < 80 ? 0 : falta) + "px");
    };
    medir();
    vv.addEventListener("resize", medir);
    vv.addEventListener("scroll", medir);
    return () => { vv.removeEventListener("resize", medir); vv.removeEventListener("scroll", medir); };
  }, [folhaAberta]);
  // celular: o risquinho em cima da folha promete que dá pra puxar. Arrastar pra baixo fecha (igual a tocar
  // fora) e, com a folha aberta, puxar não recarrega a página. Só muda a posição na tela; nada grava.
  useEffect(() => {
    const folha = folhaRef.current?.firstElementChild;
    if (!folhaAberta || !folha) return undefined;
    const raiz = document.documentElement;
    const antes = raiz.style.overscrollBehaviorY;
    raiz.style.overscrollBehaviorY = "contain";
    let y0 = null, dy = 0, t0 = 0, arrastando = false, saida = 0;
    // começou em cima de uma lista que já foi rolada: é rolagem, não é fechar
    const rolada = (alvo) => { for (let e = alvo; e && e !== folha; e = e.parentElement) if (e.scrollTop > 0) return true; return false; };
    const ini = (e) => {
      if (e.touches.length !== 1 || rolada(e.target)) { y0 = null; return; }
      y0 = e.touches[0].clientY; dy = 0; t0 = Date.now(); arrastando = false;
    };
    const mov = (e) => {
      if (y0 === null) return;
      dy = e.touches[0].clientY - y0;
      if (!arrastando) { if (dy < 10) return; arrastando = true; folha.style.transition = "none"; }
      e.preventDefault();
      folha.style.transform = `translateY(${Math.max(0, dy)}px)`;
    };
    const fim = () => {
      if (y0 === null) return;
      y0 = null;
      if (!arrastando) return;
      const rapido = dy > 40 && dy / Math.max(1, Date.now() - t0) > 0.5;
      if (dy > 110 || rapido) {
        folha.style.transition = "transform .2s var(--o-sai)";
        folha.style.transform = "translateY(100%)";
        saida = setTimeout(() => setPainel(null), 180);
      } else {
        folha.style.transition = "transform .25s var(--o-chega)";
        folha.style.transform = "";
      }
    };
    folha.addEventListener("touchstart", ini, { passive: true });
    folha.addEventListener("touchmove", mov, { passive: false });
    folha.addEventListener("touchend", fim);
    folha.addEventListener("touchcancel", fim);
    return () => {
      raiz.style.overscrollBehaviorY = antes;
      clearTimeout(saida);
      folha.removeEventListener("touchstart", ini); folha.removeEventListener("touchmove", mov);
      folha.removeEventListener("touchend", fim); folha.removeEventListener("touchcancel", fim);
    };
  }, [folhaAberta]);

  /* ---------------- telas de estado ---------------- */

  if (nv.erroCarregar) {
    return (
      <div className="mc-wrap">
        <MCStyles />
        <SemInternet />
      </div>
    );
  }
  if (!nv.carregado || !doc) {
    return <div className="mc-wrap"><MCStyles /><Carregando texto="Abrindo suas contas…" /></div>;
  }

  const editando = painel?.modo === "editar" || painel?.modo === "valor" ? lancs.find((l) => l.id === painel.id) : null;
  const painelAberto = painel && (painel.modo === "novo" || editando);
  // tocar no valor da linha (celular): folha só com o valor; salva pelo mesmo salvarEdicao da edição inteira
  const form = painelAberto && painel.modo === "valor" ? (
    <FormValor
      key={"v" + painel.id}
      item={editando}
      cat={catPorId[editando.catId]}
      temProximas={!!(editando.serie && proximasDaSerie(lancs, editando).length)}
      onSalvar={(valorTxt, escopo, aberto) => {
        salvarEdicao(editando, {
          tipo: editando.tipo, desc: editando.desc, valorTxt, data: editando.data, catId: editando.catId,
          pago: !!editando.pago, obs: editando.obs || "", repetir: null, foraSoma: !!editando.foraSoma,
        }, escopo, { ...editando, valor: aberto.valor, tk: aberto.tk });
        setPainel(null);
      }}
      onAbrirTudo={() => setPainel({ modo: "editar", id: editando.id })}
      onFechar={() => setPainel(null)}
    />
  ) : painelAberto && (
    <FormLancamento
      key={painel.modo === "novo" ? "novo" + painel.n : painel.id}
      modo={painel.modo}
      item={editando}
      ymPadrao={ym}
      cats={cats}
      catPorId={catPorId}
      lancs={lancs}
      larga={larga}
      onFechar={() => setPainel(null)}
      onSalvarNovo={(f, deNovo) => {
        salvarNovo(f);
        setPainel(deNovo ? { modo: "novo", n: (painel.n || 0) + 1 } : null);
      }}
      onSalvarEdicao={(f, aberto) => {
        salvarEdicao(editando, f, undefined, aberto);
        setPainel(null);
      }}
      onNavegar={(outro) => setPainel({ modo: "editar", id: outro.id })}
      onCriarCategoria={criarCategoriaNaHora}
      onPagar={() => alternarPago(editando)}
      onCopiar={() => copiar(editando)}
      onProxMes={() => moverProxMes(editando)}
      onExcluir={() => pedirExcluir(editando)}
    />
  );

  const hoje = hojeISO();
  const res = tot.resultado;
  const mesHero = MESES[Number(periodo.de.slice(5, 7)) - 1].toLowerCase();
  const rotHero = periodo.tipo === "mes"
    ? (res < 0 ? `Faltam pra fechar ${mesHero}` : `Sobra em ${mesHero}`)
    : (res < 0 ? "Faltam no período" : "Sobra no período");
  const [inteiro, centavos] = fmtValor(Math.abs(res)).split(",");
  const comSinal = (n) => (n < 0 ? "−" : n > 0 ? "+" : "") + v(Math.abs(n));
  const [sInteiro, sCentavos] = fmtValor(Math.abs(somaCats ? somaCats.total : 0)).split(",");
  const olho = (
    <button className="mc-ib mc-olho" title={oculto ? "Mostrar valores" : "Esconder valores"} aria-label="Esconder valores" onClick={() => setOculto((o) => !o)}>
      {oculto ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  );
  // número grande do cartão: os algarismos rolam até o valor novo; escondido, vira bolinhas
  const numeroHero = (sinal, int, cent) => (
    <div className={"mc-hero-num mc-vl" + (!oculto && int.length >= (larga ? 7 : 6) ? " longo" : "")} key={oculto ? "o" : "v"}>
      <span className="mc-hero-rs">{oculto ? "" : sinal}R$</span>
      <NumeroRola texto={oculto ? "••••" : int} className="mc-hero-int" />
      {!oculto && <NumeroRola texto={"," + cent} className="mc-hero-cent" />}
    </div>
  );
  const pil = (icone, txt) => <span className="mc-heroi3-pil">{icone}{txt}</span>;
  const hero = larga ? (
    // Mac (proposta de dezembro): o mesmo cartão do celular, mais largo, com o porquinho grande à direita.
    // Com categorias no filtro, mostra a soma delas (pago e a pagar), como antes.
    <section ref={setCartaoEl} className={"mc-heroi3 mc-heroi-mac mc-encolhe" + (somaCats ? "" : res < 0 ? " mc-hero-falta" : res > 0 ? " mc-hero-sobra" : "")} aria-label="Resumo do período">
      <Pisca />
      <Enfeite />
      <span className="mc-heroi3-bola" aria-hidden="true" />
      <span className="mc-heroi3-sombra" aria-hidden="true" />
      {moedaCaindo > 0 && <span key={"m" + moedaCaindo} className="mc-moeda3d" aria-hidden="true" />}
      <Porquinho className="o-porco3d mc-porco3d" pulo={festa} moeda={moedaCaindo} humor={humorDoMes({ saldo: res, festejando })} />
      <div className="mc-heroi3-txt">
        <div className="mc-hero-topo2"><span className="mc-hero-rot">{somaCats ? rotSoma : rotHero}</span>{olho}</div>
        {somaCats
          ? numeroHero(somaCats.total < 0 ? "−" : "", sInteiro, sCentavos)
          : numeroHero(res < 0 ? "−" : res > 0 ? "+" : "", inteiro, centavos)}
        <div className="mc-heroi-pils mc-vl" key={oculto ? "po" : "pv"}>
          {somaCats ? (
            <>
              {pil(null, `Pago ${comSinal(somaCats.pago)}`)}
              {pil(<Relogio size={16} />, `A pagar ${comSinal(somaCats.apagar)}`)}
            </>
          ) : (
            <>
              {pil(<Sobe size={16} />, `Entrou ${v(tot.entradas)}`)}
              {pil(null, `Saiu ${v(tot.saidas)}`)}
              {pil(<Relogio size={16} />, `A pagar ${v(aPagar)}${nAPagar > 0 ? ` · ${nAPagar} ${nAPagar === 1 ? "conta" : "contas"}` : ""}`)}
            </>
          )}
        </div>
      </div>
    </section>
  ) : (
    // celular (proposta de dezembro): cartão mais baixo, porquinho 3D saindo do cartão; as luzinhas ficam atrás dele
    <section ref={setCartaoEl} className={"mc-heroi3 mc-encolhe" + (res < 0 ? " mc-hero-falta" : res > 0 ? " mc-hero-sobra" : "")} aria-label="Resumo do período">
      <Pisca />
      <Enfeite />
      <span className="mc-heroi3-bola" aria-hidden="true" />
      <span className="mc-heroi3-sombra" aria-hidden="true" />
      {moedaCaindo > 0 && <span key={"m" + moedaCaindo} className="mc-moeda3d" aria-hidden="true" />}
      <Porquinho className="o-porco3d mc-porco3d" pulo={festa} moeda={moedaCaindo} humor={humorDoMes({ saldo: res, festejando })} />
      <div className="mc-heroi3-txt">
        <div className="mc-hero-topo2"><span className="mc-hero-rot">{rotHero}</span>{olho}</div>
        {numeroHero(res < 0 ? "−" : res > 0 ? "+" : "", inteiro, centavos)}
        <div className="mc-heroi3-linha mc-vl" key={oculto ? "lo" : "lv"}><span>Entrou {v(tot.entradas)}</span> <span>· Saiu {v(tot.saidas)}</span></div>
        <span className="mc-heroi3-pil mc-vl" key={oculto ? "po" : "pv"}>
          <Relogio size={16} /> A pagar {v(aPagar)}{nAPagar > 0 && ` · ${nAPagar} ${nAPagar === 1 ? "conta" : "contas"}`}
        </span>
      </div>
    </section>
  );

  // cartão "Para onde foi" (coluna da direita, só no Mac)
  const nomeCat = (id) => catPorId[id]?.nome || "Sem categoria";
  const maiorSaida = ondeFoi.maiores.length ? ondeFoi.maiores[0].total : 0;
  const linhaOnde = (chave, ids, rotulo, total, icone, resto, cor, ordem = 0) => {
    const on = filtroEh(ids);
    const pct = Math.max(2, Math.min(100, maiorSaida ? (total / maiorSaida) * 100 : 0));
    return (
      <button key={chave} className={"mc-onde-cat" + (on ? " on" : "") + (resto ? " resto" : "")} aria-pressed={on}
        title={on ? "Tirar o filtro" : `Mostrar só ${rotulo} na lista`} onClick={() => filtrarPorCats(ids)}>
        {icone}
        <span className="mc-onde-nome">{rotulo}</span>
        <span className="mc-onde-val mc-vl" key={oculto ? "o" : "v"}>{v(total)}</span>
        {!resto && (
          <span className="mc-onde-barra" aria-hidden="true">
            <i style={{ "--cat": cor, transform: `translateX(${(pct - 100).toFixed(2)}%)`, animationDelay: `${120 + ordem * 60}ms` }} />
          </span>
        )}
      </button>
    );
  };
  const paraOndeFoi = larga && (
    <section className="mc-onde" aria-label="Para onde foi">
      <div className="mc-onde-topo">
        <h2>Para onde foi</h2>
        {ondeFoi.maiores.length > 0 && <span>toque pra filtrar</span>}
      </div>
      {ondeFoi.maiores.length === 0 && <div className="mc-onde-vazio">Nada saiu neste período</div>}
      {ondeFoi.maiores.map((x, i) => linhaOnde(String(x.catId), [x.catId], nomeCat(x.catId), x.total, <CatIcone cat={catPorId[x.catId]} size={36} />, false, catPorId[x.catId]?.cor || "#8C959B", i))}
      {ondeFoi.outras && linhaOnde("outras", ondeFoi.outras.catIds, `Outras ${ondeFoi.outras.catIds.length} categorias`, ondeFoi.outras.total, null, true)}
    </section>
  );

  const idsVisiveis = visiveis.map((l) => l.id);
  const alternarSel = (id) => setSel((o) => {
    const n = new Set(o);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });
  const sairSelecao = () => { setSelecionando(false); setSel(new Set()); };

  // soma do que está marcado: só pra ver, não grava nada (mesmos itens que as ações em vários usam)
  // (conta simples, sem hook: estamos depois do return antecipado do carregamento)
  const somaSel = selecionando && sel.size ? somaMarcados(lancs.filter((l) => sel.has(l.id))) : null;
  const blocoSomaSel = (() => {
    if (!somaSel || !somaSel.n) return <div className="mc-sel-vazio">Toque nas contas pra somar</div>;
    const r = somaSel.resultado;
    const [sInt, sCent] = fmtValor(Math.abs(r)).split(",");
    const sub = [];
    if (somaSel.entradas && somaSel.saidas) sub.push(`saídas −${v(somaSel.saidas)} · entradas +${v(somaSel.entradas)}`);
    else if (!somaSel.entradas && somaSel.apagar === somaSel.n) sub.push(somaSel.n === 1 ? "a pagar" : "todas a pagar");
    if (somaSel.fora) sub.push(`inclui ${somaSel.fora} fora da soma`);
    return (
      <div className="mc-sel-soma">
        <span className="mc-sel-soma-txt">
          <span className="mc-sel-soma-rot">{somaSel.n === 1 ? "Soma do marcado" : `Soma dos ${somaSel.n} marcados`}</span>
          {sub.length > 0 && <span className="mc-sel-soma-sub">{sub.join(" · ")}</span>}
        </span>
        <span className="mc-sel-soma-num mc-vl" key={oculto ? "o" : "v"}>
          <span className="mc-sel-soma-rs">{oculto ? "" : r < 0 ? "−" : r > 0 ? "+" : ""}R$</span>
          <span className="mc-sel-soma-val">
            <NumeroRola texto={oculto ? "••••" : sInt} />
            {!oculto && <NumeroRola texto={"," + sCent} className="mc-sel-soma-cent" />}
          </span>
        </span>
      </div>
    );
  })();

  // ações em vários de uma vez: só nos marcados, sem mexer nos outros meses
  const acaoSel = (tipo, catId) => {
    const alvo = lancs.filter((l) => sel.has(l.id));
    if (!alvo.length) return;
    let depois;
    if (tipo === "excluir") depois = [];
    else if (tipo === "pagar") {
      const todosPagos = alvo.every((l) => l.pago);
      depois = alvo.map((l) => ({ ...l, pago: !todosPagos }));
    } else if (tipo === "categoria") depois = alvo.map((l) => ({ ...l, catId }));
    else depois = alvo.map((l) => proxMes(l));
    trocar(alvo, depois);
    const n = alvo.length;
    const txt = { excluir: `apagou ${n} lançamentos`, pagar: depois[0]?.pago ? `marcou ${n} como pagos` : `desmarcou o pago de ${n}`,
      categoria: `mudou a categoria de ${n} lançamentos`, prox: `passou ${n} lançamentos pro mês seguinte` }[tipo];
    registrarLanc(tipo === "excluir" ? "apagou" : "mudou", `Você ${txt}`, alvo, depois);
    mostrarToast(`Pronto: ${txt}`, () => {
      trocar(depois, alvo);
      registrarLanc("desfez", `Você desfez: ${txt}`, depois, alvo);
    });
    sairSelecao();
  };


  const linha = (l, comData) => {
    const c = catPorId[l.catId];
    const sele = sel.has(l.id);
    const tk = doTakeOne.get(l.id);
    const avisoTk = tk ? textoAviso(tk, v) : "";
    const aoTocar = () => (selecionando ? alternarSel(l.id) : setPainel({ modo: "editar", id: l.id }));
    // o valor vira um botão próprio, separado da linha: um toque troca só o valor (no Selecionar fica dentro dela)
    const valorSolto = !selecionando;
    const valor = (
      <span className={"mc-val mc-vl" + (l.tipo === "receita" ? " mc-pos" : "")} key={oculto ? "o" : "v"}>
        {l.tipo === "receita" ? "+" : "−"}{v(l.valor)}
      </span>
    );
    return (
      <div key={l.id}
        className={"mc-linha" + (l.pago ? " pago" : "") + (l.foraSoma ? " fora" : "") + (editando && editando.id === l.id ? " sel" : "") + (sele ? " marcada" : "") + (novoId === l.id ? " o-nova" : "") + (avisoTk ? " com-aviso" : "")}
        onAnimationEnd={novoId === l.id ? (e) => { if (e.target === e.currentTarget) setNovoId(null); } : undefined}>
        {selecionando && (
          <button className={"mc-caixa" + (sele ? " on" : "")} aria-label={sele ? "Desmarcar" : "Marcar"} aria-pressed={sele} onClick={() => alternarSel(l.id)}>
            {sele && <Check size={16} strokeWidth={3.2} />}
          </button>
        )}
        <button className="mc-linha-bt" onClick={aoTocar}>
          <CatIcone cat={c} size={larga ? 38 : 42} />
          <span className="mc-nm">
            <span className="mc-t">{l.desc}</span>
            <span className="mc-s">
              <span className="mc-s-txt">
                {comData ? `${l.data.split("-").reverse().join("/")} · ` : ""}{c ? c.nome : "Sem categoria"}
                {l.serie?.tipo === "fixo" && " · todo mês"}
                {l.serie?.tipo === "parcela" && ` · ${l.serie.n} de ${l.serie.total}`}
              </span>
              {l.foraSoma && <span className="mc-fora-tag"><EyeOff size={11} /> fora da soma</span>}
              {larga && tk?.veio && <VeioDoTakeOne />}
            </span>
            {!larga && tk?.veio && <VeioDoTakeOne />}
          </span>
          {l.obs && (
            <span className="mc-icones">
              <BalaoObs
                texto={l.obs}
                aberto={obsAberta === l.id}
                onAlternar={() => setObsAberta((o) => (o === l.id ? null : l.id))}
              />
            </span>
          )}
          {valorSolto ? null : valor}
        </button>
        {valorSolto && (
          <button className="mc-val-bt" aria-label={`Trocar o valor de ${l.desc}`} onClick={() => setPainel({ modo: "valor", id: l.id })}>{valor}</button>
        )}
        {!selecionando && (
          <button
            className="mc-moeda-bt"
            aria-label={l.pago ? (l.tipo === "receita" ? "Recebido" : "Pago") : (l.tipo === "receita" ? "Marcar como recebido" : "Marcar como pago")}
            aria-pressed={l.pago}
            onClick={() => alternarPago(l)}
          >
            <Selo pago={!!l.pago} size={larga ? 26 : 28} />
          </button>
        )}
        {avisoTk && <div className="mc-tk-aviso"><span>{avisoTk}</span></div>}
      </div>
    );
  };

  const abrirBusca = () => {
    setBusca("");
    requestAnimationFrame(() => buscaRef.current?.focus());
  };

  const nomeOpcaoPeriodo = (tipo) => nomePeriodo(periodoCom(tipo));

  return (
    <div className={"mc-wrap mc-pagina" + (larga ? " mc-larga" : "") + (selecionando ? " mc-selecionando" : "")}>
      <MCStyles />

      {/* topo numa linha só. Celular: porquinho, mês, busca e Configurações. Mac: título, quantos, mês, busca e Lançar */}
      <header className={"mc-cab" + (busca !== null ? " buscando" : "")}>
        {larga ? (
          <div className="mc-cab-esq">
            <h1 className="mc-cab-tit">Minhas contas</h1>
          </div>
        ) : (
          <span className="mc-cab-logo"><LogoTexto /></span>
        )}
        <div className="mc-periodo">
          <button className="mc-ib" aria-label="Período anterior" onClick={() => setPeriodo(andarPeriodo(periodo, -1))}><ChevronLeft size={18} /></button>
          <div className="mc-per-centro">
            <button className={"mc-per-bt" + (menuPeriodo ? " on" : "")} aria-expanded={menuPeriodo} onClick={() => setMenuPeriodo((o) => !o)}
              aria-label={`${nomePeriodo(periodo)}, ${doMesTodos.length} ${doMesTodos.length === 1 ? "lançamento" : "lançamentos"}`}>
              <span className="mc-per-nome">{!larga && periodo.tipo === "mes" && periodo.de.startsWith(String(new Date().getFullYear())) ? mesHero : nomePeriodo(periodo)}</span>
              {!larga && <span className="mc-per-n">· {doMesTodos.length}</span>}
              <ChevronDown size={14} strokeWidth={2.6} />
            </button>
          </div>
          <button className="mc-ib" aria-label="Próximo período" onClick={() => setPeriodo(andarPeriodo(periodo, 1))}><ChevronRight size={18} /></button>
          {menuPeriodo && (
            <>
              <div className="mc-menu-fundo" onClick={() => setMenuPeriodo(false)} />
              <div className="mc-menu" role="menu">
                {[["dia", "Hoje"], ["semana", "Esta semana"], ["mes", "Este mês"]].map(([k, t]) => (
                  <button key={k} role="menuitem" className={periodo.tipo === k && dentroDo(periodo, hoje) ? "on" : ""}
                    onClick={() => { setPeriodo(periodoCom(k)); setMenuPeriodo(false); }}>
                    {t}<span>{nomeOpcaoPeriodo(k)}</span>
                  </button>
                ))}
                <button role="menuitem" className={periodo.tipo === "intervalo" ? "on" : ""} onClick={() => { setMenuPeriodo(false); setEscolhendoIntervalo(true); }}>
                  Escolher período<span>De / Até</span>
                </button>
              </div>
            </>
          )}
        </div>
        {!selecionando && (
          <div className="mc-fbusca">
            {/* Mac: o campo fica sempre à vista (clicar já começa a busca) */}
            {larga && <Search size={19} className="mc-fbusca-lupa" />}
            <input
              ref={buscaRef}
              value={busca ?? ""}
              tabIndex={busca === null && !larga ? -1 : 0}
              placeholder={larga ? "Buscar em todos os meses" : "Buscar por descrição"}
              aria-label="Buscar em todos os meses"
              onFocus={larga ? () => { if (busca === null) setBusca(""); } : undefined}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setBusca(null)}
              onBlur={() => { if (!(busca || "").trim()) setBusca(null); }}
            />
            {busca === null ? (
              !larga && <button className="mc-fbusca-bt" aria-label="Buscar" title="Buscar" onClick={abrirBusca}><Search size={19} /></button>
            ) : (
              <button className="mc-fbusca-bt" aria-label="Fechar busca" title="Fechar busca" onMouseDown={(e) => e.preventDefault()} onClick={() => setBusca(null)}><X size={19} /></button>
            )}
          </div>
        )}
        {!larga && (
          <button className="mc-ib" title="Configurações" aria-label="Configurações" onClick={() => window.dispatchEvent(new Event("oink-config"))}><Settings size={19} /></button>
        )}
        {larga && (
          <button className="mc-btn-rosa" onClick={() => setPainel({ modo: "novo", n: Date.now() })}><Plus size={19} strokeWidth={2.6} /> Lançar</button>
        )}
      </header>

      <div className="mc-corpo">
        <section className="mc-lista-card">
          {/* o cartão verde mora aqui dentro pra ficar preso no alto enquanto a lista rola (e os filtros logo embaixo dele) */}
          {hero}
          <div className="mc-fbar">
            {selecionando ? (
              <div className="mc-chips mc-fpill">
                <span className="mc-sel-conta">{sel.size} {sel.size === 1 ? "selecionado" : "selecionados"}</span>
                <button className="mc-chip mc-chip-todos" onClick={() => setSel(sel.size === idsVisiveis.length && sel.size ? new Set() : new Set(idsVisiveis))}>
                  {sel.size === idsVisiveis.length && sel.size ? "Nenhum" : "Todos"}
                </button>
              </div>
            ) : (
              <div className="mc-chips mc-fpill" ref={filtrosRef}>
                <div className="mc-pilula" data-pilula style={pilulaFiltros} />
                {[["todas", "Todas"], ["apagar", "A pagar"], ["pagas", "Pagas"], ["receitas", "Receitas"]].map(([k, t]) => (
                  <button key={k} data-f={k} className={"mc-chip" + (estado === k && busca === null ? " on" : "")} data-on={estado === k && busca === null ? "1" : undefined} onClick={() => { setBusca(null); setEstado(k); }}>{t}</button>
                ))}
              </div>
            )}
            <div className="mc-fbar-fim">
              {selecionando ? (
                <button className="mc-fred txt on" onClick={sairSelecao}><X size={16} /><span className="mc-fred-txt">Cancelar</span></button>
              ) : (
                <>
                  <button className={"mc-fred" + (catsEscolhidas.length ? " on" : "")} title="Filtrar por categoria" onClick={abrirFiltroCat}>
                    <Filtro size={18} /><span className="mc-fred-txt">Categoria</span>
                    {catsEscolhidas.length > 0 && <span className="mc-fred-n" aria-label={`${catsEscolhidas.length} no filtro`}>{catsEscolhidas.length}</span>}
                  </button>
                  <button className="mc-fred" title="Selecionar vários" onClick={() => { setBusca(null); setSelecionando(true); }}>
                    <CheckSquare size={18} /><span className="mc-fred-txt">Selecionar</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* categorias escolhidas no filtro: tocar no nome muda, tocar no X tira */}
          {!selecionando && catsEscolhidas.length > 0 && (
            <div className="mc-fcats">
              {catsEscolhidas.length === 1 ? (
                <span className="mc-chip-cat">
                  <button className="mc-chip-cat-nome" title="Mudar as categorias do filtro" onClick={abrirFiltroCat}><CatIcone cat={catsEscolhidas[0]} size={28} /> {catsEscolhidas[0].nome}</button>
                  <button className="mc-chip-cat-x" aria-label={`Tirar ${catsEscolhidas[0].nome} do filtro`} onClick={() => setCatsFiltro(new Set())}><X size={15} /></button>
                </span>
              ) : (
                <span className="mc-chip-cat">
                  <button className="mc-chip-cat-nome" title="Mudar as categorias do filtro" onClick={abrirFiltroCat}>
                    <span className="mc-pilhas">{catsEscolhidas.slice(0, 3).map((c) => <CatIcone key={String(c.id)} cat={c} size={28} />)}</span>
                    {catsEscolhidas.length} categorias
                  </button>
                  <button className="mc-chip-cat-x" aria-label="Limpar o filtro de categorias" onClick={() => setCatsFiltro(new Set())}><X size={15} /></button>
                </span>
              )}
            </div>
          )}

          {selecionando && <div className="mc-sel-aviso">Só no período que está na tela: nada muda nos outros meses.</div>}

          {busca !== null && busca.trim() ? (
            <div className="mc-lista-anim">
              {busca.trim() && (
                <div className="mc-sel-aviso">
                  {resultadosBusca.total === 0 ? "Nada encontrado." : `Achei ${resultadosBusca.total} em todos os meses · sem ligar pra acento`}
                </div>
              )}
              {resultadosBusca.grupos.map((g) => (
                <div key={g.ym}>
                  <div className="mc-dia"><span>{nomeMes(g.ym)}</span><span>{g.itens.length}</span></div>
                  <div className="mc-dia-card">{g.itens.map((l) => linha(l, true))}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mc-lista-anim" key={periodo.tipo + periodo.de}>
              {somaCats && !larga && visiveis.length > 0 && (
                <div className="mc-soma-cats">
                  <span>{rotSoma}</span>
                  <b className="mc-vl" key={oculto ? "o" : "v"}>{oculto ? "R$ ••••" : `R$ ${comSinal(somaCats.total)}`}</b>
                </div>
              )}
              {filtrando && !somaCats && visiveis.length > 0 && (
                <div className="mc-filtro-tot">
                  Neste filtro: <b>{totFiltro.saidas ? `−${v(totFiltro.saidas)}` : ""}{totFiltro.saidas && totFiltro.entradas ? " · " : ""}{totFiltro.entradas ? `+${v(totFiltro.entradas)}` : ""}</b>
                </div>
              )}
              {grupos.length === 0 && (
                <div className="mc-vazio">
                  {doMesTodos.length === 0
                    ? <>Nada lançado em {nomePeriodo(periodo)}.<br />Toque no <b>+</b> pra lançar.</>
                    : <>Nenhum lançamento neste filtro.</>}
                </div>
              )}
              {grupos.map((g) => {
                const tg = totais(g.itens);
                return (
                  <div key={g.data}>
                    <div className={"mc-dia" + (g.data === hoje ? " mc-dia-hoje" : "")}>
                      <span>{g.data === hoje ? "Hoje · " : ""}{nomeDia(g.data)}</span>
                      <span className="mc-vl" key={oculto ? "o" : "v"}>{tg.resultado < 0 ? "−" : "+"}{v(Math.abs(tg.resultado))}</span>
                    </div>
                    <div className="mc-dia-card">{g.itens.map((l) => linha(l, false))}</div>
                  </div>
                );
              })}
              {(() => {
                // lembrete no fim da lista: o que está fora da soma continua existindo
                const fora = visiveis.filter((l) => l.foraSoma);
                if (!fora.length) return null;
                const soma = fora.reduce((t, l) => t + Math.round(l.valor * 100), 0) / 100;
                return (
                  <div className="mc-fora-roda">
                    <EyeOff size={16} />
                    <span>{fora.length === 1 ? "1 conta fora da soma" : `${fora.length} contas fora da soma`}</span>
                    <b>{v(soma)}</b>
                  </div>
                );
              })()}
            </div>
          )}

          {selecionando && (
            <div className={"mc-sel-barra" + (larga ? "" : " fixa")}>
              {blocoSomaSel}
              <div className="mc-sel-bts">
                <button disabled={!sel.size} onClick={() => acaoSel("pagar")}><Selo pago size={22} /> Pagar</button>
                <button disabled={!sel.size} onClick={() => setEscolhendoCatSel(true)}><Tags size={18} /> Categoria</button>
                <button disabled={!sel.size} onClick={() => acaoSel("prox")}><ArrowRight size={18} /> Próx. mês</button>
                <button disabled={!sel.size} className="mc-perigo" onClick={() => acaoSel("excluir")}><Trash2 size={18} /> Excluir</button>
              </div>
            </div>
          )}
        </section>

        {larga && (
          <aside className="mc-lado">
            {/* com um lançamento aberto, o painel dele fica no lugar do "Para onde foi" */}
            {form || (
              <>
                {paraOndeFoi}
                <div className="mc-lado-dica">Clique num lançamento pra ver, mudar ou apagar; no valor, troca só o valor.</div>
              </>
            )}
          </aside>
        )}
      </div>

      {!larga && form && <div className="mc-folha-fundo" ref={folhaRef} onClick={() => setPainel(null)}><div className="mc-folha" onClick={(e) => e.stopPropagation()}>{form}</div></div>}

      {escolhendoIntervalo && (
        <EscolherIntervalo
          inicial={periodo}
          onEscolher={(de, ate) => { setPeriodo({ tipo: "intervalo", de, ate }); setEscolhendoIntervalo(false); }}
          onFechar={() => setEscolhendoIntervalo(false)}
        />
      )}

      {escolhendoFiltro && (
        <EscolherCategoria
          cats={cats.filter((c) => !c.arquivada)}
          titulo="Filtrar por categoria"
          multi
          escolhidas={catsFiltro}
          onAplicar={(ids) => { setCatsFiltro(new Set(ids)); setEscolhendoFiltro(false); }}
          onFechar={() => setEscolhendoFiltro(false)}
        />
      )}
      {escolhendoCatSel && (
        <EscolherCategoria
          cats={cats.filter((c) => !c.arquivada)}
          titulo={`Categoria dos ${sel.size} selecionados`}
          onEscolher={(c) => { setEscolhendoCatSel(false); acaoSel("categoria", c.id); }}
          onFechar={() => setEscolhendoCatSel(false)}
        />
      )}

      {perguntaSoma && (
        <Dialogo
          icone={<EyeOff size={24} />}
          titulo={perguntaSoma.foraSoma ? "Tirar dos próximos também?" : "Voltar a contar nos próximos?"}
          texto={`${perguntaSoma.desc} ${perguntaSoma.serie?.tipo === "parcela" ? "é parcelado" : "se repete todo mês"}. Quer ${perguntaSoma.foraSoma ? "deixar fora da soma" : "voltar a contar na soma"} também nos próximos (${proximasDaSerie(lancs, perguntaSoma).length})?`}
          botoes={[
            { txt: "Só este mês", onClick: () => setPerguntaSoma(null) },
            { txt: `Este e os próximos (${proximasDaSerie(lancs, perguntaSoma).length + 1})`, principal: true, onClick: () => { somaProximas(perguntaSoma); setPerguntaSoma(null); } },
          ]}
          onFechar={() => setPerguntaSoma(null)}
        />
      )}
      {perguntaProximas && (
        <Dialogo
          icone={<Repeat size={24} />}
          titulo="Alteração salva!"
          texto={`Este lançamento ${perguntaProximas.serie?.tipo === "parcela" ? "é parcelado" : "se repete todo mês"}. Quer aplicar a mesma mudança nos próximos (${proximasDaSerie(lancs, perguntaProximas).length})?`}
          botoes={[
            { txt: "Não, apenas este", vermelho: true, onClick: () => setPerguntaProximas(null) },
            { txt: "Sim, atualizar próximos", principal: true, onClick: () => { aplicarProximas(perguntaProximas); setPerguntaProximas(null); } },
          ]}
          onFechar={() => setPerguntaProximas(null)}
        />
      )}

      {perguntaExcluir && (
        <Dialogo
          icone={<Trash2 size={24} />}
          perigo
          titulo={`Apagar ${perguntaExcluir.desc}?`}
          texto={`Este lançamento ${perguntaExcluir.serie?.tipo === "parcela" ? "é parcelado" : "se repete todo mês"}. O que você quer apagar?`}
          botoes={[
            { txt: "Só este", onClick: () => { excluir(perguntaExcluir, "esta"); setPerguntaExcluir(null); } },
            { txt: `Este e os próximos (${proximasDaSerie(lancs, perguntaExcluir).length + 1})`, perigo: true, onClick: () => { excluir(perguntaExcluir, "proximas"); setPerguntaExcluir(null); } },
            { txt: "Cancelar", fraco: true, onClick: () => setPerguntaExcluir(null) },
          ]}
          onFechar={() => setPerguntaExcluir(null)}
        />
      )}

      {tela === "categorias" && (
        <TelaCategorias cats={cats} lancs={lancs} onSalvar={salvarCategoria} onExcluir={excluirCategoria} onArquivarVarias={arquivarVarias} onFechar={fecharTela} />
      )}
      {tela === "atividades" && (
        <TelaAtividades chave={chave} catPorId={catPorId} oculto={oculto} onVoltar={voltarComoEstava} onFechar={fecharTela} />
      )}

      {nv.conflito && (
        <div className="mc-aviso mc-aviso-conf" role="alert">
          <span><b>Este aparelho estava com uma versão antiga</b> — as contas foram mudadas em outro aparelho.
            Carreguei a versão mais nova. O que foi feito aqui ({nv.conflito.quando}) ficou guardado à parte, nada foi perdido.</span>
          <button onClick={nv.fecharConflito}>Entendi</button>
        </div>
      )}
      {nv.erroSalvar && (
        <div className="mc-aviso mc-aviso-erro" role="alert"><span className="mc-ponto" /> Erro ao salvar · tentando de novo…</div>
      )}
      {toast && (
        <div className="mc-toast" key={toast.id}>
          <span>{toast.msg}</span>
          {toast.desfazer && <button onClick={() => { toast.desfazer(); setToast(null); }}>Desfazer</button>}
          {toast.desfazer && <span className="mc-toast-tempo" aria-hidden="true" />}
        </div>
      )}
    </div>
  );
}

// Marca de pago. A pagar = aro tracejado; pago = bolinha lima com o visto.
// As duas partes ficam sempre no desenho: é a classe "pago" que faz a bolinha crescer e o visto se desenhar.
function Selo({ pago, size = 28 }) {
  return (
    <svg className={"mc-selo" + (pago ? " pago" : "")} viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
      <circle className="sa" cx="14" cy="14" r="11.5" strokeWidth="1.6" strokeDasharray="3.2 3.6" strokeLinecap="round" />
      <circle className="sb" cx="14" cy="14" r="13" />
      <path className="sc" d="M8.6 14.4l3.6 3.6 7.2-7.6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Calendário no estilo Oink (no lugar do calendário cinza do sistema)
const SEMANA_CURTA = ["D", "S", "T", "Q", "Q", "S", "S"];
export function CampoData({ value, onChange, rotulo = "Data", texto, className = "" }) {
  const [aberto, setAberto] = useState(false);
  const [ym, setYmCal] = useState((value || hojeISO()).slice(0, 7));
  useEffect(() => { if (aberto) setYmCal((value || hojeISO()).slice(0, 7)); }, [aberto]);
  const [a, m] = ym.split("-").map(Number);
  const primeiro = new Date(a, m - 1, 1).getDay();
  const total = new Date(a, m, 0).getDate();
  const hoje = hojeISO();
  const dias = [];
  for (let i = 0; i < primeiro; i++) dias.push(null);
  for (let d = 1; d <= total; d++) dias.push(`${ym}-${p2(d)}`);
  const escolher = (iso) => { onChange(iso); setAberto(false); };
  const txt = value ? value.split("-").reverse().join("/") : "Escolher";
  return (
    <div className="mc-data">
      <button type="button" className={"mc-inp mc-data-bt " + className} aria-label={`${rotulo}: ${txt}`} aria-expanded={aberto} onClick={() => setAberto((o) => !o)}>
        <span>{texto || txt}</span>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
      </button>
      {aberto && (
        <>
          <div className="mc-menu-fundo" onClick={() => setAberto(false)} />
          <div className="mc-cal" role="dialog" aria-label={rotulo}>
            <div className="mc-cal-topo">
              <button type="button" aria-label="Mês anterior" onClick={() => setYmCal(somaYm(ym, -1))}><ChevronLeft size={18} /></button>
              <b>{MESES[m - 1]} {a}</b>
              <button type="button" aria-label="Próximo mês" onClick={() => setYmCal(somaYm(ym, 1))}><ChevronRight size={18} /></button>
            </div>
            <div className="mc-cal-grade">
              {SEMANA_CURTA.map((d, i) => <span key={i} className="mc-cal-sem">{d}</span>)}
              {dias.map((iso, i) => iso ? (
                <button type="button" key={iso} className={"mc-cal-dia" + (iso === value ? " on" : "") + (iso === hoje ? " hoje" : "")} onClick={() => escolher(iso)}>
                  {Number(iso.slice(8))}
                </button>
              ) : <span key={"v" + i} />)}
            </div>
            <button type="button" className="mc-cal-hoje" onClick={() => escolher(hoje)}>Hoje</button>
          </div>
        </>
      )}
    </div>
  );
}

function EscolherIntervalo({ inicial, onEscolher, onFechar }) {
  const [de, setDe] = useState(inicial.de);
  const [ate, setAte] = useState(inicial.ate);
  const ok = de && ate && de <= ate;
  return (
    <div className="mc-modal-fundo" onClick={onFechar}>
      <div className="mc-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Escolher período">
        <div className="mc-form-topo">
          <div className="mc-form-tit">Escolher período</div>
          <button className="mc-ib mc-ib-plano" aria-label="Fechar" onClick={onFechar}><X size={18} /></button>
        </div>
        <div className="mc-2col">
          <div className="mc-campo"><span className="mc-rot">De</span><CampoData value={de} onChange={setDe} rotulo="Data inicial" /></div>
          <div className="mc-campo"><span className="mc-rot">Até</span><CampoData value={ate} onChange={setAte} rotulo="Data final" /></div>
        </div>
        {!ok && <div className="mc-erro">A data "até" precisa ser depois da data "de".</div>}
        <div className="mc-form-bts">
          <button className="mc-btn-p" disabled={!ok} onClick={() => onEscolher(de, ate)}><Check size={18} /> Ver esse período</button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Novo / editar lançamento                                            */
/* ------------------------------------------------------------------ */

/* ---------------- calculadora do campo Valor ----------------
   Só mexe no texto do campo (valorTxt). Nada é salvo até o Joel tocar em Salvar do lançamento. */
const OPS = ["+", "−", "×", "÷"];
function avaliarCalc(expr) {
  const toks = expr.match(/\d+(?:,\d*)?|[+−×÷]/g) || [];
  while (toks.length && OPS.includes(toks[toks.length - 1])) toks.pop(); // "50+" vale 50
  if (!toks.length) return NaN;
  const nums = [];
  const ops = [];
  for (const t of toks) {
    if (OPS.includes(t)) ops.push(t);
    else nums.push(Number(t.replace(",", ".")));
  }
  if (nums.length !== ops.length + 1) return NaN;
  // × e ÷ primeiro
  const n2 = [nums[0]];
  const o2 = [];
  for (let i = 0; i < ops.length; i++) {
    if (ops[i] === "×") n2[n2.length - 1] *= nums[i + 1];
    else if (ops[i] === "÷") n2[n2.length - 1] /= nums[i + 1];
    else { o2.push(ops[i]); n2.push(nums[i + 1]); }
  }
  let r = n2[0];
  for (let i = 0; i < o2.length; i++) r = o2[i] === "+" ? r + n2[i + 1] : r - n2[i + 1];
  return Number.isFinite(r) ? Math.round(r * 100) / 100 : NaN;
}

// a conta da calculadora (mesma lógica na calculadora do campo Valor e no teclado de valor do celular)
function useConta(inicial) {
  const ini = lerValor(inicial);
  // fresh = o 1º número digitado troca o valor que já estava (operador continua a conta a partir dele)
  // o valor que já estava vem com os dois centavos ("211,00"), pra o apagar começar pelo último 0
  const comCentavos = (n) => n.toFixed(2).replace(".", ",");
  const [st, setSt] = useState(() => (Number.isFinite(ini) && ini > 0
    ? { expr: comCentavos(ini), fresh: true }
    : { expr: "", fresh: false }));
  const expr = st.expr;
  const temOp = /[+−×÷]/.test(expr);
  const res = avaliarCalc(expr);
  const ok = Number.isFinite(res) && res > 0;
  const dig = (d) => setSt(({ expr: e, fresh }) => {
    if (fresh) return { expr: d === "," ? "0," : d === "00" ? "0" : d, fresh: false };
    const ult = e.split(/[+−×÷]/).pop();
    if (d === ",") return { expr: ult.includes(",") ? e : e + (ult === "" ? "0," : ","), fresh: false };
    const cents = ult.includes(",") ? ult.split(",")[1].length : -1; // no máximo 2 casas de centavos
    if (cents >= 2) return { expr: e, fresh: false };
    return { expr: e + (d === "00" && cents === 1 ? "0" : d), fresh: false };
  });
  const op = (o) => setSt(({ expr: e }) => ({
    expr: !e ? e : OPS.includes(e.slice(-1)) ? e.slice(0, -1) + o : e + o, fresh: false,
  }));
  const apagar = () => setSt(({ expr: e }) => ({ expr: e.slice(0, -1), fresh: false }));
  const limpar = () => setSt({ expr: "", fresh: false });
  const igual = () => { if (Number.isFinite(res)) setSt({ expr: comCentavos(res), fresh: false }); };
  return { expr, fresh: st.fresh, ini, temOp, res, ok, dig, op, apagar, limpar, igual };
}

// teclado físico (Mac ou teclado ligado no celular) para a conta; só onde não há campo de texto aberto
function useTecladoConta(acoes) {
  const ref = useRef({});
  ref.current = acoes;
  useEffect(() => {
    const tecla = (e) => {
      const k = e.key;
      const c = ref.current;
      // escrevendo num campo (descrição, observação), as teclas são do campo
      if (c.ativo === false || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || "")) return;
      const mapa = { "*": "×", "/": "÷", "-": "−", "+": "+" };
      if (/^\d$/.test(k)) c.dig(k);
      else if (k === "," || k === ".") c.dig(",");
      else if (mapa[k] && c.op) c.op(mapa[k]);
      else if (k === "Backspace") c.apagar();
      else if (k === "Enter") c.usar();
      else if (k === "Escape") c.onFechar();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", tecla, true);
    return () => window.removeEventListener("keydown", tecla, true);
  }, []);
}

// o número grande do teclado: a conta em cima (quando tem) e o valor embaixo
function ValorGrande({ conta }) {
  const { expr, fresh, ini, temOp, res } = conta;
  // enquanto digita: milhar com ponto e ",00" apagadinho até a vírgula ser digitada
  const pontos = (n) => n.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const txt = temOp ? (Number.isFinite(res) ? fmtValor(res) : "—") : fresh ? fmtValor(ini)
    : (() => { const [i, c] = (expr || "0").split(","); return pontos(String(Number(i) || 0)) + "," + (c === undefined ? "00" : c); })();
  const [int, cent] = txt.includes(",") ? [txt.slice(0, txt.indexOf(",")), txt.slice(txt.indexOf(","))] : [txt, ""];
  return (
    <div className="mc-vgrande" aria-live="polite">
      <div className="mc-vgrande-conta">{temOp ? expr.replace(/([+−×÷])/g, " $1 ") : "\u00A0"}</div>
      <div className="mc-vgrande-num"><small>R$</small><b>{int}</b>{cent && <span>{cent}</span>}</div>
    </div>
  );
}

// teclado de números do celular (1 2 3 ⌫ / 4 5 6 + / 7 8 9 − / , 0 00 =), com a conta da calculadora
function TecladoValor({ conta }) {
  const k = (txt, onClick, cls = "", rot) => (
    <button type="button" className={"mc-tk" + cls} aria-label={rot} onClick={onClick}>{txt}</button>
  );
  return (
    <div className="mc-teclado">
      {k("1", () => conta.dig("1"))}{k("2", () => conta.dig("2"))}{k("3", () => conta.dig("3"))}
      {k(<Icone nome="apagar" size={24} />, conta.apagar, " op", "Apagar")}
      {k("4", () => conta.dig("4"))}{k("5", () => conta.dig("5"))}{k("6", () => conta.dig("6"))}
      {k("+", () => conta.op("+"), " op", "Mais")}
      {k("7", () => conta.dig("7"))}{k("8", () => conta.dig("8"))}{k("9", () => conta.dig("9"))}
      {k("−", () => conta.op("−"), " op", "Menos")}
      {k(",", () => conta.dig(","), "", "Vírgula")}{k("0", () => conta.dig("0"))}{k("00", () => conta.dig("00"))}
      {k("=", conta.igual, " op", "Fazer a conta")}
    </div>
  );
}

// o valor que o teclado está mostrando agora (a conta feita, o que já estava ou o que foi digitado)
const valorDaConta = (c) => (c.temOp ? c.res : c.fresh ? c.ini : lerValor(c.expr));

// trocar só o valor de um lançamento (celular). Salva pelo MESMO caminho da edição completa.
function FormValor({ item, cat, temProximas, onSalvar, onAbrirTudo, onFechar }) {
  const [aberto] = useState(item);
  const conta = useConta(fmtValor(aberto.valor));
  const valor = valorDaConta(conta);
  const ok = Number.isFinite(valor) && valor > 0;
  const mudou = ok && cent(valor) !== cent(aberto.valor);
  // série: não escolhe nada aqui; depois de salvar vem a MESMA pergunta da edição inteira ("apenas este" / "atualizar próximos")
  const salvar = () => { if (!ok) return; if (!mudou) return onFechar(); onSalvar(fmtValor(valor), temProximas ? null : "esta", aberto); };
  useTecladoConta({ dig: conta.dig, op: conta.op, apagar: conta.apagar, usar: salvar, onFechar });
  const meta = [cat ? cat.nome : "Sem categoria",
    item.serie?.tipo === "fixo" ? `todo mês, dia ${item.data.slice(8)}` : item.serie?.tipo === "parcela" ? `${item.serie.n} de ${item.serie.total}` : null,
    `era ${fmtValor(aberto.valor)}`].filter(Boolean).join(" · ");
  return (
    <div className="mc-form mc-form-valor" role="dialog" aria-label={`Trocar o valor de ${item.desc}`}>
      <div className="mc-fv-topo">
        <CatIcone cat={cat} size={42} />
        <span className="mc-nm">
          <span className="mc-fv-tit">{item.desc}</span>
          <span className="mc-fv-meta">{meta}</span>
        </span>
        <button className="mc-ib mc-fv-abrir" aria-label="Abrir o lançamento inteiro" title="Abrir o lançamento inteiro" onClick={onAbrirTudo}><Caneta2 size={20} /></button>
        <button className="mc-ib mc-fv-fechar" aria-label="Cancelar" title="Cancelar (Esc)" onClick={onFechar}><X size={20} /></button>
      </div>
      <ValorGrande conta={conta} />
      <TecladoValor conta={conta} />
      <button className="mc-btn-p mc-fv-salvar" disabled={!ok} onClick={salvar}>
        {!ok ? "Coloque um valor" : mudou ? `Salvar ${fmtValor(valor)}` : "Salvar"}
      </button>
    </div>
  );
}

function CalcValor({ inicial, onUsar, onFechar }) {
  const { expr, temOp, res, ok, dig, op, apagar, limpar } = useConta(inicial);
  const usar = () => { if (ok) onUsar(fmtValor(res)); };
  useTecladoConta({ dig, op, apagar, usar, onFechar });
  const mostra = expr ? expr.replace(/([+−×÷])/g, " $1 ") : "";
  // vai pro body (fora do formulário), dentro de um mc-wrap pra herdar cores e tema
  return createPortal(
    <div className="mc-wrap mc-calc-portal"><div className="mc-modal-fundo mc-calc-fundo" onClick={(e) => { e.stopPropagation(); onFechar(); }}>
      <div className="mc-modal mc-calc" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Calculadora">
        <div className="mc-calc-expr">{temOp ? mostra : "\u00A0"}</div>
        <div className="mc-calc-res">{temOp ? (Number.isFinite(res) ? "= " + fmtValor(res) : "—") : (expr || "0")}</div>
        <div className="mc-calc-teclas">
          <button type="button" className="mc-calc-k limpa" onClick={limpar}>C</button>
          <button type="button" className="mc-calc-k op" onClick={() => op("÷")}>÷</button>
          <button type="button" className="mc-calc-k op" onClick={() => op("×")}>×</button>
          <button type="button" className="mc-calc-k" aria-label="Apagar" onClick={apagar}>⌫</button>
          {["7", "8", "9"].map((d) => <button type="button" key={d} className="mc-calc-k" onClick={() => dig(d)}>{d}</button>)}
          <button type="button" className="mc-calc-k op" onClick={() => op("−")}>−</button>
          {["4", "5", "6"].map((d) => <button type="button" key={d} className="mc-calc-k" onClick={() => dig(d)}>{d}</button>)}
          <button type="button" className="mc-calc-k op" onClick={() => op("+")}>+</button>
          {["1", "2", "3"].map((d) => <button type="button" key={d} className="mc-calc-k" onClick={() => dig(d)}>{d}</button>)}
          <button type="button" className="mc-calc-k cancela" onClick={onFechar}>Cancelar</button>
          <button type="button" className="mc-calc-k" onClick={() => dig("0")}>0</button>
          <button type="button" className="mc-calc-k" onClick={() => dig(",")}>,</button>
          <button type="button" className="mc-calc-k usar" disabled={!ok} onClick={usar}>
            {ok ? "Usar " + fmtValor(res) : "Usar"}
          </button>
        </div>
      </div>
    </div></div>,
    document.body
  );
}

function FormLancamento({
  modo, item, ymPadrao, cats, catPorId, lancs, larga, onFechar, onSalvarNovo, onSalvarEdicao,
  onNavegar, onPagar, onCopiar, onProxMes, onExcluir, onCriarCategoria,
}) {
  const dataPadrao = ymPadrao === ymHoje() ? hojeISO() : `${ymPadrao}-01`;
  const [aberto] = useState(item);
  const [f, setF] = useState(() => item ? {
    tipo: item.tipo, desc: item.desc, valorTxt: fmtValor(item.valor), data: item.data, catId: item.catId,
    pago: !!item.pago, obs: item.obs || "", repetir: null, parcelas: 2, modoValor: "total", foraSoma: !!item.foraSoma,
  } : {
    tipo: "despesa", desc: "", valorTxt: "", data: dataPadrao, catId: null, pago: false, obs: "",
    repetir: null, parcelas: 2, modoValor: "total",
  });
  const [verObs, setVerObs] = useState(!!item?.obs);
  const [verRepetir, setVerRepetir] = useState(false);
  const [escolhendoCat, setEscolhendoCat] = useState(false);
  const [erro, setErro] = useState("");
  const [calc, setCalc] = useState(false);
  const set = (k, val) => setF((o) => ({ ...o, [k]: val }));
  // lançar no celular começa pelo valor: teclado de números aberto, o resto embaixo (o Mac e o editar ficam como eram)
  const novoCel = modo === "novo" && !larga;
  const conta = useConta("");
  const [teclado, setTeclado] = useState(true);
  useTecladoConta({ ativo: novoCel && teclado, dig: conta.dig, op: conta.op, apagar: conta.apagar, usar: () => setTeclado(false), onFechar });
  const vConta = valorDaConta(conta);
  const valorTxt = novoCel ? (Number.isFinite(vConta) && vConta > 0 ? fmtValor(vConta) : "") : f.valorTxt;

  const cat = catPorId[f.catId];
  const valor = lerValor(valorTxt);
  const serieItens = item?.serie
    ? lancs.filter((l) => l.serie && l.serie.id === item.serie.id).sort((a, b) => (a.data < b.data ? -1 : 1))
    : [];
  const pos = item ? serieItens.findIndex((l) => l.id === item.id) : -1;

  const parcelasN = Math.max(2, Math.min(120, Number(f.parcelas) || 2));
  let aviso = "";
  if (f.repetir === "parcela" && valor > 0) {
    const cada = f.modoValor === "parcela" ? valor : Math.floor((valor * 100) / parcelasN) / 100;
    const total = f.modoValor === "parcela" ? valor * parcelasN : valor;
    const ult = somaYm(f.data.slice(0, 7), parcelasN - 1);
    const mm = (ym) => `${MESES[Number(ym.slice(5)) - 1].slice(0, 3).toLowerCase()}/${ym.slice(0, 4)}`;
    aviso = `Serão lançadas ${parcelasN} parcelas de ${fmtReais(cada)}, de ${mm(f.data.slice(0, 7))} a ${mm(ult)}. Total ${fmtReais(total)}.`;
  } else if (f.repetir === "fixo") {
    aviso = "Vai aparecer todo mês, pelos próximos 3 anos. Dá pra mudar ou parar quando quiser.";
  }

  const salvar = (deNovo) => {
    if (!(valor > 0)) return setErro("Coloque um valor maior que zero.");
    if (!f.data) return setErro("Escolha a data.");
    setErro("");
    const pronto = { ...f, valorTxt, valor, parcelas: parcelasN };
    if (modo === "novo") onSalvarNovo(pronto, deNovo);
    else onSalvarEdicao(pronto, aberto);
  };

  const catsDoTipo = cats.filter((c) => c.tipo === f.tipo && (!c.arquivada || c.id === f.catId));

  // o bloco "Repetir" só existe ao lançar ou num avulso (igual a antes); aberto mostra as opções
  const podeRepetir = modo === "novo" || !item?.serie;
  const repAberto = !!(verRepetir || f.repetir);

  const hoje = hojeISO();
  const ontem = (() => { const [a, m, d] = hoje.split("-").map(Number); return hojeISO(new Date(a, m - 1, d - 1)); })();
  let topCats = novoCel ? maisUsadas(lancs, cats, f.tipo, hoje, 7) : [];
  if (novoCel && cat && cat.tipo === f.tipo && !topCats.some((c) => c.id === cat.id)) topCats = [cat, ...topCats.slice(0, 6)];
  const sugs = novoCel ? sugestoesDesc(lancs, f.tipo, f.desc, hoje, 6) : [];
  const fechaTeclado = () => setTeclado(false);

  const blocoTipo = (
    <div className="mc-seg mc-seg-tipo">
      {[["despesa", "Despesa"], ["receita", "Receita"]].map(([k, t]) => (
        <button key={k} className={f.tipo === k ? "on " + k : ""} onClick={() => setF((o) => ({ ...o, tipo: k, catId: catPorId[o.catId]?.tipo === k ? o.catId : null }))}>{t}</button>
      ))}
    </div>
  );
  const blocoParcelas = f.repetir === "parcela" && (
    <div className="mc-rep-linha">
      <div className="mc-campo">
        <span className="mc-rot">Parcelas</span>
        <div className="mc-passo">
          <button aria-label="Menos parcelas" onClick={() => set("parcelas", Math.max(2, parcelasN - 1))}>−</button>
          <input inputMode="numeric" value={f.parcelas} onChange={(e) => set("parcelas", e.target.value.replace(/\D/g, "").slice(0, 3))} onFocus={fechaTeclado} aria-label="Número de parcelas" />
          <button aria-label="Mais parcelas" onClick={() => set("parcelas", Math.min(120, parcelasN + 1))}>+</button>
        </div>
      </div>
      <div className="mc-campo">
        <span className="mc-rot">O valor que digitei é</span>
        <div className="mc-seg">
          <button className={f.modoValor === "total" ? "on" : ""} onClick={() => set("modoValor", "total")}>O total</button>
          <button className={f.modoValor === "parcela" ? "on" : ""} onClick={() => set("modoValor", "parcela")}>De cada parcela</button>
        </div>
      </div>
    </div>
  );
  const outroDia = f.data !== hoje && f.data !== ontem;
  const miolCel = novoCel && (
    <>
      {blocoTipo}
      <button type="button" className={"mc-lv-valor" + (teclado ? " on" : "")} aria-expanded={teclado}
        aria-label={`Valor: ${valorTxt || "0,00"}. ${teclado ? "Fechar" : "Abrir"} o teclado`} onClick={() => setTeclado((x) => !x)}>
        {f.repetir === "parcela" && <span className="mc-lv-rot">{f.modoValor === "parcela" ? "Valor da parcela" : "Valor total"}</span>}
        <ValorGrande conta={conta} />
      </button>
      {teclado && <TecladoValor conta={conta} />}
      <label className="mc-lv-desc">
        <Pencil size={19} />
        <input value={f.desc} placeholder="O que foi?" aria-label="Descrição" enterKeyHint="done"
          onFocus={fechaTeclado} onChange={(e) => set("desc", e.target.value)} />
      </label>
      {sugs.length > 0 && (
        <div className="mc-lv-sugs" aria-label="Sugestões de descrição">
          {sugs.map((t) => <button key={t} type="button" onClick={() => { fechaTeclado(); set("desc", t); }}>{t}</button>)}
        </div>
      )}
      <div className="mc-campo">
        <span className="mc-rot">Categoria · as que você mais usa</span>
        <div className="mc-lv-cats">
          {topCats.map((c) => (
            <button key={c.id} type="button" className={"mc-lv-cat" + (f.catId === c.id ? " on" : "")} aria-pressed={f.catId === c.id}
              onClick={() => { fechaTeclado(); set("catId", f.catId === c.id ? null : c.id); }}>
              <CatIcone cat={c} size={40} /><span>{c.nome}</span>
            </button>
          ))}
          <button type="button" className="mc-lv-cat mc-lv-todas" onClick={() => { fechaTeclado(); setEscolhendoCat(true); }}>
            <span className="mc-lv-todas-ic" aria-hidden="true"><LayoutGrid size={22} /></span><span>Todas</span>
          </button>
        </div>
      </div>
      <div className="mc-lv-chips">
        <button type="button" className={"mc-lv-chip" + (f.data === hoje ? " on" : "")} aria-pressed={f.data === hoje} onClick={() => { fechaTeclado(); set("data", hoje); }}>Hoje</button>
        <button type="button" className={"mc-lv-chip" + (f.data === ontem ? " on" : "")} aria-pressed={f.data === ontem} onClick={() => { fechaTeclado(); set("data", ontem); }}>Ontem</button>
        <CampoData value={f.data} onChange={(v) => set("data", v)} rotulo={f.repetir === "parcela" ? "Data da 1ª parcela" : "Data"}
          texto={outroDia ? f.data.split("-").reverse().join("/") : "Outro dia"} className={"mc-lv-chip" + (outroDia ? " on" : "")} />
      </div>
      <div className="mc-lv-chips mc-lv-rep">
        <button type="button" className={"mc-lv-chip" + (f.repetir === "fixo" ? " on" : "")} aria-pressed={f.repetir === "fixo"}
          onClick={() => { fechaTeclado(); set("repetir", f.repetir === "fixo" ? null : "fixo"); }}><Repeat size={17} /> Repetir</button>
        <button type="button" className={"mc-lv-chip" + (f.repetir === "parcela" ? " on" : "")} aria-pressed={f.repetir === "parcela"}
          onClick={() => { fechaTeclado(); set("repetir", f.repetir === "parcela" ? null : "parcela"); }}><Icone nome="card" size={17} /> Parcelar</button>
        <label className="mc-chave mc-lv-pago">
          <span>{f.tipo === "receita" ? "Já recebi" : "Já paguei"}</span>
          <input type="checkbox" checked={f.pago} onChange={(e) => set("pago", e.target.checked)} />
          <span className="mc-chave-trilho" aria-hidden="true"><span /></span>
        </label>
      </div>
      {blocoParcelas}
      {aviso && <div className="mc-info"><Info size={17} /> <span>{aviso}</span></div>}
    </>
  );

  return (
    <div className="mc-form mc-form-lanc">
      <div className="mc-form-topo">
        <div>
          {modo === "editar" && <div className={"mc-form-tipo " + (f.tipo === "receita" ? "mc-pos" : "mc-neg")}>{f.tipo === "receita" ? "Receita" : "Despesa"}{item.serie?.tipo === "fixo" ? " · todo mês" : ""}</div>}
          <div className="mc-form-tit">{modo === "novo" ? "Novo lançamento" : item.desc}</div>
        </div>
        <button className="mc-ib mc-ib-plano" aria-label="Fechar" onClick={onFechar}><X size={18} /></button>
      </div>

      {/* o miolo rola; os botões de salvar ficam presos embaixo (mc-form-pe) */}
      <div className="mc-form-miolo">
        {item?.serie?.tipo === "parcela" && pos >= 0 && (
          <div className="mc-parc-nav">
            <button aria-label="Parcela anterior" disabled={pos <= 0} onClick={() => onNavegar(serieItens[pos - 1])}><ChevronLeft size={18} /></button>
            <span>Parcela {item.serie.n} de {item.serie.total}</span>
            <button aria-label="Próxima parcela" disabled={pos >= serieItens.length - 1} onClick={() => onNavegar(serieItens[pos + 1])}><ChevronRight size={18} /></button>
          </div>
        )}

        {miolCel}
        {!novoCel && <>
        {blocoTipo}

        <label className="mc-campo">
          <span className="mc-rot">Descrição</span>
          <input className="mc-inp" value={f.desc} placeholder="Ex.: Fatura Nubank" onChange={(e) => set("desc", e.target.value)} />
        </label>

        <div className="mc-2col">
          <label className="mc-campo">
            <span className="mc-rot">{f.repetir === "parcela" ? (f.modoValor === "parcela" ? "Valor da parcela" : "Valor total") : "Valor"}</span>
            <div className="mc-valor-wrap">
              <input className="mc-inp mc-inp-valor" inputMode="decimal" placeholder="0,00" value={f.valorTxt}
                onChange={(e) => set("valorTxt", e.target.value)} onFocus={(e) => e.target.select()} />
              <button type="button" className="mc-calc-bt" aria-label="Abrir calculadora" onClick={() => setCalc(true)}>
                <Calculator size={19} />
              </button>
            </div>
            {calc && <CalcValor inicial={f.valorTxt} onUsar={(t) => { set("valorTxt", t); setCalc(false); }} onFechar={() => setCalc(false)} />}
          </label>
          <div className="mc-campo">
            <span className="mc-rot">{f.repetir === "parcela" ? "1ª parcela" : "Data"}</span>
            <CampoData value={f.data} onChange={(v) => set("data", v)} rotulo={f.repetir === "parcela" ? "Data da 1ª parcela" : "Data"} />
          </div>
        </div>

        {podeRepetir && (
          <div className={"mc-rep" + (repAberto ? " aberta" : "")}>
            <button className={"mc-bt-op" + (repAberto ? " on" : "")} aria-pressed={repAberto} onClick={() => { setVerRepetir((x) => !x); if (!verRepetir && !f.repetir) set("repetir", "parcela"); if (verRepetir) set("repetir", null); }}>
              <span><Repeat size={18} /> Repetir</span>
              <span className="mc-chave-trilho" aria-hidden="true"><span /></span>
            </button>
            {repAberto && (
              <>
                <div className="mc-opts">
                  {[["fixo", "Todo mês (fixa)", "Remédios, DAS, plano de saúde…"], ["parcela", "Parcelado", "Aparece em cada mês como 1/10, 2/10…"]].map(([k, t, s]) => (
                    <button key={k} className={"mc-opt" + (f.repetir === k ? " on" : "")} onClick={() => set("repetir", k)}>
                      <span className="mc-dot" />
                      <span><b>{t}</b><small>{s}</small></span>
                    </button>
                  ))}
                </div>
                {blocoParcelas}
                {aviso && <div className="mc-info"><Info size={17} /> <span>{aviso}</span></div>}
              </>
            )}
          </div>
        )}

        <div className="mc-campo">
          <span className="mc-rot">Categoria</span>
          <button className="mc-inp mc-cat-bt" onClick={() => setEscolhendoCat(true)}>
            {cat ? <><CatIcone cat={cat} size={30} /><span>{cat.nome}</span></> : <span className="mc-fraco">Escolher categoria</span>}
            <ChevronDown size={17} strokeWidth={2.4} className="mc-fraco" />
          </button>
        </div>

        <label className="mc-chave">
          <span>{f.tipo === "receita" ? "Já recebi" : "Já está pago"}</span>
          <input type="checkbox" checked={f.pago} onChange={(e) => set("pago", e.target.checked)} />
          <span className="mc-chave-trilho" aria-hidden="true"><span /></span>
        </label>
        </>}

        {modo === "editar" && (
          <label className={"mc-chave" + (f.foraSoma ? " mc-chave-fora" : "")}>
            <span>Contar na soma<small>{f.foraSoma ? "Desligado: fica na lista, mas não entra nos totais" : "Entra nos totais do mês"}</small></span>
            <input type="checkbox" checked={!f.foraSoma} onChange={(e) => set("foraSoma", !e.target.checked)} />
            <span className="mc-chave-trilho" aria-hidden="true"><span /></span>
          </label>
        )}

        <div className={"mc-rep mc-rep-obs" + (verObs ? " aberta" : "")}>
          <button className={"mc-bt-op" + (verObs ? " on" : "")} aria-pressed={verObs} onClick={() => setVerObs((x) => !x)}>
            <span><MessageSquare size={18} /> Observação</span>
            <span className="mc-chave-trilho" aria-hidden="true"><span /></span>
          </button>
          {verObs && (
            <label className="mc-campo">
              <span className="mc-rot">Observação</span>
              <textarea className="mc-inp mc-area" rows={2} value={f.obs} placeholder="Algo pra lembrar…" onChange={(e) => set("obs", e.target.value)} />
            </label>
          )}
        </div>

        {modo === "editar" && (
          <div className="mc-acoes">
            <button onClick={onPagar}><span><ThumbsUp size={19} /></span>{item.pago ? (item.tipo === "receita" ? "Desmarcar" : "Despagar") : (item.tipo === "receita" ? "Recebido" : "Pagar")}</button>
            <button onClick={onCopiar}><span><Copy size={19} /></span>Copiar</button>
            <button onClick={onProxMes}><span><ArrowRight size={19} /></span>Próx. mês</button>
            <button onClick={onExcluir} className="mc-perigo"><span><Trash2 size={19} /></span>Excluir</button>
          </div>
        )}
      </div>

      <div className="mc-form-pe">
        {erro && <div className="mc-erro">{erro}</div>}
        <div className="mc-form-bts">
          {modo === "novo" && <button className="mc-btn-s" onClick={() => salvar(true)}>Salvar e lançar outra</button>}
          <button className="mc-btn-p" onClick={() => salvar(false)}><Check size={19} strokeWidth={2.6} /> {novoCel ? (valor > 0 ? `Lançar ${fmtValor(valor)}` : "Lançar") : "Salvar"}</button>
        </div>
      </div>

      {escolhendoCat && (
        <EscolherCategoria
          cats={catsDoTipo}
          titulo={f.tipo === "receita" ? "Categoria da receita" : "Categoria da despesa"}
          onEscolher={(c) => { set("catId", c.id); setEscolhendoCat(false); }}
          onCriar={onCriarCategoria ? (dados) => {
            const c = onCriarCategoria({ ...dados, tipo: f.tipo });
            set("catId", c.id);
            setEscolhendoCat(false);
          } : undefined}
          onFechar={() => setEscolhendoCat(false)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

// `multi`: dá pra marcar várias (filtro); sem ele, um toque escolhe e fecha.
function EscolherCategoria({ cats, titulo, onEscolher, onFechar, multi, escolhidas, onAplicar, onCriar }) {
  const [busca, setBusca] = useState("");
  const [criando, setCriando] = useState(null); // null | { nome }
  const [marcadas, setMarcadas] = useState(() => new Set(escolhidas || []));
  // as que já estavam no filtro ficam no topo; o grupo não muda enquanto marca, pra lista não pular
  const [noTopo] = useState(() => new Set(escolhidas || []));
  const tiraAcento = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const lista = cats
    .filter((c) => tiraAcento(c.nome).includes(tiraAcento(busca)))
    .sort((a, b) => (a.tipo === b.tipo ? a.nome.localeCompare(b.nome, "pt-BR") : a.tipo === "despesa" ? -1 : 1));
  const alternar = (id) => setMarcadas((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const item = (c) => (
    <button key={c.id} className={"mc-cat-item" + (multi && marcadas.has(c.id) ? " on" : "")}
      aria-pressed={multi ? marcadas.has(c.id) : undefined}
      onClick={() => (multi ? alternar(c.id) : onEscolher(c))}>
      <CatIcone cat={c} size={38} /><span>{c.nome}</span>
      {c.tipo === "receita" && <small className="mc-pos">receita</small>}
      {multi && <i className="mc-cat-marca">{marcadas.has(c.id) && <Check size={16} strokeWidth={3.2} />}</i>}
    </button>
  );
  if (multi) {
    const topo = lista.filter((c) => noTopo.has(c.id));
    const resto = lista.filter((c) => !noTopo.has(c.id));
    const n = marcadas.size;
    return (
      <div className="mc-modal-fundo" onClick={onFechar}>
        <div className="mc-modal mc-modal-lista" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={titulo}>
          <div className="mc-form-topo">
            <div className="mc-form-tit">{titulo}</div>
            <button className="mc-ib mc-ib-plano" aria-label="Fechar" onClick={onFechar}><X size={18} /></button>
          </div>
          <label className="mc-busca"><Search size={16} /><input value={busca} placeholder="Buscar…" onChange={(e) => setBusca(e.target.value)} /></label>
          <div className="mc-cat-lista">
            {topo.length > 0 && <div className="mc-cat-grupo">Escolhidas ({topo.length})</div>}
            {topo.map(item)}
            {topo.length > 0 && resto.length > 0 && <div className="mc-cat-grupo">Todas</div>}
            {resto.map(item)}
            {lista.length === 0 && <div className="mc-vazio">Nenhuma categoria com esse nome.</div>}
          </div>
          <div className="mc-cat-acoes">
            <button className="mc-btn-s" onClick={() => onAplicar([])}>Limpar</button>
            <button className="mc-btn-rosa" onClick={() => onAplicar([...marcadas])}>
              {n === 0 ? "Mostrar todas" : n === 1 ? "Mostrar 1 categoria" : `Mostrar ${n} categorias`}
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (criando) {
    return (
      <div className="mc-modal-fundo" onClick={onFechar}>
        <div className="mc-modal mc-modal-lista" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Nova categoria">
          <NovaCategoriaRapida nomeInicial={criando.nome} onVoltar={() => setCriando(null)} onFechar={onFechar} onCriar={onCriar} />
        </div>
      </div>
    );
  }
  const texto = busca.trim();
  const temIgual = texto && cats.some((c) => tiraAcento(c.nome).trim() === tiraAcento(texto));
  return (
    <div className="mc-modal-fundo" onClick={onFechar}>
      <div className="mc-modal mc-modal-lista" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={titulo}>
        <div className="mc-form-topo">
          <div className="mc-form-tit">{titulo}</div>
          <button className="mc-ib mc-ib-plano" aria-label="Fechar" onClick={onFechar}><X size={18} /></button>
        </div>
        <label className="mc-busca"><Search size={16} /><input value={busca} placeholder="Buscar…" onChange={(e) => setBusca(e.target.value)} /></label>
        <div className="mc-cat-lista">
          {onCriar && (!texto || !temIgual) && (
            <button className="mc-cat-item mc-cat-nova" onClick={() => setCriando({ nome: texto })}>
              <i className="mc-cat-mais" aria-hidden="true"><Plus size={20} strokeWidth={2.6} /></i>
              <span>{texto ? <>Criar “{texto}”<small className="mc-fraco">nova categoria</small></> : "Nova categoria"}</span>
              <ChevronRight size={16} strokeWidth={2.4} className="mc-fraco" />
            </button>
          )}
          {lista.map((c) => (
            <button key={c.id} className="mc-cat-item" onClick={() => onEscolher(c)}>
              <CatIcone cat={c} size={38} /><span>{c.nome}</span>
              {c.tipo === "receita" && <small className="mc-pos">receita</small>}
            </button>
          ))}
          {lista.length === 0 && <div className="mc-vazio">Nenhuma categoria com esse nome.</div>}
        </div>
      </div>
    </div>
  );
}

// Criar uma categoria sem sair do lançamento: mesmos campos da tela de Categorias.
function NovaCategoriaRapida({ nomeInicial, onVoltar, onFechar, onCriar }) {
  const [nome, setNome] = useState(nomeInicial || "");
  const [icone, setIcone] = useState("etiqueta");
  const [cor, setCor] = useState(CORES[3]);
  const [indo, setIndo] = useState(false);
  const foi = useRef(false); // trava na hora (o estado só muda no próximo desenho): dois toques rápidos criam uma só
  const criar = () => {
    if (!nome.trim() || foi.current) return;
    foi.current = true;
    setIndo(true);
    onCriar({ nome: nome.trim(), icone, cor });
  };
  return (
    <>
      <div className="mc-form-topo">
        <button className="mc-ib mc-ib-plano" aria-label="Voltar pra lista" onClick={onVoltar}><ChevronLeft size={18} /></button>
        <div className="mc-form-tit" style={{ flexGrow: 1 }}>Nova categoria</div>
        <button className="mc-ib mc-ib-plano" aria-label="Fechar" onClick={onFechar}><X size={18} /></button>
      </div>
      <div className="mc-cat-lista mc-cat-criar">
        <div className="mc-cat-prev">
          <CatIcone cat={{ icone, cor }} size={52} />
          <label className="mc-campo" style={{ flexGrow: 1 }}>
            <span className="mc-rot">Nome</span>
            <input className="mc-inp" value={nome} autoFocus={!nomeInicial} placeholder="Ex.: Farmácia" onChange={(e) => setNome(e.target.value)} />
          </label>
        </div>
        <div className="mc-campo">
          <span className="mc-rot">Desenho</span>
          <div className="mc-grade-ic">
            {Object.keys(ICONES).map((k) => (
              <button key={k} className={icone === k ? "on" : ""} style={icone === k ? { "--cat": cor } : undefined} aria-label={`Desenho ${k}`} onClick={() => setIcone(k)}>
                <Icone nome={nomeCat(k)} size={22} />
              </button>
            ))}
          </div>
        </div>
        <div className="mc-campo">
          <span className="mc-rot">Cor</span>
          <div className="mc-grade-cor">
            {CORES.map((c) => (
              <button key={c} className={cor === c ? "on" : ""} style={{ background: c }} aria-label={`Cor ${c}`} onClick={() => setCor(c)} />
            ))}
          </div>
        </div>
        <p className="mc-cat-criar-nota">Fica nas suas categorias. Depois dá pra mudar ou arquivar em Categorias.</p>
      </div>
      <button className="mc-btn-p" disabled={!nome.trim() || indo} onClick={criar}><Check size={18} /> Criar e usar</button>
    </>
  );
}

function Dialogo({ icone, titulo, texto, botoes, onFechar, perigo }) {
  return (
    <div className="mc-modal-fundo mc-dialogo-fundo" onClick={onFechar}>
      <div className="mc-modal mc-dialogo" onClick={(e) => e.stopPropagation()} role="alertdialog" aria-label={titulo}>
        <span className={"mc-dialogo-ic" + (perigo ? " perigo" : "")}>{icone}</span>
        <div className="mc-form-tit">{titulo}</div>
        <p>{texto}</p>
        {botoes.map((b) => (
          <button key={b.txt} className={b.principal ? "mc-btn-p" : b.vermelho ? "mc-btn-verm" : b.perigo ? "mc-btn-perigo" : b.fraco ? "mc-btn-fraco" : "mc-btn-s"} onClick={b.onClick}>{b.txt}</button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Categorias                                                          */
/* ------------------------------------------------------------------ */

function TelaCategorias({ cats, lancs, onSalvar, onExcluir, onArquivarVarias, onFechar }) {
  const [tipo, setTipo] = useState("despesa");
  const [editando, setEditando] = useState(null); // categoria | {nova:true}
  useVoltar(!!editando, () => setEditando(null));
  const [verArq, setVerArq] = useState(false);
  // Selecionar (pedido de 2026-12-09): marca várias e arquiva (ou desarquiva) de uma vez.
  // Só um grupo por vez: marcar uma arquivada limpa as ativas marcadas, e vice-versa.
  const [sel, setSel] = useState(null); // null = fora do modo | { grupo: "ativas"|"arq", ids: Set }
  const usos = useMemo(() => {
    const u = {};
    for (const l of lancs) u[l.catId] = (u[l.catId] || 0) + 1;
    return u;
  }, [lancs]);
  const doTipo = cats.filter((c) => c.tipo === tipo).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const ativas = doTipo.filter((c) => !c.arquivada);
  const arq = doTipo.filter((c) => c.arquivada);
  const marcar = (c) => setSel((o) => {
    const grupo = c.arquivada ? "arq" : "ativas";
    const ids = new Set(o && o.grupo === grupo ? o.ids : []);
    if (ids.has(c.id)) ids.delete(c.id); else ids.add(c.id);
    return { grupo, ids };
  });
  const trocarTipo = (t) => { setTipo(t); if (sel) setSel({ grupo: "ativas", ids: new Set() }); };
  const n = sel ? sel.ids.size : 0;
  const doGrupo = sel?.grupo === "arq" ? arq : ativas;
  const todasMarcadas = n > 0 && doGrupo.every((c) => sel.ids.has(c.id));
  const aplicar = () => {
    if (!n) return;
    onArquivarVarias([...sel.ids], sel.grupo === "ativas");
    setSel(null);
  };
  const usosTxt = (c) => { const u = usos[c.id] || 0; return u === 0 ? "sem uso" : `${u} lanç.`; };
  const linha = (c) => {
    if (!sel) {
      return (
        <button key={c.id} className={"mc-cat-linha" + (c.arquivada ? " arq" : "")} onClick={() => setEditando(c)}>
          <CatIcone cat={c} size={38} /><span>{c.nome}</span><Pencil size={16} className="mc-fraco" />
        </button>
      );
    }
    const on = sel.ids.has(c.id);
    return (
      <button key={c.id} className={"mc-cat-linha mc-cat-sel" + (on ? " on" : "") + (c.arquivada ? " arq" : "")} aria-pressed={on} onClick={() => marcar(c)}>
        <i className="mc-cat-marca" aria-hidden="true">{on && <Check size={16} strokeWidth={3.2} />}</i>
        <CatIcone cat={c} size={38} /><span>{c.nome}</span><small className="mc-fraco">{usosTxt(c)}</small>
      </button>
    );
  };
  return (
    <div className="mc-tela">
      <div className="mc-tela-in">
        <div className="mc-tela-topo">
          <button className="mc-ib" aria-label="Voltar" onClick={onFechar}><ChevronLeft size={20} /></button>
          <div className="mc-form-tit">{sel ? "Selecionar" : "Categorias"}</div>
          {sel ? (
            <button className="mc-btn-tinta mc-btn-peq" onClick={() => setSel(null)}><X size={16} /> Cancelar</button>
          ) : (
            <>
              <button className="mc-btn-s mc-btn-peq mc-btn-branco" onClick={() => setSel({ grupo: "ativas", ids: new Set() })}><CheckSquare size={16} /> Selecionar</button>
              <button className="mc-ib mc-ib-lima" aria-label="Nova categoria" onClick={() => setEditando({ nova: true })}><Plus size={20} strokeWidth={2.6} /></button>
            </>
          )}
        </div>
        <div className="mc-seg">
          <button className={tipo === "despesa" ? "on" : ""} onClick={() => trocarTipo("despesa")}>Despesas · {cats.filter((c) => c.tipo === "despesa" && !c.arquivada).length}</button>
          <button className={tipo === "receita" ? "on" : ""} onClick={() => trocarTipo("receita")}>Receitas · {cats.filter((c) => c.tipo === "receita" && !c.arquivada).length}</button>
        </div>
        <div className="mc-cat-card">{ativas.map(linha)}</div>
        {arq.length > 0 && (
          <>
            <button className="mc-arq-bt" onClick={() => setVerArq((x) => !x)}>
              <Archive size={16} /> Arquivadas ({arq.length}) <ChevronDown size={16} style={{ transform: verArq ? "rotate(180deg)" : "" }} />
            </button>
            {verArq && <div className="mc-cat-card">{arq.map(linha)}</div>}
          </>
        )}
        {sel && (
          <div className="mc-cat-selbar">
            <p className="mc-fraco mc-peq">
              {sel.grupo === "arq"
                ? "Voltam pras opções ao lançar."
                : "Somem das opções ao lançar. Os lançamentos antigos continuam com elas, e dá pra desarquivar."}
            </p>
            <div className="mc-cat-selbar-linha">
              <div className="mc-cat-selbar-conta">
                <span>{n === 1 ? "1 marcada" : `${n} marcadas`}</span>
                <button onClick={() => setSel((o) => ({ grupo: o.grupo, ids: todasMarcadas ? new Set() : new Set(doGrupo.map((c) => c.id)) }))}>
                  {todasMarcadas ? "Nenhuma" : "Todas"}
                </button>
              </div>
              <button className="mc-btn-tinta" disabled={!n} onClick={aplicar}>
                {sel.grupo === "arq" ? <><ArchiveRestore size={18} /> Desarquivar{n ? ` ${n}` : ""}</> : <><Archive size={18} /> Arquivar{n ? ` ${n}` : ""}</>}
              </button>
            </div>
          </div>
        )}
      </div>
      {editando && (
        <EditarCategoria
          cat={editando.nova ? null : editando}
          tipo={tipo}
          usos={editando.nova ? 0 : usos[editando.id] || 0}
          onSalvar={(antiga, nova) => { onSalvar(antiga, nova); setEditando(null); }}
          onExcluir={(c) => { onExcluir(c); setEditando(null); }}
          onFechar={() => setEditando(null)}
        />
      )}
    </div>
  );
}

function EditarCategoria({ cat, tipo, usos, onSalvar, onExcluir, onFechar }) {
  const [nome, setNome] = useState(cat?.nome || "");
  const [icone, setIcone] = useState(cat?.icone || "etiqueta");
  const [cor, setCor] = useState(cat?.cor || CORES[3]);
  const salvar = (extra = {}) => {
    if (!nome.trim()) return;
    const nova = cat ? { ...cat, nome: nome.trim(), icone, cor, ...extra }
      : { id: uid(), tipo, nome: nome.trim(), icone, cor, arquivada: false };
    onSalvar(cat, nova);
  };
  return (
    <div className="mc-modal-fundo" onClick={onFechar}>
      <div className="mc-modal mc-modal-cat" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Categoria">
        <div className="mc-form-topo">
          <div className="mc-form-tit">{cat ? "Editar categoria" : "Nova categoria"}</div>
          <button className="mc-ib mc-ib-plano" aria-label="Fechar" onClick={onFechar}><X size={18} /></button>
        </div>
        <div className="mc-cat-prev">
          <CatIcone cat={{ icone, cor }} size={52} />
          <label className="mc-campo" style={{ flexGrow: 1 }}>
            <span className="mc-rot">Nome</span>
            <input className="mc-inp" value={nome} placeholder="Ex.: Mercado Livre" onChange={(e) => setNome(e.target.value)} />
          </label>
        </div>
        <div className="mc-campo">
          <span className="mc-rot">Desenho</span>
          <div className="mc-grade-ic">
            {Object.keys(ICONES).map((k) => (
              <button key={k} className={icone === k ? "on" : ""} style={icone === k ? { "--cat": cor } : undefined} aria-label={`Desenho ${k}`} onClick={() => setIcone(k)}>
                <Icone nome={nomeCat(k)} size={22} />
              </button>
            ))}
          </div>
        </div>
        <div className="mc-campo">
          <span className="mc-rot">Cor</span>
          <div className="mc-grade-cor">
            {CORES.map((c) => (
              <button key={c} className={cor === c ? "on" : ""} style={{ background: c }} aria-label={`Cor ${c}`} onClick={() => setCor(c)} />
            ))}
          </div>
        </div>
        <div className="mc-form-bts">
          <button className="mc-btn-p" onClick={() => salvar()} disabled={!nome.trim()}><Check size={18} /> {cat ? "Salvar" : "Criar categoria"}</button>
        </div>
        {cat && (
          <div className="mc-cat-extra">
            <button className="mc-btn-s" onClick={() => salvar({ arquivada: !cat.arquivada })}>
              {cat.arquivada ? <><ArchiveRestore size={16} /> Desarquivar</> : <><Archive size={16} /> Arquivar (some das opções)</>}
            </button>
            {usos === 0 ? (
              <button className="mc-btn-fraco mc-perigo" onClick={() => onExcluir(cat)}><Trash2 size={16} /> Apagar categoria</button>
            ) : (
              <p className="mc-fraco mc-peq">Usada em {usos} {usos === 1 ? "lançamento" : "lançamentos"} — dá pra arquivar, mas não apagar.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Registro de atividades                                              */
/* ------------------------------------------------------------------ */

function TelaAtividades({ chave, catPorId, oculto, onVoltar, onFechar }) {
  const [res, setRes] = useState(null);
  const [feitos, setFeitos] = useState({});
  useEffect(() => {
    let vivo = true;
    lerHistorico(chave).then((r) => vivo && setRes(r));
    return () => { vivo = false; };
  }, [chave]);

  const dias = useMemo(() => {
    if (!res?.itens) return [];
    const g = [];
    for (const e of res.itens) {
      const d = new Date(e.quando);
      const k = hojeISO(d);
      if (!g.length || g[g.length - 1].k !== k) g.push({ k, itens: [] });
      g[g.length - 1].itens.push(e);
    }
    return g;
  }, [res]);

  const hoje = hojeISO();
  const ontem = hojeISO(new Date(Date.now() - 864e5));
  const rotDia = (k) => (k === hoje ? "Hoje · " : k === ontem ? "Ontem · " : "") + nomeDia(k);
  const hora = (q) => { const d = new Date(q); return `${p2(d.getHours())}h${p2(d.getMinutes())}`; };
  const valorTxt = (n) => (oculto ? "••••" : fmtValor(n));

  const campos = (l) => [
    ["Nome", l.desc],
    ["Valor", (l.tipo === "receita" ? "+" : "−") + valorTxt(l.valor)],
    ["Data", l.data ? l.data.split("-").reverse().join("/") : ""],
    ["Categoria", catPorId[l.catId]?.nome || "—"],
    [l.tipo === "receita" ? "Recebido" : "Pago", l.pago ? "Sim" : "Não"],
    ["Obs.", l.obs || "—"],
  ];

  return (
    <div className="mc-tela">
      <div className="mc-tela-in">
        <div className="mc-tela-topo">
          <button className="mc-ib" aria-label="Voltar" onClick={onFechar}><ChevronLeft size={20} /></button>
          <div style={{ flexGrow: 1 }}>
            <div className="mc-form-tit">Registro de atividades</div>
            <div className="mc-fraco mc-peq">Tudo que foi lançado, mudado ou apagado</div>
          </div>
        </div>
        <div className="mc-info"><ShieldCheck size={18} /><span>Guardado num cofre que o app não consegue apagar.</span></div>

        {!res && <div className="mc-vazio">Carregando…</div>}
        {res?.failed && (
          <div className="mc-vazio">Não consegui abrir o registro agora (sem internet, ou o cofre ainda não foi ativado).
            Suas alterações continuam guardadas no aparelho e vão pro cofre assim que der.</div>
        )}
        {res?.itens && res.itens.length === 0 && <div className="mc-vazio">Nada registrado ainda.</div>}

        {dias.map((g) => (
          <div key={g.k}>
            <div className="mc-dia">{rotDia(g.k)}</div>
            {g.itens.map((e, i) => {
              const [alvo, acao] = String(e.acao).split(":");
              const antes = Array.isArray(e.antes) ? e.antes : [];
              const depois = Array.isArray(e.depois) ? e.depois : [];
              const umParaUm = alvo === "lanc" && antes.length === 1 && depois.length === 1;
              const cor = acao === "apagou" ? "neg" : acao === "lancou" ? "pos" : acao === "desfez" ? "neutro" : "amarelo";
              const chaveEv = e.id || `${e.quando}-${i}`;
              return (
                <div key={chaveEv} className="mc-ev">
                  <div className="mc-ev-topo">
                    <span className={"mc-ev-ic " + cor}>
                      {acao === "apagou" ? <Trash2 size={17} /> : acao === "lancou" ? <Plus size={17} /> : acao === "desfez" ? <Undo2 size={17} /> : acao === "pagou" ? <ThumbsUp size={17} /> : <Pencil size={17} />}
                    </span>
                    <div>
                      <div className="mc-ev-t">{e.resumo}</div>
                      <div className="mc-fraco mc-peq">{hora(e.quando)}{e.aparelho ? ` · ${e.aparelho}` : ""}{e.pendente ? " · ainda no aparelho" : ""}</div>
                    </div>
                  </div>
                  {umParaUm && (
                    <div className="mc-ba">
                      {[["Antes", antes[0]], ["Depois", depois[0]]].map(([t, l], j) => {
                        const outro = j === 0 ? depois[0] : antes[0];
                        const co = campos(outro);
                        return (
                          <div key={t} className="mc-bx">
                            <div className={"mc-bx-rot" + (j ? " dep" : "")}>{t}</div>
                            {campos(l).map(([k, val], x) => (
                              <div key={k}>{k} <span className={j && val !== co[x][1] ? "mc-mudou" : ""}>{val}</span></div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {podeVoltar(e) && (
                    feitos[chaveEv]
                      ? <div className="mc-fraco mc-peq"><Check size={14} /> Voltou como estava</div>
                      : <button className="mc-btn-s mc-btn-peq mc-voltar" onClick={() => { if (onVoltar(e) !== false) setFeitos((o) => ({ ...o, [chaveEv]: true })); }}>
                          <Undo2 size={15} /> {acao === "apagou" ? "Recuperar" : acao === "lancou" ? "Desfazer lançamento" : "Voltar como estava"}
                        </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
