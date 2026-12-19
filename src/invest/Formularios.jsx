// Formulários da aba Investimentos (dezembro de 2026): cadastro em dois passos, guardar mais / resgatar /
// ajustar, cotação à mão, editar o investimento e a meta. Nenhum deles grava sozinho: cada um devolve o que
// o Joel digitou (onSalvar / onExcluir) e quem grava é o Investimentos.jsx.
import React, { useState, useEffect, useMemo } from "react";
import { useVoltar } from "../voltar.js";
import { ChevronLeft, ChevronRight, Plus, X, Check, Trash2, Cofre, Predios, Barras } from "../visual/Icone.jsx";
import { CampoData } from "../pessoal/MinhasContas.jsx";
import { simular, fmt, fmtQtd, lerNumero, uid, hojeISO, brData, CLASSES_RV, GRUPOS } from "./logica.js";
import { Tile, TileInv, TileMeta, Seg, Novo, fmtNum, fmtQtd0, PRODUTOS } from "./pecas.jsx";

const centavos = (n) => Math.round(n * 100) / 100;
const BANCOS = ["Nubank", "Inter", "Itaú", "Caixa"];
const TIPOS_IPCA = ["IPCA+", "Renda+", "Educa+", "IPCA+ Juros Semestrais"];

/* ---------------- a janela: folha que sobe (celular) ou painel da direita (Mac) ---------------- */

export function Janela({ painel, largo, onFechar, children, escondida }) {
  useVoltar(true, onFechar);
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onFechar]);
  if (painel) return <section className="iv-painel iv-form" hidden={escondida}>{children}</section>;
  return (
    <div className="mc-modal-fundo iv-fundo" onClick={onFechar} hidden={escondida}>
      <div className={"mc-modal iv-modal iv-form" + (largo ? " largo" : "")} onClick={(e) => e.stopPropagation()} role="dialog">
        {children}
      </div>
    </div>
  );
}

function Topo({ titulo, sub, onVoltar, onFechar }) {
  return (
    <div className="iv-ftopo">
      {onVoltar && <button type="button" className="o-red iv-r40" aria-label="Voltar um passo" onClick={onVoltar}><ChevronLeft size={19} /></button>}
      <div>
        <h2>{titulo}</h2>
        {sub && <small>{sub}</small>}
      </div>
      <button type="button" className="o-red iv-r40" aria-label="Fechar" onClick={onFechar}><X size={19} /></button>
    </div>
  );
}

// campo: caixa arredondada com o nome dentro, em cima do valor
function Cx({ rot, id, sufixo, children, className = "" }) {
  return (
    <div className={"iv-cx " + className}>
      {id ? <label htmlFor={id}>{rot}</label> : <span className="iv-cx-rot">{rot}</span>}
      <div className="iv-cx-v">{children}{sufixo && <em>{sufixo}</em>}</div>
    </div>
  );
}
const Texto = ({ id, valor, onChange, dica, numero, ...resto }) => (
  <input id={id} className="iv-in" value={valor} placeholder={dica} inputMode={numero ? "decimal" : undefined} autoComplete="off"
    onChange={(e) => onChange(e.target.value)} {...resto} />
);
const Chips = ({ rotulo, opcoes, valor, onChange, children, className = "" }) => (
  <div className={"iv-chips " + className} role="group" aria-label={rotulo}>
    {opcoes.map(([k, t]) => (
      <button key={k} type="button" className={"iv-chip" + (valor === k ? " on" : "")} aria-pressed={valor === k} onClick={() => onChange(k)}>{t}</button>
    ))}
    {children}
  </div>
);
const Rot = ({ children, lado }) => <div className="iv-rot"><span>{children}</span>{lado}</div>;

// "Conta para a meta": uma pílula por meta, "Sem meta" e o caminho único pra criar outra
function MetaChips({ doc, valor, onChange, onNovaMeta }) {
  return (
    <div>
      <Rot lado={<button type="button" className="iv-link" onClick={onNovaMeta}>+ nova meta</button>}>Conta para a meta</Rot>
      <Chips rotulo="Conta para a meta" valor={valor || ""} onChange={onChange} opcoes={[...doc.metas.map((m) => [m.id, m.nome]), ["", "Sem meta"]]} />
    </div>
  );
}
// a meta que acabou de ser criada pelo "+ nova meta" já fica escolhida
function useMetaCriada(metaCriada, escolher) {
  useEffect(() => { if (metaCriada) escolher(metaCriada); }, [metaCriada]); // eslint-disable-line react-hooks/exhaustive-deps
}

function titulosTesouro(mercado, tipos) {
  const tt = mercado.tesouro?.titulos || {};
  return Object.entries(tt)
    .filter(([, x]) => tipos.includes(x.tipo))
    .sort((a, b) => (a[1].tipo === b[1].tipo ? (a[1].venc < b[1].venc ? -1 : 1) : a[1].tipo < b[1].tipo ? -1 : 1));
}

function Apagar({ armado, onClick, texto = "Apagar" }) {
  return (
    <button type="button" className={"iv-bt " + (armado ? "iv-bt-verm" : "iv-bt-apagar")} onClick={onClick}>
      <Trash2 size={17} /> {armado ? "Toque de novo pra apagar" : texto}
    </button>
  );
}

/* ---------------- novo investimento: 1º o tipo, depois só os campos dele ---------------- */

const CAMINHOS = [
  ["rf", "Caixinha, RDB ou CDB", "Rende um % do CDI. Nubank, Inter, Itaú…", Cofre, "men"],
  ["td", "Tesouro Direto", "Selic, IPCA+, Renda+ e Educa+", Predios, "man"],
  ["rv", "Ação, FII ou ETF", "Código, quantidade e preço. Cotação à mão", Barras, "ceu"],
];

