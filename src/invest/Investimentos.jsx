// Aba Investimentos (repaginada em dezembro de 2026): carteira agrupada por tipo ou por meta, detalhe do
// investimento, cadastro em dois passos e, no Mac, o painel da direita que vira detalhe ou formulário.
// A Calculadora de investimentos foi desligada (não aparece mais); o código dela continua em Calculadora.jsx
// e a linha dela continua no backup de tudo.
import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from "react";
import { useVoltar } from "../voltar.js";
import {
  ChevronLeft, ChevronDown, Plus, Minus, X, Eye, EyeOff, Settings, Pencil, Info, Scale, TrendingUp, Atualizar,
} from "../visual/Icone.jsx";
import { useDocNuvem, registrar, nuvem } from "../pessoal/nuvem.js";
import { MCStyles } from "../pessoal/estilo.jsx";
import { Carregando, SemInternet, usePilula } from "../tema.jsx";
import { Pisca, LogoPorco, Enfeite } from "../festas/Epoca.jsx";
import { NumeroRola } from "../visual/NumeroRola.jsx";
import Porquinho, { humorDoMes } from "../visual/Porquinho.jsx";
import { IVStyles } from "./estilo.jsx";
import {
  GRUPOS, CLASSES_RV, vazio, normalizar, docValido, calcularCarteira, evolucao, progressoMetas, semMeta, primeiraData,
  atualizarMercado, lerCacheMercado, resumoDoDia, podeGravarResumo, fmt, fmtSinal, fmtQtd, hojeISO, brData, dataLonga, faixaIR,
} from "./logica.js";
import { TileInv, TileMeta, Grande, LinhaInv, MetaLinha, Barra, Seg, subtitulo, pctCurta, pct1, diaMes, fmtQtd0 } from "./pecas.jsx";
import { Janela, FormNovo, FormMov, FormCotacao, FormEditar, FormMeta, FormLigar } from "./Formularios.jsx";

const OLHO_KEY = "fc-hide-values";
const GRUPOS_KEY = "oink-inv-fechados";
const VISAO_KEY = "oink-inv-visao";
const guardado = (k, padrao) => { try { return localStorage.getItem(k) ?? padrao; } catch (e) { return padrao; } };
const guardar = (k, val) => { try { localStorage.setItem(k, val); } catch (e) { /* só neste aparelho */ } };

/* ---------------- taxas do mercado ---------------- */

// Busca as taxas do Banco Central e os preços do Tesouro. Mostra na hora o
// que já estava guardado no aparelho e atualiza por trás; tenta de novo a
// cada 30 min enquanto a aba estiver aberta.
function useMercado(desde, ativo) {
  const [estado, setEstado] = useState(() => ({ mercado: lerCacheMercado() || {}, falhou: false, buscando: true }));
  const buscar = useCallback(async () => {
    setEstado((e) => ({ ...e, buscando: true }));
    const r = await atualizarMercado(desde || hojeISO());
    setEstado({ mercado: r.mercado, falhou: r.falhou, buscando: false });
  }, [desde]);
  useEffect(() => {
    if (!ativo) return undefined;
    buscar();
    const iv = setInterval(buscar, 30 * 60 * 1000);
    return () => clearInterval(iv);
  }, [buscar, ativo]);
  return { ...estado, tentarDeNovo: buscar };
}

// Resumo do dia para o Dudu ler (valor de hoje e rendimento de cada investimento). Vai numa linha À PARTE
// (<chave>-resumo), nunca dentro da carteira: assim a carteira só é gravada quando o Joel muda alguma coisa.
// No máximo uma vez por dia por aparelho, e só depois de ler a carteira e as taxas direito. Falhou? Fica pra próxima.
function useResumoDoDia(chave, carteira, mercado, pode) {
  const marca = `oink-inv-resumo:${chave}`;
  const hoje = hojeISO();
  const [feitoEm, setFeitoEm] = useState(() => guardado(marca, ""));
  const gravando = useRef(false);
  const pendente = feitoEm !== hoje;
  useEffect(() => {
    if (!pendente || !pode || gravando.current) return;
    gravando.current = true;
    nuvem.set(`${chave}-resumo`, resumoDoDia(carteira, mercado, hoje))
      .then(() => { guardar(marca, hoje); setFeitoEm(hoje); }, () => { /* sem rede: tenta na próxima vez */ })
      .finally(() => { gravando.current = false; });
  }, [pendente, pode, carteira]); // eslint-disable-line react-hooks/exhaustive-deps
  return pendente;
}

/* ------------------------------------------------------------------ */

