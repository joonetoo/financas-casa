// Peças de tela da aba Investimentos (dezembro de 2026): quadradinho do investimento, linha da lista,
// linha da meta, botão de duas ou três opções com a pílula que desliza. Só aparência: nada aqui grava.
import React from "react";
import { Cofre, Nota, Predios, Predio, Barras, Hourglass, Target } from "../visual/Icone.jsx";
import { NumeroRola } from "../visual/NumeroRola.jsx";
import { usePilula } from "../tema.jsx";
import { fmt, fmtSinal, fmtQtd, CLASSES_RV } from "./logica.js";

export const fmtNum = (n) => Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
export const diaMes = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : "");
// "74%" quando é bastante, "0,7%" quando é pouquinho
export const pctCurta = (p) => (Math.abs(p) * 100).toLocaleString("pt-BR", { minimumFractionDigits: Math.abs(p) >= 0.1 ? 0 : 1, maximumFractionDigits: Math.abs(p) >= 0.1 ? 0 : 1 }) + "%";
export const pct1 = (p) => (Math.abs(p) * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";

export const PRODUTOS = { caixinha: "Caixinha", rdb: "RDB", cdb: "CDB" };

// desenho e cor suave de cada investimento (pelo tipo; no CDB e no FII, pelo detalhe)
export function aparencia(inv) {
  if (inv.tipo === "rv") return inv.classe === "fii" ? [Predio, "pes"] : [Barras, "ceu"];
  if (inv.tipo === "ipca") return [Hourglass, "man"];
  if (inv.tipo === "selic") return [Predios, "man"];
  return [inv.produto === "cdb" ? Nota : Cofre, "men"];
}
export function Tile({ icone: I, tinta, size = 40 }) {
  return (
    <span className={"iv-tl iv-tn-" + tinta} style={{ width: size, height: size, borderRadius: Math.round(size * 0.34) }} aria-hidden="true">
      <I size={Math.round(size * 0.56)} />
    </span>
  );
}
export function TileInv({ inv, size }) {
  const [I, tn] = aparencia(inv);
  return <Tile icone={I} tinta={tn} size={size} />;
}
// cada meta ganha uma cor pela ordem em que foi criada
const TINTAS_META = ["men", "rosa", "ceu", "man", "lil", "pes"];
export const TileMeta = ({ i = 0, size }) => <Tile icone={Target} tinta={TINTAS_META[i % TINTAS_META.length]} size={size} />;

// a linha miúda embaixo do nome
export function subtitulo(inv, r) {
  if (inv.tipo === "cdi") {
    const prod = PRODUTOS[inv.produto];
    const jaDiz = prod && String(inv.nome || "").toLowerCase().includes(prod.toLowerCase());
    return [inv.banco, prod && !jaDiz ? prod : "", `${fmtNum(inv.pct || 100)}% do CDI`,
      inv.liquidez === "vencimento" && inv.venc ? `vence ${inv.venc.slice(0, 4)}` : ""].filter(Boolean).join(" · ");
  }
  if (inv.tipo === "selic") return `Selic${Number(inv.spread) ? ` + ${fmtNum(inv.spread)}%` : ""}${inv.venc ? ` · vence ${inv.venc.slice(0, 4)}` : ""}`;
  if (inv.tipo === "rv") {
    const [rot, uma, varias] = CLASSES_RV[inv.classe] || CLASSES_RV.acao;
    const q = r ? r.qtd : 0;
    return [inv.classe && inv.classe !== "acao" ? rot : "", `${fmtQtd0(q)} ${q === 1 ? uma : varias}`,
      inv.cotacao?.data ? `cotação de ${diaMes(inv.cotacao.data)}` : "sem cotação"].filter(Boolean).join(" · ");
  }
  const [tipo, venc] = String(inv.titulo || "").split("|");
  // Renda+ e Educa+: o ano do nome é o 1º pagamento; o "vencimento" é o último
  const ano = venc ? +venc.slice(0, 4) : 0;
  const quando = !venc ? "" : tipo === "Renda+" ? `paga de ${ano - 19} a ${ano}` : tipo === "Educa+" ? `paga de ${ano - 4} a ${ano}` : `vence ${ano}`;
  return [inv.taxa ? `IPCA + ${fmtNum(inv.taxa)}%` : "Tesouro Direto", quando].filter(Boolean).join(" · ");
}
// quantidade sem casas sobrando: "20", "0,35"
export const fmtQtd0 = (q) => (Number(q) || 0).toLocaleString("pt-BR", { maximumFractionDigits: 4 });

// número grande: "R$" menor, a parte inteira rolando e os centavos menores
export function Grande({ valor, oculto, className = "" }) {
  const [inteiro, centavos] = fmt(valor).split(",");
  return (
    <span className={"iv-grande " + className}>
      <small>R$</small>
      <NumeroRola texto={oculto ? "••••" : inteiro} />
      {!oculto && <small><NumeroRola texto={"," + centavos} /></small>}
    </span>
  );
}

// uma linha da lista: o que é, quanto vale e quanto rendeu
export function LinhaInv({ x, v, oculto, on, onClick, size = 40, direita }) {
  const { inv, r } = x;
  return (
    <button type="button" className={"iv-ln iv-it" + (on ? " on" : "")} onClick={onClick}>
      <TileInv inv={inv} size={size} />
      <span className="iv-ln-txt"><b>{inv.nome}</b><small>{subtitulo(inv, r)}</small></span>
      {direita || (
        <span className="iv-ln-val">
          <b>{v(r.bruto)}</b>
          <small className={r.ganho < -0.004 ? "neg" : ""}>{oculto ? "••••" : fmtSinal(r.ganho)}{r.custo > 0 && !oculto ? ` · ${pct1(r.ganho / r.custo)}` : ""}</small>
        </span>
      )}
    </button>
  );
}

// barra de progresso da meta (dourada quando bateu)
export const Barra = ({ pct, alta }) => (
  <span className={"iv-barra" + (alta ? " alta" : "")}><i className={pct >= 1 ? "ouro" : ""} style={{ "--p": Math.max(pct, 0.012) }} /></span>
);

// a meta em uma linha: nome, %, barra, "tem X de Y · faltam Z" e, se pedir, o que conta pra ela
export function MetaLinha({ m, i, v, oculto, contam, onClick, size = 34 }) {
  const corpo = (
    <>
      <TileMeta i={i} size={size} />
      <span className="iv-ml-txt">
        <span className="iv-ml-top"><b>{m.meta.nome}</b><em>{pctCurta(m.pct)}</em></span>
        <Barra pct={m.pct} />
        <small>
          {v(m.valor)} de {v(m.alvo)}
          {m.pct >= 1 ? " · meta batida!" : oculto ? "" : ` · faltam ${fmt(m.falta)}`}
        </small>
        {contam && <small>{m.itens.length ? "Contam: " + m.itens.map((x) => x.inv.nome).join(", ") : "Nenhum investimento conta ainda"}</small>}
      </span>
    </>
  );
  return onClick ? <button type="button" className="iv-ml" onClick={onClick}>{corpo}</button> : <div className="iv-ml">{corpo}</div>;
}

// duas ou três opções lado a lado, com a pílula que desliza (a mesma do app todo)
export function Seg({ opcoes, valor, onChange, rotulo, className = "", deps = [] }) {
  const [ref, pil] = usePilula([valor, ...deps]);
  return (
    <div className={"iv-seg " + className} role="group" aria-label={rotulo} ref={ref} style={{ gridTemplateColumns: `repeat(${opcoes.length},minmax(0,1fr))` }}>
      <span className="iv-seg-pil" data-pilula style={pil} />
      {opcoes.map(([k, t]) => (
        <button key={k} type="button" className={valor === k ? "on" : ""} data-on={valor === k ? "1" : undefined} aria-pressed={valor === k} onClick={() => onChange(k)}>{t}</button>
      ))}
    </div>
  );
}

// etiqueta "novo" (o que ainda não existia no app)
export const Novo = () => <span className="iv-novo">novo</span>;