export function FormNovo({ doc, mercado, larga, metaCriada, onNovaMeta, onFechar, onSalvar }) {
  const hoje = hojeISO();
  const [grupo, setGrupo] = useState(larga ? "rf" : null); // no celular o 1º passo é escolher
  const [f, setF] = useState({
    tipo: "cdi", banco: "Nubank", outroBanco: "", produto: "caixinha", pct: "100", liquidez: "diaria", venc: "", nome: "",
    jaTenho: false, modo: "datas", spread: "0", titulo: "", tituloSelic: "",
    valor: "", data: hoje, qtd: "", linhas: [{ id: uid(), sinal: "+", data: hoje, valor: "" }], saldo: "", total: "", desde: "",
    codigo: "", classe: "acao", preco: "", corretora: "", metaId: "",
  });
  const [erro, setErro] = useState("");
  const set = (k, val) => setF((o) => ({ ...o, [k]: val }));
  const setLinha = (id, k, val) => setF((o) => ({ ...o, linhas: o.linhas.map((l) => (l.id === id ? { ...l, [k]: val } : l)) }));
  useMetaCriada(metaCriada, (id) => set("metaId", id));
  const escolherGrupo = (g) => {
    setGrupo(g);
    setErro("");
    setF((o) => ({ ...o, tipo: g === "rf" ? "cdi" : g === "rv" ? "rv" : o.tipo === "ipca" ? "ipca" : "selic" }));
  };

  const ipcaTits = titulosTesouro(mercado, TIPOS_IPCA);
  const selicTits = titulosTesouro(mercado, ["Selic"]);
  const tituloIpca = mercado.tesouro?.titulos?.[f.titulo];
  const porTaxa = f.tipo === "cdi" || f.tipo === "selic";
  const banco = f.banco === "outro" ? f.outroBanco.trim() : f.banco;
  const codigo = f.codigo.trim().toUpperCase();
  const [, umaRv, variasRv] = CLASSES_RV[f.classe];
  const totalRv = centavos(lerNumero(f.qtd) * lerNumero(f.preco));

  // monta as entradas do jeito escolhido
  const montarMovs = () => {
    const agora = Date.now();
    if (f.tipo === "rv") {
      const qtd = lerNumero(f.qtd), preco = lerNumero(f.preco);
      if (!codigo) return { erro: "Coloque o código, como ITSA4 ou MXRF11." };
      if (!(qtd > 0)) return { erro: `Coloque quantas ${variasRv} você comprou.` };
      if (!(preco > 0)) return { erro: `Coloque quanto pagou por ${umaRv}.` };
      if (f.data > hoje) return { erro: "A data não pode ser no futuro." };
      return { movs: [{ id: uid(), tipo: "aporte", data: f.data, valor: centavos(qtd * preco), qtd, preco, criado: agora }] };
    }
    if (f.tipo === "ipca") {
      const valor = lerNumero(f.valor);
      const qtd = lerNumero(f.qtd);
      if (!f.titulo) return { erro: "Escolha qual título do Tesouro." };
      if (!(valor > 0)) return { erro: "Coloque quanto você pagou." };
      // quantidade é opcional, mas se digitou algo que não é número, avisa (antes era ignorada calada)
      if (String(f.qtd ?? "").trim() && !(qtd > 0)) return { erro: "Não entendi a quantidade de títulos. Digite só números, como 1,25." };
      if (f.data > hoje) return { erro: "A data não pode ser no futuro." };
      return { movs: [{ id: uid(), tipo: "aporte", data: f.data, valor, ...(qtd > 0 ? { qtd } : {}), criado: agora }] };
    }
    if (!f.jaTenho) {
      const valor = lerNumero(f.valor);
      if (!(valor > 0)) return { erro: "Coloque quanto você guardou." };
      if (f.data > hoje) return { erro: "A data não pode ser no futuro." };
      return { movs: [{ id: uid(), tipo: "aporte", data: f.data, valor, criado: agora }] };
    }
    if (f.modo === "datas") {
      const movs = [];
      for (const [k, l] of f.linhas.entries()) {
        const valor = lerNumero(l.valor);
        if (!(valor > 0)) return { erro: `Coloque o valor da linha ${k + 1}.` };
        if (l.data > hoje) return { erro: `A data da linha ${k + 1} não pode ser no futuro.` };
        movs.push({ id: uid(), tipo: l.sinal === "+" ? "aporte" : "resgate", data: l.data, valor, criado: agora + k });
      }
      if (!movs.some((m) => m.tipo === "aporte")) return { erro: "Precisa ter pelo menos uma vez que você guardou." };
      return { movs };
    }
    const saldo = lerNumero(f.saldo), total = lerNumero(f.total);
    if (!(saldo > 0)) return { erro: "Coloque o saldo que o banco mostra hoje." };
    if (!(total > 0)) return { erro: "Coloque quanto você colocou no total." };
    if (!f.desde) return { erro: "Escolha desde quando o dinheiro está aplicado (pode ser aproximado)." };
    if (f.desde > hoje) return { erro: "A data de início não pode ser no futuro." };
    return {
      movs: [
        { id: uid(), tipo: "aporte", data: f.desde, valor: total, criado: agora },
        { id: uid(), tipo: "ajuste", data: hoje, saldo, criado: agora + 1 },
      ],
    };
  };

  const nomePadrao = () => {
    if (f.tipo === "cdi") return [PRODUTOS[f.produto], banco].filter(Boolean).join(" ");
    if (f.tipo === "rv") return codigo || "Ação";
    if (f.tipo === "selic") return mercado.tesouro?.titulos?.[f.tituloSelic]?.nome || "Tesouro Selic";
    return tituloIpca?.nome || "Tesouro IPCA+";
  };
  const montarInv = (movs) => {
    const base = { id: uid(), tipo: f.tipo, criado: Date.now(), nome: f.nome.trim() || nomePadrao(), movs };
    if (f.tipo === "cdi") {
      return { ...base, banco, pct: lerNumero(f.pct) || 100, produto: f.produto, liquidez: f.liquidez, ...(f.liquidez === "vencimento" && f.venc ? { venc: f.venc } : {}) };
    }
    if (f.tipo === "rv") {
      const corretora = f.corretora.trim();
      return { ...base, codigo, classe: f.classe, ...(corretora ? { corretora } : {}), cotacao: { preco: movs[0].preco, data: movs[0].data } };
    }
    if (f.tipo === "selic") {
      const t = mercado.tesouro?.titulos?.[f.tituloSelic];
      return { ...base, banco: "Tesouro Direto", spread: lerNumero(f.spread) || 0, ...(t ? { venc: t.venc } : {}) };
    }
    return { ...base, banco: "Tesouro Direto", titulo: f.titulo, ...(tituloIpca?.taxa ? { taxa: tituloIpca.taxa } : {}) };
  };

  // prévia: quanto isso vale hoje, pelas contas do app
  const previa = useMemo(() => {
    if (f.tipo === "rv") return null;
    const m = montarMovs();
    if (m.erro) return null;
    const r = simular(montarInv(m.movs), mercado);
    return r.semTaxa ? null : r;
  }, [f, mercado]); // eslint-disable-line react-hooks/exhaustive-deps

  const salvar = () => {
    const m = montarMovs();
    if (m.erro) return setErro(m.erro);
    if (f.tipo === "cdi" && String(f.pct).trim() && !(lerNumero(f.pct) > 0)) return setErro("Não entendi quanto rende. Digite só o número, como 100 ou 110.");
    if (f.tipo === "cdi" && f.liquidez === "vencimento" && f.venc && f.venc < hoje) return setErro("O vencimento já passou. Confira a data.");
    setErro("");
    onSalvar({ ...montarInv(m.movs), metaId: f.metaId || null });
  };

  /* ----- 1º passo (celular): escolher o caminho ----- */
  if (!grupo) {
    return (
      <div className="iv-fcol">
        <Topo titulo="Novo investimento" sub="O que você quer cadastrar?" onFechar={onFechar} />
        <div className="iv-ops">
          {CAMINHOS.map(([k, nome, desc, I, tn]) => (
            <button key={k} type="button" className="iv-op" onClick={() => escolherGrupo(k)}>
              <Tile icone={I} tinta={tn} size={48} />
              <span><b>{nome}{k === "rv" && <Novo />}</b><small>{desc}</small></span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
        <p className="iv-nota">Já tem o dinheiro aplicado há um tempo? No próximo passo dá pra lançar cada data ou só o saldo de hoje.</p>
      </div>
    );
  }

  const valorEData = (rotValor) => (
    <div className="iv-2c">
      <Cx rot={rotValor} id="iv-valor" sufixo=""><b className="iv-rs">R$</b><Texto id="iv-valor" numero valor={f.valor} dica="0,00" onChange={(x) => set("valor", x)} /></Cx>
      <Cx rot="Quando"><CampoData value={f.data} onChange={(d) => set("data", d)} rotulo="Quando" /></Cx>
    </div>
  );

  return (
    <div className="iv-fcol">
      <Topo titulo={larga ? "Novo investimento" : CAMINHOS.find((c) => c[0] === grupo)[1]} onVoltar={larga ? null : () => setGrupo(null)} onFechar={onFechar} />
      {larga && (
        <div className="iv-tipos3" role="group" aria-label="Tipo de investimento">
          {CAMINHOS.map(([k, nome, , I, tn]) => (
            <button key={k} type="button" className={grupo === k ? "on" : ""} aria-pressed={grupo === k} onClick={() => escolherGrupo(k)}>
              <Tile icone={I} tinta={tn} size={36} /><b>{nome}</b>
            </button>
          ))}
        </div>
      )}

      {f.tipo === "cdi" && (
        <>
          <div>
            <Rot>Banco</Rot>
            <Chips rotulo="Banco" className="iv-chips-rola" valor={f.banco} onChange={(b) => set("banco", b)} opcoes={[...BANCOS.map((b) => [b, b]), ["outro", "Outro"]]} />
            {f.banco === "outro" && <Cx rot="Qual banco" id="iv-banco" className="iv-cx-solta"><Texto id="iv-banco" valor={f.outroBanco} dica="Nome do banco" onChange={(x) => set("outroBanco", x)} /></Cx>}
          </div>
          <div>
            <Rot>O que é</Rot>
            <Seg rotulo="O que é" valor={f.produto} onChange={(p) => set("produto", p)} opcoes={Object.entries(PRODUTOS)} className="iv-seg-cheio" />
          </div>
          <div className="iv-rende">
            <Cx rot="Rende" id="iv-pct" sufixo="% do CDI"><Texto id="iv-pct" numero valor={f.pct} onChange={(x) => set("pct", x)} /></Cx>
            <Chips rotulo="Atalhos de quanto rende" valor={String(f.pct).trim()} onChange={(p) => set("pct", p)} opcoes={[["100", "100%"], ["110", "110%"]]} />
          </div>
          <div>
            <Rot>Quando dá pra sacar</Rot>
            <Seg rotulo="Quando dá pra sacar" valor={f.liquidez} onChange={(l) => set("liquidez", l)} opcoes={[["diaria", "Quando quiser"], ["vencimento", "Só no vencimento"]]} className="iv-seg-cheio" />
            {f.liquidez === "vencimento" && <Cx rot="Vence em (se souber)" className="iv-cx-solta"><CampoData value={f.venc} onChange={(d) => set("venc", d)} rotulo="Vence em" /></Cx>}
          </div>
        </>
      )}

      {grupo === "td" && (
        <>
          <Seg rotulo="Qual Tesouro" valor={f.tipo} onChange={(t) => set("tipo", t)} opcoes={[["selic", "Tesouro Selic"], ["ipca", "IPCA+, Renda+, Educa+"]]} className="iv-seg-cheio" />
          {f.tipo === "selic" ? (
            <>
              <Cx rot="Qual título" id="iv-tsel">
                <select id="iv-tsel" className="iv-in iv-sel" value={f.tituloSelic} onChange={(e) => set("tituloSelic", e.target.value)}>
                  <option value="">Tesouro Selic (qualquer vencimento)</option>
                  {selicTits.map(([k, x]) => <option key={k} value={k}>{x.nome}</option>)}
                </select>
              </Cx>
              <Cx rot="Selic +" id="iv-spread" sufixo="% ao ano"><Texto id="iv-spread" numero valor={f.spread} onChange={(x) => set("spread", x)} /></Cx>
              <p className="iv-nota">A taxa extra aparece na compra (ex.: "Selic + 0,05%"). Se não souber, deixe 0.</p>
            </>
          ) : (
            <>
              <Cx rot="Qual título" id="iv-tipca">
                <select id="iv-tipca" className="iv-in iv-sel" value={f.titulo} onChange={(e) => set("titulo", e.target.value)}>
                  <option value="">{ipcaTits.length ? "Escolha…" : "Carregando a lista do Tesouro…"}</option>
                  {ipcaTits.map(([k, x]) => <option key={k} value={k}>{x.nome} · hoje IPCA + {fmtNum(x.taxa)}%</option>)}
                </select>
              </Cx>
              {valorEData("Quanto paguei")}
              <Cx rot="Quantidade de títulos (se souber)" id="iv-qtd"><Texto id="iv-qtd" numero valor={f.qtd} dica="ex.: 0,35" onChange={(x) => set("qtd", x)} /></Cx>
              <p className="iv-nota">A quantidade aparece no app da corretora e deixa o valor exato. Sem ela, o Oink estima pelo preço do mês da compra.</p>
            </>
          )}
        </>
      )}

      {f.tipo === "rv" && (
        <>
          <div className="iv-2c">
            <Cx rot="Código" id="iv-codigo"><Texto id="iv-codigo" valor={f.codigo} dica="ITSA4" autoCapitalize="characters" onChange={(x) => set("codigo", x.toUpperCase())} /></Cx>
            <Cx rot="Corretora (se quiser)" id="iv-corretora"><Texto id="iv-corretora" valor={f.corretora} dica="Nubank" onChange={(x) => set("corretora", x)} /></Cx>
          </div>
          <Seg rotulo="O que é" valor={f.classe} onChange={(c) => set("classe", c)} opcoes={Object.entries(CLASSES_RV).map(([k, x]) => [k, x[0]])} className="iv-seg-cheio" />
          <div className="iv-2c">
            <Cx rot={`Quantas ${variasRv}`} id="iv-qtd"><Texto id="iv-qtd" numero valor={f.qtd} dica="0" onChange={(x) => set("qtd", x)} /></Cx>
            <Cx rot={`Preço por ${umaRv}`} id="iv-preco"><b className="iv-rs">R$</b><Texto id="iv-preco" numero valor={f.preco} dica="0,00" onChange={(x) => set("preco", x)} /></Cx>
          </div>
          <Cx rot="Quando comprei"><CampoData value={f.data} onChange={(d) => set("data", d)} rotulo="Quando comprei" /></Cx>
          <div className="iv-calc2">
            <span>Total da compra<small>{totalRv > 0 ? `${fmtQtd0(lerNumero(f.qtd))} × R$ ${fmt(lerNumero(f.preco))}` : "quantidade × preço"}</small></span>
            <b>R$ {fmt(totalRv)}</b>
          </div>
          <p className="iv-nota">O Oink não busca a cotação sozinho: quando quiser ver o valor de hoje, toque em "Atualizar cotação" no investimento.</p>
        </>
      )}

      {porTaxa && !f.jaTenho && valorEData("Quanto guardei")}

      {porTaxa && (
        <label className={"mc-chave iv-chave" + (f.jaTenho ? " on" : "")}>
          <span>Teve outros aportes ou resgates?<small>Lance cada data ou só o saldo de hoje</small></span>
          <input type="checkbox" checked={f.jaTenho} onChange={(e) => set("jaTenho", e.target.checked)} />
          <span className="mc-chave-trilho"><span /></span>
        </label>
      )}

      {porTaxa && f.jaTenho && (
        <>
          <div className="iv-modo" role="group" aria-label="Como você quer cadastrar">
            <button type="button" className={f.modo === "datas" ? "on" : ""} aria-pressed={f.modo === "datas"} onClick={() => set("modo", "datas")}>Com as datas<small>Exato. Pego no extrato do banco</small></button>
            <button type="button" className={f.modo === "saldo" ? "on" : ""} aria-pressed={f.modo === "saldo"} onClick={() => set("modo", "saldo")}>Só o saldo de hoje<small>Rápido. O imposto fica aproximado</small></button>
          </div>
          {f.modo === "datas" ? (
            <div className="iv-linhas">
              <Rot>Cada vez que guardou (+) ou tirou (−)</Rot>
              {f.linhas.map((l, k) => (
                <div key={l.id} className="iv-linha-mov">
                  <button type="button" className={"iv-sinal " + (l.sinal === "+" ? "mais" : "menos")} aria-label={l.sinal === "+" ? "Guardei (toque pra trocar)" : "Tirei (toque pra trocar)"}
                    onClick={() => setLinha(l.id, "sinal", l.sinal === "+" ? "−" : "+")}>{l.sinal}</button>
                  <CampoData value={l.data} onChange={(d) => setLinha(l.id, "data", d)} rotulo={`Data da linha ${k + 1}`} />
                  <input className="iv-in iv-in-so" inputMode="decimal" aria-label={`Valor da linha ${k + 1}`} value={l.valor} placeholder="0,00" onChange={(e) => setLinha(l.id, "valor", e.target.value)} />
                  <button type="button" className="iv-tirar" aria-label="Tirar esta linha" disabled={f.linhas.length === 1}
                    onClick={() => set("linhas", f.linhas.filter((x) => x.id !== l.id))}><X size={16} /></button>
                </div>
              ))}
              <button type="button" className="iv-bt iv-bt-s iv-bt-peq" onClick={() => set("linhas", [...f.linhas, { id: uid(), sinal: "+", data: hoje, valor: "" }])}><Plus size={17} /> Outra data</button>
            </div>
          ) : (
            <>
              <div className="iv-2c">
                <Cx rot="Saldo hoje no banco" id="iv-saldo"><b className="iv-rs">R$</b><Texto id="iv-saldo" numero valor={f.saldo} dica="0,00" onChange={(x) => set("saldo", x)} /></Cx>
                <Cx rot="Quanto coloquei" id="iv-total"><b className="iv-rs">R$</b><Texto id="iv-total" numero valor={f.total} dica="0,00" onChange={(x) => set("total", x)} /></Cx>
              </div>
              <Cx rot="Desde quando, mais ou menos"><CampoData value={f.desde} onChange={(d) => set("desde", d)} rotulo="Desde quando" /></Cx>
              <p className="iv-nota">O Oink começa do saldo que você informou e calcula daqui pra frente. A data ajuda a estimar o imposto (22,5% até 6 meses, 20% até 1 ano…).</p>
            </>
          )}
        </>
      )}

      {previa && (f.jaTenho || f.tipo === "ipca" || f.data < hoje) && (
        <div className="iv-calc2">
          <span>O Oink calculou hoje<small>{f.tipo === "ipca" ? "pelo preço oficial do Tesouro" : "confira com o app do banco"}</small></span>
          <b>R$ {fmt(previa.bruto)}</b>
        </div>
      )}

      <Cx rot="Nome (se quiser outro)" id="iv-nome"><Texto id="iv-nome" valor={f.nome} dica={nomePadrao()} onChange={(x) => set("nome", x)} /></Cx>
      <MetaChips doc={doc} valor={f.metaId} onChange={(id) => set("metaId", id)} onNovaMeta={onNovaMeta} />
      {erro && <div className="mc-erro" role="alert">{erro}</div>}
      <button type="button" className="iv-bt iv-bt-p iv-bt-fim" onClick={salvar}><span>Guardar {f.nome.trim() || nomePadrao()}</span></button>
    </div>
  );
}

/* ---------------- guardar mais / resgatar / ajustar / corrigir um registro ---------------- */

export function FormMov({ x, tipo, mov, mercado, onFechar, onSalvar, onExcluir }) {
  const { inv, r } = x;
  const rv = inv.tipo === "rv";
  const [, umaRv, variasRv] = CLASSES_RV[inv.classe] || CLASSES_RV.acao;
  const hoje = hojeISO();
  const [f, setF] = useState(() => ({
    valor: mov ? fmt(tipo === "ajuste" ? mov.saldo : mov.valor) : "",
    data: mov ? mov.data : hoje,
    qtd: mov?.qtd ? fmtQtd(mov.qtd) : "",
    preco: !mov ? "" : fmt(Number(mov.preco) > 0 ? mov.preco : Number(mov.qtd) > 0 ? mov.valor / mov.qtd : 0),
  }));
  const [erro, setErro] = useState("");
  const [armado, setArmado] = useState(false);
  const set = (k, val) => setF((o) => ({ ...o, [k]: val }));
  const titulo = rv
    ? { aporte: mov ? "Corrigir: comprei" : "Comprar mais", resgate: mov ? "Corrigir: vendi" : "Vender" }[tipo]
    : { aporte: mov ? "Corrigir: guardei" : "Guardar mais", resgate: mov ? "Corrigir: resgatei" : "Resgatar", ajuste: mov ? "Corrigir ajuste" : "Ajustar com o banco" }[tipo];
  const totalRv = centavos(lerNumero(f.qtd) * lerNumero(f.preco));

  const salvar = () => {
    const base = mov ? { ...mov } : { id: uid(), tipo, criado: Date.now() };
    if (f.data > hoje) return setErro("A data não pode ser no futuro.");
    if (rv) {
      const qtd = lerNumero(f.qtd), preco = lerNumero(f.preco);
      if (!(qtd > 0)) return setErro(`Coloque quantas ${variasRv}.`);
      if (!(preco > 0)) return setErro(`Coloque o preço por ${umaRv}.`);
      if (tipo === "resgate" && !mov) {
        const tinha = simular(inv, mercado, f.data).qtd;
        if (qtd > tinha + 1e-9) return setErro(`Nessa data você tinha ${fmtQtd0(tinha)} ${tinha === 1 ? umaRv : variasRv}. Confira a quantidade.`);
      }
      return onSalvar({ ...base, data: f.data, valor: centavos(qtd * preco), qtd, preco });
    }
    const valor = lerNumero(f.valor);
    const qtd = lerNumero(f.qtd);
    if (!(valor > 0)) return setErro("Coloque um valor maior que zero.");
    // quantidade é opcional, mas se digitou algo que não é número, avisa (antes apagava a quantidade calada)
    if (String(f.qtd ?? "").trim() && !(qtd > 0)) return setErro("Não entendi a quantidade de títulos. Digite só números, como 1,25.");
    if (tipo === "resgate" && !mov) {
      const naData = simular(inv, mercado, f.data).bruto;
      if (valor > naData + 0.05) return setErro(`Nessa data o investimento valia R$ ${fmt(naData)}. Confira o valor.`);
    }
    const novo = tipo === "ajuste" ? { ...base, data: f.data, saldo: valor } : { ...base, data: f.data, valor };
    if (inv.tipo === "ipca") { if (qtd > 0) novo.qtd = qtd; else delete novo.qtd; }
    return onSalvar(novo);
  };

  return (
    <div className="iv-fcol">
      <Topo titulo={titulo} sub={inv.nome} onFechar={onFechar} />
      {tipo === "ajuste" && (
        <p className="iv-nota">Abra o app do banco e coloque o saldo que aparece lá. O Oink passa a calcular a partir desse valor (o que você guardou não muda).
          Hoje o Oink calcula R$ {fmt(r.bruto)}.</p>
      )}
      {rv ? (
        <>
          <div className="iv-2c">
            <Cx rot={`Quantas ${variasRv}`} id="iv-mqtd"><Texto id="iv-mqtd" numero autoFocus valor={f.qtd} dica="0" onChange={(v) => set("qtd", v)} /></Cx>
            <Cx rot={`Preço por ${umaRv}`} id="iv-mpreco"><b className="iv-rs">R$</b><Texto id="iv-mpreco" numero valor={f.preco} dica="0,00" onChange={(v) => set("preco", v)} /></Cx>
          </div>
          <Cx rot="Quando"><CampoData value={f.data} onChange={(d) => set("data", d)} rotulo="Quando" /></Cx>
          <div className="iv-calc2">
            <span>{tipo === "resgate" ? "Total da venda" : "Total da compra"}<small>quantidade × preço</small></span>
            <b>R$ {fmt(totalRv)}</b>
          </div>
          {tipo === "resgate" && !mov && <p className="iv-nota">Você tem {fmtQtd0(r.qtd)} {r.qtd === 1 ? umaRv : variasRv}. A venda sai das mais antigas primeiro. O imposto da venda o Oink não calcula.</p>}
        </>
      ) : (
        <>
          <div className="iv-2c">
            <Cx rot={tipo === "ajuste" ? "Saldo no banco" : tipo === "resgate" ? "Quanto tirei" : "Quanto guardei"} id="iv-mvalor">
              <b className="iv-rs">R$</b><Texto id="iv-mvalor" numero autoFocus valor={f.valor} dica="0,00" onChange={(v) => set("valor", v)} />
            </Cx>
            <Cx rot="Quando"><CampoData value={f.data} onChange={(d) => set("data", d)} rotulo="Quando" /></Cx>
          </div>
          {inv.tipo === "ipca" && tipo !== "ajuste" && (
            <Cx rot="Quantidade de títulos (se souber)" id="iv-mqtd"><Texto id="iv-mqtd" numero valor={f.qtd} dica="ex.: 0,12" onChange={(v) => set("qtd", v)} /></Cx>
          )}
          {tipo === "resgate" && !mov && (
            <p className="iv-nota">Hoje vale R$ {fmt(r.bruto)} (R$ {fmt(r.liquido)} já sem imposto). O resgate sai do dinheiro mais antigo primeiro, igual ao banco.</p>
          )}
        </>
      )}
      {erro && <div className="mc-erro" role="alert">{erro}</div>}
      <div className="iv-fbts">
        {mov && <Apagar armado={armado} onClick={() => (armado ? onExcluir(mov.id) : setArmado(true))} />}
        <button type="button" className="iv-bt iv-bt-p" onClick={salvar}>
          <Check size={19} strokeWidth={2.6} /> {mov ? "Salvar" : tipo === "ajuste" ? "Ajustar" : tipo === "resgate" ? (rv ? "Registrar venda" : "Registrar resgate") : rv ? "Comprar" : "Guardar"}
        </button>
      </div>
    </div>
  );
}

/* ---------------- cotação à mão (ação, FII, ETF) ---------------- */

export function FormCotacao({ x, onFechar, onSalvar }) {
  const { inv, r } = x;
  const [, umaRv, variasRv] = CLASSES_RV[inv.classe] || CLASSES_RV.acao;
  const hoje = hojeISO();
  const [preco, setPreco] = useState(inv.cotacao?.preco ? fmt(inv.cotacao.preco) : "");
  const [data, setData] = useState(hoje);
  const [erro, setErro] = useState("");
  const p = lerNumero(preco);
  const salvar = () => {
    if (!(p > 0)) return setErro(`Coloque quanto vale cada ${umaRv} hoje.`);
    if (data > hoje) return setErro("A data não pode ser no futuro.");
    return onSalvar({ preco: p, data });
  };
  return (
    <div className="iv-fcol">
      <Topo titulo="Atualizar cotação" sub={inv.nome} onFechar={onFechar} />
      <p className="iv-nota">Olhe na corretora quanto está valendo cada {umaRv} e coloque aqui.
        {inv.cotacao?.data ? ` A última que você colocou foi R$ ${fmt(inv.cotacao.preco)}, em ${brData(inv.cotacao.data)}.` : ""}</p>
      <div className="iv-2c">
        <Cx rot={`Preço por ${umaRv}`} id="iv-cot"><b className="iv-rs">R$</b><Texto id="iv-cot" numero autoFocus valor={preco} dica="0,00" onChange={setPreco} /></Cx>
        <Cx rot="Cotação de"><CampoData value={data} onChange={setData} rotulo="Cotação de" /></Cx>
      </div>
      <div className="iv-calc2">
        <span>Fica valendo<small>{fmtQtd0(r.qtd)} {r.qtd === 1 ? umaRv : variasRv} × R$ {fmt(p)}</small></span>
        <b>R$ {fmt(r.qtd * p)}</b>
      </div>
      {erro && <div className="mc-erro" role="alert">{erro}</div>}
      <button type="button" className="iv-bt iv-bt-p" onClick={salvar}><Check size={19} strokeWidth={2.6} /> Salvar cotação</button>
    </div>
  );
}

/* ---------------- editar o investimento ---------------- */

export function FormEditar({ inv, doc, mercado, metaCriada, onNovaMeta, onFechar, onSalvar, onExcluir }) {
  const [f, setF] = useState({
    nome: inv.nome || "", banco: inv.banco || "", pct: fmtNum(inv.pct ?? 100), spread: fmtNum(inv.spread ?? 0), titulo: inv.titulo || "",
    produto: inv.produto || "", liquidez: inv.liquidez || "", venc: inv.venc || "",
    codigo: inv.codigo || "", classe: inv.classe || "acao", corretora: inv.corretora || "", metaId: inv.metaId || "",
  });
  const [erro, setErro] = useState("");
  const [armado, setArmado] = useState(false);
  const set = (k, val) => setF((o) => ({ ...o, [k]: val }));
  useMetaCriada(metaCriada, (id) => set("metaId", id));
  const ipcaTits = titulosTesouro(mercado, TIPOS_IPCA);

  const salvar = () => {
    if (!f.nome.trim()) return setErro("Dê um nome pro investimento.");
    const novo = { ...inv, nome: f.nome.trim(), metaId: f.metaId || null };
    if (inv.tipo === "cdi") {
      if (String(f.pct).trim() && !(lerNumero(f.pct) > 0)) return setErro("Não entendi quanto rende. Digite só o número, como 100 ou 110.");
      novo.banco = f.banco.trim();
      novo.pct = lerNumero(f.pct) || 100;
      // só rótulos: a conta do rendimento não muda com eles
      if (f.produto) novo.produto = f.produto;
      if (f.liquidez) novo.liquidez = f.liquidez;
      if (f.liquidez === "vencimento" && f.venc) novo.venc = f.venc; else delete novo.venc;
    }
    if (inv.tipo === "selic") novo.spread = lerNumero(f.spread) || 0;
    if (inv.tipo === "ipca" && f.titulo) {
      novo.titulo = f.titulo;
      const t = mercado.tesouro?.titulos?.[f.titulo];
      if (t?.taxa && f.titulo !== inv.titulo) novo.taxa = t.taxa;
    }
    if (inv.tipo === "rv") {
      if (!f.codigo.trim()) return setErro("Coloque o código, como ITSA4 ou MXRF11.");
      novo.codigo = f.codigo.trim().toUpperCase();
      novo.classe = f.classe;
      if (f.corretora.trim()) novo.corretora = f.corretora.trim(); else delete novo.corretora;
    }
    return onSalvar(novo);
  };

  return (
    <div className="iv-fcol">
      <Topo titulo="Editar investimento" sub={GRUPOS[inv.tipo === "rv" ? "rv" : inv.tipo === "cdi" ? "rf" : "td"].nome} onFechar={onFechar} />
      <Cx rot="Nome" id="iv-enome"><Texto id="iv-enome" valor={f.nome} onChange={(v) => set("nome", v)} /></Cx>
      {inv.tipo === "cdi" && (
        <>
          <div className="iv-2c">
            <Cx rot="Banco" id="iv-ebanco"><Texto id="iv-ebanco" valor={f.banco} onChange={(v) => set("banco", v)} /></Cx>
            <Cx rot="Rende" id="iv-epct" sufixo="% do CDI"><Texto id="iv-epct" numero valor={f.pct} onChange={(v) => set("pct", v)} /></Cx>
          </div>
          <div>
            <Rot>O que é</Rot>
            <Seg rotulo="O que é" valor={f.produto} onChange={(p) => set("produto", p)} opcoes={Object.entries(PRODUTOS)} className="iv-seg-cheio" />
          </div>
          <div>
            <Rot>Quando dá pra sacar</Rot>
            <Seg rotulo="Quando dá pra sacar" valor={f.liquidez} onChange={(l) => set("liquidez", l)} opcoes={[["diaria", "Quando quiser"], ["vencimento", "Só no vencimento"]]} className="iv-seg-cheio" />
            {f.liquidez === "vencimento" && <Cx rot="Vence em (se souber)" className="iv-cx-solta"><CampoData value={f.venc} onChange={(d) => set("venc", d)} rotulo="Vence em" /></Cx>}
          </div>
        </>
      )}
      {inv.tipo === "selic" && <Cx rot="Selic +" id="iv-espread" sufixo="% ao ano"><Texto id="iv-espread" numero valor={f.spread} onChange={(v) => set("spread", v)} /></Cx>}
      {inv.tipo === "ipca" && (
        <Cx rot="Qual título" id="iv-etit">
          <select id="iv-etit" className="iv-in iv-sel" value={f.titulo} onChange={(e) => set("titulo", e.target.value)}>
            {!ipcaTits.some(([k]) => k === f.titulo) && <option value={f.titulo}>{f.titulo.replace("|", " ")}</option>}
            {ipcaTits.map(([k, t]) => <option key={k} value={k}>{t.nome}</option>)}
          </select>
        </Cx>
      )}
      {inv.tipo === "rv" && (
        <>
          <div className="iv-2c">
            <Cx rot="Código" id="iv-ecodigo"><Texto id="iv-ecodigo" valor={f.codigo} autoCapitalize="characters" onChange={(v) => set("codigo", v.toUpperCase())} /></Cx>
            <Cx rot="Corretora (se quiser)" id="iv-ecorretora"><Texto id="iv-ecorretora" valor={f.corretora} onChange={(v) => set("corretora", v)} /></Cx>
          </div>
          <Seg rotulo="O que é" valor={f.classe} onChange={(c) => set("classe", c)} opcoes={Object.entries(CLASSES_RV).map(([k, c]) => [k, c[0]])} className="iv-seg-cheio" />
        </>
      )}
      <MetaChips doc={doc} valor={f.metaId} onChange={(id) => set("metaId", id)} onNovaMeta={onNovaMeta} />
      {erro && <div className="mc-erro" role="alert">{erro}</div>}
      <div className="iv-fbts">
        <Apagar armado={armado} onClick={() => (armado ? onExcluir() : setArmado(true))} />
        <button type="button" className="iv-bt iv-bt-p" onClick={salvar}><Check size={19} strokeWidth={2.6} /> Salvar</button>
      </div>
      {armado && <p className="iv-nota" style={{ textAlign: "center" }}>Apaga o investimento e o extrato dele. Dá pra desfazer logo depois, e uma cópia fica no registro de atividades.</p>}
    </div>
  );
}

/* ---------------- a meta: criar e editar no mesmo lugar ---------------- */

// meta = a que está sendo editada (ou null pra criar). curta = só nome e valor (aberta de dentro de outro formulário).
export function FormMeta({ doc, meta, curta, onFechar, onSalvar, onExcluir }) {
  const ativos = doc.investimentos.filter((i) => !i.arquivado);
  const [id] = useState(() => meta?.id || uid());
  const [nome, setNome] = useState(meta?.nome || "");
  const [alvo, setAlvo] = useState(meta ? fmt(meta.alvo) : "");
  const [marcados, setMarcados] = useState(() => new Set(ativos.filter((i) => meta && i.metaId === meta.id).map((i) => i.id)));
  const [erro, setErro] = useState("");
  const [armado, setArmado] = useState(false);
  const nomeDaMeta = (mid) => doc.metas.find((m) => m.id === mid)?.nome;
  const alternar = (iid) => setMarcados((s) => { const n = new Set(s); if (n.has(iid)) n.delete(iid); else n.add(iid); return n; });

  const salvar = () => {
    const valor = lerNumero(alvo);
    if (!nome.trim()) return setErro("Dê um nome pra meta.");
    if (!(valor > 0)) return setErro("Coloque quanto quer juntar.");
    return onSalvar({ ...(meta || {}), id, nome: nome.trim(), alvo: valor }, curta ? null : [...marcados]);
  };

  return (
    <div className="iv-fcol">
      <Topo titulo={meta ? "Editar meta" : "Nova meta"} onFechar={onFechar} />
      <Cx rot="Nome" id="iv-mnome"><Texto id="iv-mnome" autoFocus={!meta} valor={nome} dica="Reserva de emergência" onChange={setNome} /></Cx>
      <Cx rot="Quanto quer juntar" id="iv-malvo"><b className="iv-rs">R$</b><Texto id="iv-malvo" numero valor={alvo} dica="5.000,00" onChange={setAlvo} /></Cx>
      {!curta && ativos.length > 0 && (
        <div>
          <Rot>O que conta para esta meta</Rot>
          <div className="iv-marcas">
            {ativos.map((i) => {
              const on = marcados.has(i.id);
              const outra = i.metaId && i.metaId !== id ? nomeDaMeta(i.metaId) : null;
              return (
                <button key={i.id} type="button" className={"iv-marcar" + (on ? " on" : "")} role="checkbox" aria-checked={on} onClick={() => alternar(i.id)}>
                  <TileInv inv={i} size={36} />
                  <span className="iv-ln-txt"><b>{i.nome}</b>{outra && <small>{on ? `sai de ${outra}` : `hoje conta para ${outra}`}</small>}</span>
                  <span className="iv-marca">{on && <Check size={15} strokeWidth={3} />}</span>
                </button>
              );
            })}
          </div>
          <p className="iv-nota">Cada investimento conta para uma meta só. Marcar aqui tira da outra.</p>
        </div>
      )}
      {erro && <div className="mc-erro" role="alert">{erro}</div>}
      <div className="iv-fbts">
        {meta && onExcluir && <Apagar armado={armado} texto="Apagar meta" onClick={() => (armado ? onExcluir() : setArmado(true))} />}
        <button type="button" className="iv-bt iv-bt-p" onClick={salvar}><Check size={19} strokeWidth={2.6} /> {meta ? "Salvar meta" : "Criar meta"}</button>
      </div>
      {armado && <p className="iv-nota" style={{ textAlign: "center" }}>Apaga só a meta. Os investimentos continuam aí, sem meta.</p>}
    </div>
  );
}

/* ---------------- trocar a meta de um investimento (um toque já guarda) ---------------- */

export function FormLigar({ inv, doc, onNovaMeta, onFechar, onEscolher }) {
  return (
    <div className="iv-fcol">
      <Topo titulo="Conta para a meta" sub={inv.nome} onFechar={onFechar} />
      <div className="iv-marcas">
        {[...doc.metas, null].map((m, i) => {
          const on = (inv.metaId || null) === (m ? m.id : null) || (!m && !doc.metas.some((x) => x.id === inv.metaId));
          return (
            <button key={m ? m.id : "sem"} type="button" className={"iv-marcar" + (on ? " on" : "")} role="radio" aria-checked={on} onClick={() => onEscolher(m ? m.id : null)}>
              {m ? <TileMeta i={i} size={36} /> : <span className="iv-tl iv-tn-cinza" style={{ width: 36, height: 36, borderRadius: 12 }} aria-hidden="true"><X size={18} /></span>}
              <span className="iv-ln-txt"><b>{m ? m.nome : "Sem meta"}</b>{m && <small>quer juntar {fmt(m.alvo)}</small>}</span>
              <span className="iv-marca">{on && <Check size={15} strokeWidth={3} />}</span>
            </button>
          );
        })}
      </div>
      <p className="iv-nota">Cada investimento conta para uma meta só.</p>
      <button type="button" className="iv-bt iv-bt-s" onClick={onNovaMeta}><Plus size={18} /> Nova meta</button>
    </div>
  );
}