export default function Investimentos({ chave, ativo = true, larga }) {
  const nv = useDocNuvem(chave, { vazio, normalizar, valido: docValido });
  const { doc, editar } = nv;
  const desde = useMemo(() => (doc ? primeiraData(doc) : null), [doc]);
  const [resumoPendente, setResumoPendente] = useState(true);
  const mk = useMercado(desde, ativo || (resumoPendente && nv.carregado));
  const mercado = mk.mercado;

  const [oculto, setOculto] = useState(() => guardado(OLHO_KEY, "0") === "1");
  useEffect(() => guardar(OLHO_KEY, oculto ? "1" : "0"), [oculto]);
  const [fechados, setFechados] = useState(() => { try { return JSON.parse(guardado(GRUPOS_KEY, "[]")); } catch (e) { return []; } });
  useEffect(() => guardar(GRUPOS_KEY, JSON.stringify(fechados)), [fechados]);
  const [visao, setVisao] = useState(() => (guardado(VISAO_KEY, "tipo") === "meta" ? "meta" : "tipo"));
  // no celular o cartão "Metas" some na visão por meta; o botão de trocar fica no mesmo lugar da tela (a página rola o que mudou)
  const visaoRef = useRef(null);
  const topoVisao = useRef(null);
  const mudarVisao = (qual) => { topoVisao.current = visaoRef.current?.getBoundingClientRect().top ?? null; setVisao(qual); };
  useLayoutEffect(() => {
    const antes = topoVisao.current;
    topoVisao.current = null;
    if (antes == null || !visaoRef.current) return;
    const dif = visaoRef.current.getBoundingClientRect().top - antes;
    if (Math.abs(dif) > 1) window.scrollBy(0, dif);
  }, [visao]);
  useEffect(() => guardar(VISAO_KEY, visao), [visao]);

  const [abertoId, setAbertoId] = useState(null);
  const [form, setForm] = useState(null);
  const [sub, setSub] = useState(null); // "+ nova meta" aberta por cima de outro formulário
  const [metaCriada, setMetaCriada] = useState(null);
  const [pulo, setPulo] = useState(0); // o porquinho dá um pulinho quando o Joel guarda dinheiro
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return undefined;
    // aviso com "Desfazer" fica 10 s (tempo de perceber e reagir); os outros, 3,5 s
    const tm = setTimeout(() => setToast(null), toast.desfazer ? 10000 : 3500);
    return () => clearTimeout(tm);
  }, [toast]);
  const fecharForm = useCallback(() => { setForm(null); setSub(null); setMetaCriada(null); }, []);
  const fecharSub = useCallback(() => setSub(null), []);
  const fecharDetalhe = useCallback(() => setAbertoId(null), []);

  // o "+" da barra de baixo (celular) abre o cadastro
  useEffect(() => {
    if (!ativo) return undefined;
    const novo = () => setForm({ tipo: "novo" });
    window.addEventListener("oink-novo", novo);
    return () => window.removeEventListener("oink-novo", novo);
  }, [ativo]);
  // o voltar do aparelho fecha o investimento aberto (os formulários cuidam do deles)
  useVoltar(!!abertoId, fecharDetalhe);
  useEffect(() => {
    if (!abertoId || form) return undefined;
    const esc = (e) => e.key === "Escape" && setAbertoId(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [abertoId, form]);

  const carteira = useMemo(() => (doc ? calcularCarteira(doc, mercado) : null), [doc, mercado]);
  const pontos = useMemo(() => (doc ? evolucao(doc, mercado) : []), [doc, mercado]);
  const metas = useMemo(() => (doc && carteira ? progressoMetas(doc, carteira) : []), [doc, carteira]);
  const soltos = useMemo(() => (doc && carteira ? semMeta(doc, carteira) : []), [doc, carteira]);
  const pendente = useResumoDoDia(chave, carteira, mercado,
    podeGravarResumo({ carregado: nv.carregado && !nv.erroCarregar, buscando: mk.buscando, falhou: mk.falhou, carteira }));
  useEffect(() => setResumoPendente(pendente), [pendente]);

  if (nv.erroCarregar) return <div className="mc-wrap iv"><MCStyles /><IVStyles /><SemInternet /></div>;
  if (!nv.carregado || !doc) return <div className="mc-wrap iv"><MCStyles /><IVStyles /><Carregando texto="Abrindo seus investimentos…" /></div>;

  const v = (n) => (oculto ? "••••" : fmt(n));
  const aberto = abertoId ? carteira.itens.find((x) => x.inv.id === abertoId) : null;
  const abrir = (id) => { fecharForm(); setAbertoId(id); };

  /* ---------------- gravar (só o que o Joel digitou) ---------------- */

  const mudarInv = (id, fn, resumo) => {
    const antes = doc.investimentos.find((i) => i.id === id);
    const depois = fn(antes);
    editar((d) => ({ ...d, investimentos: d.investimentos.map((i) => (i.id === id ? fn(i) : i)) }));
    registrar(chave, { acao: "invest:editou", resumo, antes, depois });
  };
  const criarInv = (inv) => {
    editar((d) => ({ ...d, investimentos: [...d.investimentos, inv] }));
    registrar(chave, { acao: "invest:criou", resumo: `Você cadastrou o investimento ${inv.nome}`, depois: inv });
    setPulo((p) => p + 1);
    setToast("Investimento guardado");
  };
  const excluirInv = (id) => {
    const idx = doc.investimentos.findIndex((i) => i.id === id);
    const antes = doc.investimentos[idx];
    editar((d) => ({ ...d, investimentos: d.investimentos.filter((i) => i.id !== id) }));
    registrar(chave, { acao: "invest:excluiu", resumo: `Você apagou o investimento ${antes?.nome}`, antes });
    setAbertoId(null);
    if (!antes) return;
    setToast({
      txt: `Investimento ${antes.nome} apagado`,
      desfazer: () => {
        // volta inteiro (com todos os registros), no mesmo lugar da lista
        editar((d) => {
          if (d.investimentos.some((i) => i.id === antes.id)) return d;
          const lista = d.investimentos.slice();
          lista.splice(Math.min(idx, lista.length), 0, antes);
          return { ...d, investimentos: lista };
        });
        registrar(chave, { acao: "invest:desfez", resumo: `Você trouxe de volta o investimento ${antes.nome}`, depois: antes });
      },
    });
  };
  const salvarMov = (invId, mov) => {
    const inv = doc.investimentos.find((i) => i.id === invId);
    const existe = inv.movs.some((m) => m.id === mov.id);
    const rv = inv.tipo === "rv";
    const nome = { aporte: rv ? "comprou mais" : "guardou", resgate: rv ? "vendeu" : "resgatou", ajuste: "ajustou o saldo de" }[mov.tipo];
    mudarInv(invId, (i) => ({ ...i, movs: existe ? i.movs.map((m) => (m.id === mov.id ? mov : m)) : [...i.movs, mov] }),
      existe ? `Você mudou um registro de ${inv.nome}` : `Você ${nome} ${inv.nome}: R$ ${fmt(mov.valor ?? mov.saldo)}`);
    if (!existe && mov.tipo === "aporte") setPulo((p) => p + 1);
    setToast(existe ? "Registro atualizado" : mov.tipo === "resgate" ? (rv ? "Venda registrada" : "Resgate registrado") : mov.tipo === "ajuste" ? "Saldo ajustado" : "Guardado!");
  };
  const excluirMov = (invId, movId) => {
    const inv = doc.investimentos.find((i) => i.id === invId);
    const idx = inv.movs.findIndex((m) => m.id === movId);
    const mov = inv.movs[idx];
    mudarInv(invId, (i) => ({ ...i, movs: i.movs.filter((m) => m.id !== movId) }), `Você apagou um registro de ${inv.nome}`);
    if (!mov) {
      setToast("Registro apagado");
      return;
    }
    setToast({
      txt: "Registro apagado",
      desfazer: () => {
        // volta o registro pro mesmo lugar (se o investimento ainda existir)
        editar((d) => ({
          ...d,
          investimentos: d.investimentos.map((i) => {
            if (i.id !== invId || i.movs.some((m) => m.id === mov.id)) return i;
            const movs = i.movs.slice();
            movs.splice(Math.min(idx, movs.length), 0, mov);
            return { ...i, movs };
          }),
        }));
        registrar(chave, { acao: "invest:desfez", resumo: `Você trouxe de volta um registro de ${inv.nome}`, depois: mov });
      },
    });
  };
  // cria ou muda UMA meta; marcados = quem conta pra ela (null = não mexe em quem conta)
  const salvarMeta = (meta, marcados) => {
    const existe = doc.metas.some((m) => m.id === meta.id);
    const antes = { metas: doc.metas, ligacoes: doc.investimentos.map((i) => [i.id, i.metaId || null]) };
    editar((d) => ({
      ...d,
      metas: d.metas.some((m) => m.id === meta.id) ? d.metas.map((m) => (m.id === meta.id ? meta : m)) : [...d.metas, meta],
      investimentos: !marcados ? d.investimentos : d.investimentos.map((i) => {
        if (i.arquivado) return i;
        if (marcados.includes(i.id)) return i.metaId === meta.id ? i : { ...i, metaId: meta.id };
        return i.metaId === meta.id ? { ...i, metaId: null } : i;
      }),
    }));
    registrar(chave, { acao: "invest:metas", resumo: existe ? `Você mudou a meta ${meta.nome}` : `Você criou a meta ${meta.nome}`, antes, depois: { meta, marcados } });
    setToast(existe ? "Meta atualizada" : "Meta criada");
  };
  const excluirMeta = (id) => {
    const idx = doc.metas.findIndex((m) => m.id === id);
    const meta = doc.metas[idx];
    if (!meta) return;
    const ligados = doc.investimentos.filter((i) => i.metaId === id).map((i) => i.id);
    editar((d) => ({
      ...d,
      metas: d.metas.filter((m) => m.id !== id),
      investimentos: d.investimentos.map((i) => (i.metaId === id ? { ...i, metaId: null } : i)),
    }));
    registrar(chave, { acao: "invest:metas", resumo: `Você apagou a meta ${meta.nome}`, antes: { meta, ligados } });
    setToast({
      txt: `Meta ${meta.nome} apagada`,
      desfazer: () => {
        // volta a meta pro mesmo lugar e religa quem contava pra ela (se não foi ligado a outra nesse meio tempo)
        editar((d) => {
          if (d.metas.some((m) => m.id === id)) return d;
          const lista = d.metas.slice();
          lista.splice(Math.min(idx, lista.length), 0, meta);
          return { ...d, metas: lista, investimentos: d.investimentos.map((i) => (ligados.includes(i.id) && !i.metaId ? { ...i, metaId: id } : i)) };
        });
        registrar(chave, { acao: "invest:desfez", resumo: `Você trouxe de volta a meta ${meta.nome}`, depois: { meta, ligados } });
      },
    });
  };
  const ligarMeta = (inv, metaId) => {
    const nome = doc.metas.find((m) => m.id === metaId)?.nome;
    mudarInv(inv.id, (i) => ({ ...i, metaId: metaId || null }), nome ? `${inv.nome} passou a contar para a meta ${nome}` : `${inv.nome} ficou sem meta`);
    setToast(nome ? `Conta para ${nome}` : "Ficou sem meta");
  };

  /* ---------------- pedaços da tela ---------------- */

  const semNada = carteira.itens.length === 0;
  const n = carteira.itens.length;
  const temRv = carteira.itens.some((x) => x.inv.tipo === "rv");
  const novaMeta = () => setForm({ tipo: "meta" });

  const olho = (
    <button type="button" className={larga ? "o-red iv-r46" : "mc-ib mc-olho"} title={oculto ? "Mostrar valores" : "Esconder valores"} aria-label="Esconder valores" aria-pressed={oculto} onClick={() => setOculto((o) => !o)}>
      {oculto ? <EyeOff size={larga ? 20 : 18} /> : <Eye size={larga ? 20 : 18} />}
    </button>
  );
  const [inteiro, centavos] = fmt(carteira.bruto).split(",");
  const rendeu = `${oculto ? "••••" : fmtSinal(carteira.ganho)}${carteira.custo > 0 && !oculto ? (larga ? ` · ${pct1(carteira.pct)}` : ` (${pct1(carteira.pct)})`) : ""}`;
  const esteMes = `${oculto ? "••••" : fmtSinal(carteira.esteMes)} este mês`;
  const hero = (
    <section className={"mc-heroi3 iv-heroi" + (larga ? " mc-heroi-mac" : "")} aria-label="Minha carteira">
      <Pisca />
      <Enfeite />
      <span className="mc-heroi3-bola" aria-hidden="true" />
      <span className="mc-heroi3-sombra" aria-hidden="true" />
      <Porquinho className="o-porco3d mc-porco3d" pulo={pulo} humor={humorDoMes({ saldo: carteira.esteMes })} />
      <div className="mc-heroi3-txt">
        <div className="mc-hero-topo2"><span className="mc-hero-rot">Minha carteira</span>{!larga && olho}</div>
        <div className={"mc-hero-num mc-vl" + (!oculto && inteiro.length >= (larga ? 7 : 6) ? " longo" : "")} key={oculto ? "o" : "v"}>
          <span className="mc-hero-rs">R$</span>
          <NumeroRola texto={oculto ? "••••" : inteiro} className="mc-hero-int" />
          {!oculto && <NumeroRola texto={"," + centavos} className="mc-hero-cent" />}
        </div>
        {larga ? (
          <div className="mc-heroi-pils mc-vl" key={oculto ? "po" : "pv"}>
            <span className="mc-heroi3-pil">Guardei {v(carteira.custo)}</span>
            <span className="mc-heroi3-pil"><TrendingUp size={16} />Rendeu {rendeu}</span>
            <span className="mc-heroi3-pil">{esteMes}</span>
            {carteira.vsCDI != null && <span className="mc-heroi3-pil" title="Quanto a carteira rendeu comparado a deixar o mesmo dinheiro em 100% do CDI">{Math.round(carteira.vsCDI)}% do CDI</span>}
          </div>
        ) : (
          <>
            <div className="mc-heroi3-linha iv-heroi-linha mc-vl" key={oculto ? "lo" : "lv"}><span>Guardei {v(carteira.custo)}</span><span>Rendeu {rendeu}</span></div>
            <span className="mc-heroi3-pil mc-vl" key={oculto ? "po" : "pv"}><TrendingUp size={16} /> {esteMes}</span>
          </>
        )}
      </div>
    </section>
  );

  const avisoTaxa = carteira.semTaxa && !mk.buscando && (
    <div className="iv-aviso-taxa" role="status"><Info size={18} />
      <span>Ainda não consegui as taxas {mk.falhou ? "(sem conexão) " : ""}de algum investimento. Por enquanto ele aparece com o valor que você guardou, sem rendimento.
        {mk.falhou && <button type="button" className="iv-link" onClick={mk.tentarDeNovo}> Tentar de novo</button>}</span>
    </div>
  );

  const cardMetas = !semNada && (
    <section className="iv-bl" aria-label="Metas">
      <div className="iv-sec">
        <h2>Metas</h2>
        {metas.length > 0 && (visao === "meta" && larga ? null : <button type="button" className="iv-link" onClick={() => setVisao("meta")}>ver por meta</button>)}
      </div>
      {metas.length === 0 ? (
        <p className="iv-nota">Ex.: "Reserva de emergência: R$ 5.000". Diga o que conta para a meta e acompanhe a barrinha enchendo.</p>
      ) : (
        <div className="iv-mls">
          {metas.map((m, i) => <MetaLinha key={m.meta.id} m={m} i={i} v={v} oculto={oculto} contam={larga} onClick={() => setForm({ tipo: "meta", metaId: m.meta.id })} />)}
        </div>
      )}
      {(larga || metas.length === 0) && <button type="button" className="iv-tracejado" onClick={novaMeta}>+ Nova meta</button>}
    </section>
  );

  const seletor = (
    <Seg rotulo="Como agrupar" valor={visao} onChange={mudarVisao} opcoes={[["tipo", "Por tipo"], ["meta", "Por meta"]]} className="iv-seg-visao" deps={[larga, ativo, n]} />
  );

  const porTipo = (
    <>
      <div className="iv-onde2" role="img" aria-label={"Divisão da carteira: " + carteira.grupos.map((g) => `${GRUPOS[g.id].nome} ${Math.round(g.pct * 100)}%`).join(", ")}>
        {carteira.grupos.map((g, i) => <i key={g.id} className={"iv-g-" + g.id} style={{ flexGrow: Math.max(g.pct, 0.025), "--i": i }} />)}
      </div>
      {carteira.grupos.map((g) => {
        const fechado = fechados.includes(g.id);
        return (
          <section key={g.id} className={"iv-gr" + (fechado ? "" : " aberto")}>
            <button type="button" className="iv-gr-cab" aria-expanded={!fechado} onClick={() => setFechados((f) => (fechado ? f.filter((x) => x !== g.id) : [...f, g.id]))}>
              <i className={"iv-bol iv-g-" + g.id} aria-hidden="true" />
              <b>{GRUPOS[g.id].nome}</b>
              <span><span>{GRUPOS[g.id].desc}</span><span> · {Math.round(g.pct * 100)}%</span></span>
              <em>{v(g.bruto)}</em>
              <ChevronDown size={16} />
            </button>
            {/* fica sempre montado: fechado, a altura vai a zero (e some pra leitor de tela e teclado) */}
            <div className="iv-subs"><div className="iv-subs-in">
              <div className="iv-gr-lista">
                {g.itens.map((x) => <LinhaInv key={x.inv.id} x={x} v={v} oculto={oculto} on={larga && abertoId === x.inv.id && !form} onClick={() => abrir(x.inv.id)} />)}
              </div>
            </div></div>
          </section>
        );
      })}
    </>
  );

  const porMeta = (
    <div className="iv-pms">
      {metas.map((m, i) => (
        <section key={m.meta.id} className="iv-bl iv-pm">
          <div className="iv-pm-cab">
            <TileMeta i={i} size={44} />
            <div><h3>{m.meta.nome}</h3><small>{m.qtd === 0 ? "nenhum investimento conta ainda" : m.qtd === 1 ? "1 investimento conta" : `${m.qtd} investimentos contam`}</small></div>
            <button type="button" className="o-red iv-r40" aria-label={`Editar a meta ${m.meta.nome}`} onClick={() => setForm({ tipo: "meta", metaId: m.meta.id })}><Pencil size={18} /></button>
          </div>
          <div className="iv-pm-num"><Grande valor={m.valor} oculto={oculto} /><span>de {v(m.alvo)}</span><em>{pctCurta(m.pct)}</em></div>
          <Barra pct={m.pct} alta />
          <small className="iv-pm-falta">{m.pct >= 1 ? "Meta batida!" : oculto ? "Faltam ••••" : `Faltam ${fmt(m.falta)}`}</small>
          {m.itens.length > 0 && (
            <div className="iv-gr-lista">
              {m.itens.map((x) => <LinhaInv key={x.inv.id} x={x} v={v} oculto={oculto} size={36} on={larga && abertoId === x.inv.id && !form} onClick={() => abrir(x.inv.id)} />)}
            </div>
          )}
        </section>
      ))}
      {soltos.length > 0 && (
        <section className="iv-bl iv-pm">
          <div className="iv-sec"><h3>Sem meta</h3><span>{larga ? "clique" : "toque"} pra ligar a uma meta</span></div>
          <div className="iv-gr-lista">
            {soltos.map((x) => <LinhaInv key={x.inv.id} x={x} v={v} oculto={oculto} size={36} onClick={() => setForm({ tipo: "ligar", invId: x.inv.id })} />)}
          </div>
        </section>
      )}
      <button type="button" className="iv-tracejado" onClick={novaMeta}>+ Nova meta</button>
      <p className="iv-nota">Cada investimento conta para uma meta só.</p>
    </div>
  );

  const vazioEl = (
    <div className="iv-bl iv-vazio">
      <b>Nenhum investimento ainda</b>
      Cadastre a sua caixinha, CDB, Tesouro ou ação e o Oink mostra quanto vale hoje e quanto rendeu.
      <button type="button" className="o-cta" onClick={() => setForm({ tipo: "novo" })}><Plus size={19} strokeWidth={2.6} /> Cadastrar o primeiro</button>
    </div>
  );

  const grafico = !semNada && <Grafico pontos={pontos} oculto={oculto} larga={larga} />;
  const taxasDe = mercado.buscadoEm ? mercado.buscadoEm.slice(0, 10) : null;
  const sePrecisar = !semNada && (
    <>
      <div className="iv-sec"><h2>Se precisar do dinheiro hoje</h2></div>
      <div className="iv-sp">
        <div><span><b>Resgatando tudo</b><small>já sem Imposto de Renda{temRv ? " (ações e FIIs entram pelo valor cheio)" : ""}</small></span><em>{v(carteira.liquido)}</em></div>
        {carteira.porDia > 0.004 && <div><span><b>Rendendo por dia útil</b></span><em>≈ {v(carteira.porDia)}</em></div>}
        {carteira.vsCDI != null && <div><span><b>Comparado ao CDI</b><small>o mesmo dinheiro em 100% do CDI</small></span><em>{Math.round(carteira.vsCDI)}%</em></div>}
      </div>
      <div className={"iv-vivo2" + (mk.falhou ? " off" : "")}>
        <i aria-hidden="true" />
        {mk.falhou
          ? <span>Sem conexão com o Banco Central agora{taxasDe ? ` · taxas de ${diaMes(taxasDe)}` : ""} <button type="button" className="iv-link" onClick={mk.tentarDeNovo}>Tentar de novo</button></span>
          : <span>Taxas do Banco Central {taxasDe && taxasDe !== hojeISO() ? `de ${diaMes(taxasDe)}` : "de hoje"}{mercado.tesouro?.data ? ` · Tesouro de ${diaMes(mercado.tesouro.data)}` : ""}</span>}
      </div>
    </>
  );

  const detalhe = aberto && (
    <Detalhe
      x={aberto} mercado={mercado} metas={metas} v={v} oculto={oculto} larga={larga} onVoltar={fecharDetalhe}
      onMov={(tipo, mov) => setForm({ tipo: "mov", invId: aberto.inv.id, movTipo: tipo, mov })}
      onEditar={() => setForm({ tipo: "editar", invId: aberto.inv.id })}
      onCotacao={() => setForm({ tipo: "cotacao", invId: aberto.inv.id })}
      onLigar={() => setForm({ tipo: "ligar", invId: aberto.inv.id })}
    />
  );

  /* ---------------- o formulário aberto (folha no celular, painel no Mac) ---------------- */

  const abrirSub = (extra) => setSub(extra || {});
  const corpoDoForm = () => {
    if (!form) return null;
    if (form.tipo === "novo") {
      return <FormNovo doc={doc} mercado={mercado} larga={larga} metaCriada={metaCriada} onNovaMeta={() => abrirSub()} onFechar={fecharForm}
        onSalvar={(inv) => { criarInv(inv); fecharForm(); if (larga) setAbertoId(inv.id); }} />;
    }
    if (form.tipo === "meta") {
      const meta = form.metaId ? doc.metas.find((m) => m.id === form.metaId) : null;
      if (form.metaId && !meta) return null;
      return <FormMeta doc={doc} meta={meta} onFechar={fecharForm}
        onSalvar={(m, marcados) => { salvarMeta(m, marcados); fecharForm(); }}
        onExcluir={() => { excluirMeta(meta.id); fecharForm(); }} />;
    }
    const x = carteira.itens.find((i) => i.inv.id === form.invId);
    if (!x) return null;
    if (form.tipo === "mov") {
      return <FormMov x={x} tipo={form.movTipo} mov={form.mov} mercado={mercado} onFechar={fecharForm}
        onSalvar={(mov) => { salvarMov(x.inv.id, mov); fecharForm(); }}
        onExcluir={(movId) => { excluirMov(x.inv.id, movId); fecharForm(); }} />;
    }
    if (form.tipo === "cotacao") {
      return <FormCotacao x={x} onFechar={fecharForm}
        onSalvar={(cot) => {
          mudarInv(x.inv.id, (i) => ({ ...i, cotacao: cot }), `Você atualizou a cotação de ${x.inv.nome}: R$ ${fmt(cot.preco)}`);
          setToast("Cotação atualizada");
          fecharForm();
        }} />;
    }
    if (form.tipo === "editar") {
      return <FormEditar inv={x.inv} doc={doc} mercado={mercado} metaCriada={metaCriada} onNovaMeta={() => abrirSub()} onFechar={fecharForm}
        onSalvar={(novo) => { mudarInv(x.inv.id, () => novo, `Você editou o investimento ${novo.nome}`); setToast("Investimento atualizado"); fecharForm(); }}
        onExcluir={() => { excluirInv(x.inv.id); fecharForm(); }} />;
    }
    if (form.tipo === "ligar") {
      return <FormLigar inv={x.inv} doc={doc} onNovaMeta={() => abrirSub({ ligar: x.inv.id })} onFechar={fecharForm}
        onEscolher={(metaId) => { ligarMeta(x.inv, metaId); fecharForm(); }} />;
    }
    return null;
  };
  const corpo = corpoDoForm();
  const formEl = corpo && (
    <>
      <Janela key={form.tipo + (form.invId || "") + (form.metaId || "")} painel={larga} largo={form.tipo === "novo"} onFechar={fecharForm} escondida={larga && !!sub}>{corpo}</Janela>
      {sub && (
        <Janela painel={larga} onFechar={fecharSub}>
          <FormMeta doc={doc} meta={null} curta onFechar={fecharSub}
            onSalvar={(m) => {
              salvarMeta(m, null);
              if (sub.ligar) {
                const inv = doc.investimentos.find((i) => i.id === sub.ligar);
                if (inv) mudarInv(inv.id, (i) => ({ ...i, metaId: m.id }), `${inv.nome} passou a contar para a meta ${m.nome}`);
                fecharForm();
              } else {
                setMetaCriada(m.id);
                setSub(null);
              }
            }} />
        </Janela>
      )}
    </>
  );

  return (
    <div className={"mc-wrap iv" + (larga ? " mc-larga" : "")}>
      <MCStyles />
      <IVStyles />
      <header className="iv-cab">
        {larga ? <h1>Investimentos</h1> : <LogoPorco size={40} />}
        <div className="iv-cab-bts">
          {larga && olho}
          {larga && <button type="button" className="o-cta iv-cta" onClick={() => setForm({ tipo: "novo" })}><Plus size={19} strokeWidth={2.6} /> Novo investimento</button>}
          {!larga && <button type="button" className="o-red iv-r46" title="Configurações" aria-label="Configurações" onClick={() => window.dispatchEvent(new Event("oink-config"))}><Settings size={20} /></button>}
        </div>
      </header>

      {larga ? (
        <div className="iv-cols">
          <div className="iv-esq">
            {hero}
            {avisoTaxa}
            {semNada ? vazioEl : (
              <section className="iv-bl iv-tenho">
                <div className="iv-sec"><h2>O que eu tenho</h2>{seletor}</div>
                {visao === "tipo" ? porTipo : porMeta}
              </section>
            )}
          </div>
          <div className="iv-dir">
            {formEl || (detalhe ? <section className="iv-painel">{detalhe}</section> : (
              <>
                {cardMetas}
                {!semNada && <section className="iv-bl">{grafico}<div className="iv-divisor" />{sePrecisar}</section>}
              </>
            ))}
          </div>
        </div>
      ) : (
        <div className="iv-pilha">
          {hero}
          {avisoTaxa}
          {semNada ? vazioEl : (
            <>
              {visao === "tipo" && cardMetas}
              <div className="iv-visao" ref={visaoRef}>
                {seletor}
                <span>{visao === "meta" ? `${metas.length} ${metas.length === 1 ? "meta" : "metas"}` : `${n} ${n === 1 ? "investimento" : "investimentos"}`}</span>
              </div>
              {visao === "tipo" ? porTipo : porMeta}
              <section className="iv-bl">{grafico}</section>
              <section className="iv-bl">{sePrecisar}</section>
            </>
          )}
        </div>
      )}

      {!larga && detalhe && (
        <div className="mc-tela iv-tela" role="dialog" aria-label={aberto.inv.nome}>
          <div className="mc-tela-in">{detalhe}</div>
        </div>
      )}
      {!larga && formEl}

      {nv.conflito && (
        <div className="mc-aviso mc-aviso-conf" role="alert">
          <span><b>Este aparelho estava com uma versão antiga</b> — os investimentos foram mudados em outro aparelho.
            Carreguei a versão mais nova. O que foi feito aqui ({nv.conflito.quando}) ficou guardado à parte, nada foi perdido.</span>
          <button onClick={nv.fecharConflito}>Entendi</button>
        </div>
      )}
      {nv.erroSalvar && <div className="mc-aviso mc-aviso-erro" role="alert"><span className="mc-ponto" /> Erro ao salvar · tentando de novo…</div>}
      {toast && (
        <div className="mc-toast" role="status">
          <span>{typeof toast === "string" ? toast : toast.txt}</span>
          {toast.desfazer && <button type="button" onClick={() => { toast.desfazer(); setToast(null); }}>Desfazer</button>}
        </div>
      )}
    </div>
  );
}

/* ---------------- gráfico ---------------- */

// Escala do desenho (só aparência): quando os meses são parecidos, o eixo não começa do
// zero, pra diferença entre eles aparecer; os números do eixo mostram de onde ele começa.
// Devolve [piso, teto] em valores "redondos" (10 mil, 15 mil, 20 mil…).
function escalaDoEixo(valores) {
  const maior = Math.max(0, ...valores);
  if (!(maior > 0)) return [0, 1];
  const menor = Math.min(...valores);
  const pisoCru = Math.max(0, menor - Math.max((maior - menor) * 1.1, maior * 0.25));
  const meio = (maior * 1.02 - pisoCru) / 2;
  const p = Math.pow(10, Math.floor(Math.log10(meio)));
  const m = meio / p;
  const passo = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  const piso = Math.floor(pisoCru / passo) * passo;
  return [piso, piso + Math.max(2, Math.ceil((maior - piso) / passo)) * passo];
}

function Grafico({ pontos, oculto, larga }) {
  const [per, setPer] = useState("6");
  const [foco, setFoco] = useState(null); // barra com a dica aberta (mouse em cima, ou toque)
  const [perRef, pilulaPer] = usePilula([per, larga, pontos.length]);
  const dados = per === "tudo" ? pontos : pontos.slice(-Number(per));
  const vistos = dados.map((p) => ({ ...p, rendPos: Math.max(0, p.rendimento), guardadoVisto: p.rendimento < 0 ? p.total : p.guardado }));
  const eixo = (n) => (n >= 1000 ? `${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : String(Math.round(n)));
  const n = vistos.length;
  const [piso, teto] = escalaDoEixo(vistos.map((q) => q.guardadoVisto + q.rendPos));
  const altura = (valor) => `${Math.max(0, Math.min(100, ((valor - piso) / (teto - piso)) * 100))}%`;
  const cadaRot = Math.max(1, Math.ceil(n / (larga ? 12 : 6))); // com muitos meses, nem todo mês leva nome
  const p = foco != null ? vistos[foco] : null;
  const meio = p ? (foco + 0.5) / n : 0;
  const lugarDica = meio < 0.3 ? { left: 0 } : meio > 0.7 ? { right: 0 } : { left: `${meio * 100}%`, transform: "translateX(-50%)" };
  return (
    <>
      <div className="iv-sec">
        <h2>Evolução</h2>
        <div className="iv-per" role="group" aria-label="Período do gráfico" ref={perRef}>
          <span className="iv-per-pil" data-pilula style={pilulaPer} />
          {[["6", "6 meses"], ["12", "12 meses"], ["tudo", "Tudo"]].map(([k, t]) => (
            <button key={k} type="button" className={per === k ? "on" : ""} data-on={per === k ? "1" : undefined} aria-pressed={per === k} onClick={() => { setPer(k); setFoco(null); }}>{t}</button>
          ))}
        </div>
      </div>
      <div className="iv-graf" style={{ "--alt": `${larga ? 104 : 120}px`, "--vao": `${n <= 6 ? 8 : n <= 12 ? 5 : n <= 24 ? 3 : 1}px` }}>
        {!oculto && <div className="iv-eixo" aria-hidden="true"><span>{eixo(teto)}</span><span>{eixo((piso + teto) / 2)}</span><span>{eixo(piso)}</span></div>}
        <div className="iv-barras" key={per} role="img" aria-label="Evolução da carteira mês a mês" onPointerLeave={() => setFoco(null)}>
          {vistos.map((q, i) => {
            const ult = i === n - 1;
            const tot = q.guardadoVisto + q.rendPos;
            return (
              <div key={q.ym} className={"iv-bcol" + (ult ? " ult" : "") + (foco === i ? " foco" : "")}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setFoco(i); }}
                onClick={(e) => { if (e.nativeEvent.pointerType !== "mouse") setFoco((f) => (f === i ? null : i)); }}>
                <div className="iv-barea">
                  {ult && !oculto && foco == null && tot > 0 && <span className="iv-bolha" style={{ bottom: altura(tot) }}>{eixo(tot)}</span>}
                  <div className="iv-b" style={{ height: altura(tot), "--i": i }}>
                    {q.rendPos > 0 && tot > piso && <i style={{ height: `${Math.min(100, (q.rendPos / (tot - piso)) * 100)}%` }} />}
                  </div>
                </div>
                <span className="iv-bmes">{(n - 1 - i) % cadaRot === 0 ? q.mes : ""}</span>
              </div>
            );
          })}
          {p && (
            <div className="iv-tip" style={lugarDica}>
              <b>{p.mes} {p.ano}</b>
              <div><span>Guardado</span>{oculto ? "••••" : fmt(p.guardado)}</div>
              <div><span>Rendimento</span>{oculto ? "••••" : fmtSinal(p.rendimento)}</div>
              <div><span>Total</span>{oculto ? "••••" : fmt(p.total)}</div>
            </div>
          )}
        </div>
      </div>
      <div className="iv-leg"><span><i className="g" />Guardado</span><span><i className="r" />Rendimento</span></div>
    </>
  );
}

/* ---------------- dentro de um investimento ---------------- */

function Detalhe({ x, mercado, metas, v, oculto, larga, onVoltar, onMov, onEditar, onCotacao, onLigar }) {
  const { inv, r } = x;
  const rv = inv.tipo === "rv";
  const [, umaRv, variasRv] = CLASSES_RV[inv.classe] || CLASSES_RV.acao;
  const metaIdx = metas.findIndex((m) => m.meta.id === inv.metaId);
  const meta = metas[metaIdx];
  const eventos = [...r.eventos].reverse();
  const ultimo = r.eventos.length ? r.eventos[0].mov.data : null;
  const preco = inv.tipo === "ipca" ? mercado.tesouro?.titulos?.[inv.titulo] : null;
  const imposto = r.ir + r.iof;
  const linhaMov = (mov) => {
    if (rv) return mov.tipo === "aporte" ? "Comprei" : "Vendi";
    return mov.tipo === "aporte" ? "Guardei" : mov.tipo === "resgate" ? "Resgatei" : "Ajustei com o banco";
  };
  const comoRende = [
    inv.tipo === "cdi" && inv.liquidez && ["Quando dá pra sacar", inv.liquidez === "vencimento" ? (inv.venc ? `Só no vencimento, em ${brData(inv.venc)}` : "Só no vencimento") : "Quando quiser"],
    !rv && ["Imposto se sacar hoje", imposto > 0.004 ? `−${v(r.ir)}${r.ganho > 0 && ultimo ? ` (${faixaIR(r.diasMaisVelho)})` : ""}` : "nada"],
    r.iof > 0.004 && ["IOF (menos de 30 dias)", `−${v(r.iof)}`],
    r.porDia > 0.004 && ["Rende por dia útil", `≈ ${v(r.porDia)}`],
    rv && ["Cotação", inv.cotacao?.data ? `R$ ${fmt(inv.cotacao.preco)} por ${umaRv}, em ${brData(inv.cotacao.data)}` : "ainda não informada"],
    rv && inv.corretora && ["Corretora", inv.corretora],
    rv && ["Imposto", "o Oink não calcula em ações e FIIs"],
  ].filter(Boolean);

  return (
    <div className="iv-det">
      <div className="iv-det-topo">
        <button type="button" className="iv-voltar" onClick={onVoltar}><ChevronLeft size={18} /> {larga ? "O que eu tenho" : "Investimentos"}</button>
        <button type="button" className="o-red iv-r40" aria-label="Editar investimento" title="Editar investimento" onClick={onEditar}><Pencil size={18} /></button>
        {larga && <button type="button" className="o-red iv-r40" aria-label="Fechar" onClick={onVoltar}><X size={19} /></button>}
      </div>
      <div className="iv-det-cab">
        <TileInv inv={inv} size={larga ? 48 : 52} />
        <div><h1>{inv.nome}</h1><small>{subtitulo(inv, r)}</small></div>
      </div>
      <section className="iv-dh">
        <span className="iv-dh-rot">Valor hoje</span>
        <Grande valor={r.bruto} oculto={oculto} />
        <span className="iv-dh-linha">{rv ? "Paguei" : "Guardei"} {v(r.custo)} · rendeu <b className={r.ganho < -0.004 ? "neg" : ""}>{oculto ? "••••" : fmtSinal(r.ganho)}{r.custo > 0 && !oculto ? ` (${pct1(r.ganho / r.custo)})` : ""}</b></span>
        <div className="iv-dh-pils">
          {!rv && <span>Sem IR{r.iof > 0.004 ? " e IOF" : ""} <b>{v(r.liquido)}</b></span>}
          {preco && <span>Título a <b>{fmt(preco.pu)}</b> em {diaMes(mercado.tesouro.data)}</span>}
          {rv && <span>{fmtQtd0(r.qtd)} {r.qtd === 1 ? umaRv : variasRv}{inv.cotacao?.data ? <> a <b>{fmt(inv.cotacao.preco)}</b></> : ""}</span>}
        </div>
      </section>
      <div className="iv-acoes">
        <button type="button" className="iv-bt iv-bt-p" onClick={() => onMov("aporte")}><Plus size={19} strokeWidth={2.6} /> {rv ? "Comprar mais" : "Guardar mais"}</button>
        <button type="button" className="iv-bt iv-bt-e" onClick={() => onMov("resgate")}><Minus size={19} strokeWidth={2.4} /> {rv ? "Vender" : "Resgatar"}</button>
        {rv && <button type="button" className="iv-bt iv-bt-s iv-bt-larga" onClick={onCotacao}><Atualizar size={18} /> Atualizar cotação</button>}
      </div>

      <section className="iv-db">
        <div className="iv-sec"><h2>Extrato</h2><span>{larga ? "clique" : "toque"} pra corrigir</span></div>
        {eventos.map(({ mov, irPago, diferenca }) => (
          <button key={mov.id} type="button" className="iv-ext" onClick={() => onMov(mov.tipo, mov)}>
            <span className={"iv-seta " + (mov.tipo === "aporte" ? "mais" : mov.tipo === "resgate" ? "menos" : "ajuste")} aria-hidden="true">
              {mov.tipo === "aporte" ? <Plus size={18} strokeWidth={2.4} /> : mov.tipo === "resgate" ? <Minus size={18} strokeWidth={2.4} /> : <Scale size={17} />}
            </span>
            <span className="iv-ln-txt">
              <b>{linhaMov(mov)}</b>
              <small>
                {dataLonga(mov.data)}
                {mov === r.eventos[0]?.mov ? " · primeiro" : ""}
                {irPago > 0.004 && !oculto ? ` · IR ≈ R$ ${fmt(irPago)}` : ""}
                {mov.tipo === "ajuste" && diferenca != null && !oculto ? ` · ${fmtSinal(diferenca)}` : ""}
                {rv && Number(mov.qtd) > 0 ? ` · ${fmtQtd0(mov.qtd)} a ${fmt(Number(mov.preco) > 0 ? mov.preco : mov.valor / mov.qtd)}` : ""}
                {!rv && Number(mov.qtd) > 0 ? ` · ${fmtQtd(mov.qtd)} títulos` : ""}
              </small>
            </span>
            <em>{mov.tipo === "ajuste" ? v(mov.saldo) : (mov.tipo === "aporte" ? "+" : "−") + v(mov.valor)}</em>
          </button>
        ))}
      </section>

      <section className="iv-db">
        <div className="iv-sec"><h2>{rv ? "Sobre" : "Como rende"}</h2></div>
        <dl className="iv-dl">{comoRende.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}</dl>
      </section>

      <section className="iv-db iv-db-meta">
        <div className="iv-sec"><h2>Conta para a meta</h2><button type="button" className="iv-link" onClick={onLigar}>{meta ? "trocar" : "escolher"}</button></div>
        {meta ? <MetaLinha m={meta} i={metaIdx} v={v} oculto={oculto} /> : <p className="iv-nota">Este investimento ainda não conta para nenhuma meta.</p>}
      </section>

      {inv.tipo === "ipca" && (
        <p className="iv-info">
          <Info size={18} aria-hidden="true" />
          <span>
            {r.qtdEstimada ? `São uns ${fmtQtd(r.qtd)} ${r.qtd === 1 ? "título" : "títulos"}, estimados pelo preço do mês de cada compra. Ponha a quantidade certa no registro pra ficar exato. `
              : `São ${fmtQtd(r.qtd)} ${r.qtd === 1 ? "título" : "títulos"}. `}
            O preço do IPCA+ e do Renda+ muda todo dia e, antes do vencimento, pode ficar abaixo do que você pagou.
          </span>
        </p>
      )}

      <div className="iv-chips-fim">
        {!rv && inv.tipo !== "ipca" && <button type="button" onClick={() => onMov("ajuste")}><Scale size={15} /> Ajustar com o banco</button>}
        <button type="button" onClick={onEditar}><Pencil size={15} /> Editar investimento</button>
      </div>
    </div>
  );
}
