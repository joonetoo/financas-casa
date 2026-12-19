// Aparência de época (aprovada pelo Joel em 2026-12-14, quadro "Oink · Avisos de Natal e Ano novo"):
//   Natal (01/12 a 26/12): o lima dos botões vira vermelho de Natal, pisca-pisca na borda de cima do cartão verde
//                          e gorrinho no porquinho do logo.
//   Ano novo (27/12 a 06/01): o lima vira champanhe e entram balões, serpentinas e confete no FUNDO do app (atrás dos cards).
//   Depois de 06/01 volta tudo ao normal. Datas em src/festas.js (data do aparelho, repete todo ano).
// Só aparência: nada aqui lê ou grava dado. Com "reduzir movimento", tudo aparece parado e aceso.
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { aparenciaDoDia } from "../festas.js";
import { GORRO_LOGO, FUNDO_ANO, CSS_FUNDO_ANO } from "./arte.js";
import { IconeOink } from "../tema.jsx";

const EpocaCtx = createContext(null);
export const useEpocaAtual = () => useContext(EpocaCtx);

// a época de agora; confere de novo ao voltar pro app e a cada minuto (app aberto na virada do dia)
export function useEpoca() {
  const [epoca, setEpoca] = useState(() => aparenciaDoDia());
  useEffect(() => {
    const conferir = () => setEpoca(aparenciaDoDia());
    const vis = () => { if (document.visibilityState === "visible") conferir(); };
    document.addEventListener("visibilitychange", vis);
    const iv = setInterval(conferir, 60000);
    return () => { document.removeEventListener("visibilitychange", vis); clearInterval(iv); };
  }, []);
  useEffect(() => {
    const raiz = document.documentElement;
    if (epoca) raiz.dataset.epoca = epoca;
    else delete raiz.dataset.epoca;
    return () => { delete raiz.dataset.epoca; };
  }, [epoca]);
  return epoca;
}

export function EpocaProvider({ epoca, children }) {
  return <EpocaCtx.Provider value={epoca}>{children}</EpocaCtx.Provider>;
}

export function EpocaStyles() {
  return (
    <style>{`
/* cor de destaque da época: troca o lima de botão, pago, "+" e Salvar (o que é legenda/gráfico usa --o-lima-base e não muda) */
html[data-epoca="natal"][data-tema="claro"]{--o-lima:#C7343D;--o-lima-ink:#FFF7F0}
html[data-epoca="natal"][data-tema="escuro"]{--o-lima:#DC4750;--o-lima-ink:#FFF7F0}
html[data-epoca="ano"][data-tema="claro"]{--o-lima:#DDBB72;--o-lima-ink:#3A2A0B}
html[data-epoca="ano"][data-tema="escuro"]{--o-lima:#E6C88A;--o-lima-ink:#33250A}

/* pisca-pisca: acende lâmpada por lâmpada ao abrir, depois só pisca devagar */
.fx-pisca{position:absolute;pointer-events:none;overflow:visible;z-index:2;color:#3F5A4B}
html[data-tema="escuro"] .fx-pisca{color:#56705F}
.fx-lp{transform-box:fill-box;animation:fx-k-acende .35s ease backwards,fx-k-pisca-l 3.2s ease-in-out infinite}
@keyframes fx-k-acende{from{opacity:.15}}
@keyframes fx-k-pisca-l{0%,100%{opacity:1}50%{opacity:.5}}

/* gorrinho no porquinho do logo */
.fx-logo{position:relative;display:inline-flex;flex-shrink:0}
.fx-logo-gorro{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
.fx-logo-txt .oink-logo{font-size:27px;color:var(--o-ink)}
.fx-logo-txt .fx-logo-gorro{left:-31px;top:-17px}
.fx-logo-gorro .fx-gorro,.fx-logo-gorro .fx-gorro-mexe{transform-box:fill-box;transform-origin:67% 87%}
.fx-logo-gorro .fx-gorro{animation:fx-k-gorro-logo .55s cubic-bezier(.16,1,.3,1) 1.4s both}
@keyframes fx-k-gorro-logo{from{opacity:0;transform:translateY(-34px) rotate(-14deg)}}

/* fundo do Ano novo: fica atrás de tudo (a casca do app vira um contexto isolado e a camada fica com z-index -1) */
.fx-com-fundo{position:relative;isolation:isolate}
.fx-fundo-ano{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;overflow:hidden}
.fx-fundo-ano svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
${CSS_FUNDO_ANO}

@media (prefers-reduced-motion: reduce){
  .fx-lp,.fx-logo-gorro .fx-gorro,.fx-fundo-ano .fx-bal,.fx-fundo-ano .fx-serp{animation:none!important}
}
`}</style>
  );
}

/* ---------------- pisca-pisca (mesmo desenho do quadro, no tamanho do cartão) ---------------- */

const CORES_NATAL = ["#CFE35A", "#FF8BA5", "#FFF1CF", "#F0675B"]; // lima, rosa, creme, vermelho suave
let contador = 0;

function Fio({ largura }) {
  const [u] = useState(() => `fxp${++contador}`);
  const esc = largura >= 380 ? 1.15 : 1;
  const fundo = largura >= 380 ? 5 : 4;
  const W = largura - (largura >= 380 ? 48 : 40);
  const swags = Math.max(3, Math.round(W / 64));
  const passo = W / swags;
  const m = 14 * esc;
  let caminho = "M0 0";
  for (let k = 0; k < swags; k++) caminho += ` Q${((k + 0.5) * passo).toFixed(1)} ${(2 * fundo).toFixed(1)} ${((k + 1) * passo).toFixed(1)} 0`;
  const lampadas = [];
  let n = 0;
  for (let k = 0; k < swags; k++) {
    for (const tt of [0.22, 0.5, 0.78]) {
      const px = (k + tt) * passo;
      const py = 2 * tt * (1 - tt) * 2 * fundo;
      const ang = (Math.atan2(2 * fundo * (2 - 4 * tt), passo) * 180) / Math.PI;
      // no app o cartão corta o que passa da borda de cima: todas as lâmpadas ficam penduradas pra baixo
      const giro = ang + (n % 3 === 0 ? 8 : -6);
      const ci = n % CORES_NATAL.length;
      lampadas.push(
        <g key={n} transform={`translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${giro.toFixed(0)}) scale(${esc})`}>
          <g className="fx-lp" style={{ animationDelay: `${(0.35 + n * 0.07).toFixed(2)}s,${(1.95 + (n % 4) * 0.8).toFixed(2)}s` }}>
            <circle cx="0" cy="7.4" r="10" fill={`url(#${u}c${ci})`} />
            <rect x="-1.9" y="-.4" width="3.8" height="3.4" rx=".9" fill="currentColor" />
            <ellipse cx="0" cy="7.4" rx="3.1" ry="4.4" fill={CORES_NATAL[ci]} />
            <ellipse cx="-1" cy="6" rx=".9" ry="1.6" fill="#fff" opacity=".55" />
          </g>
        </g>
      );
      n++;
    }
  }
  const x = (largura - W) / 2;
  return (
    <svg aria-hidden="true" className="fx-pisca" width={W + 2 * m} height={2 * fundo + 2 * m}
      viewBox={`${-m} ${-m} ${W + 2 * m} ${2 * fundo + 2 * m}`} style={{ left: x - m, top: 1 - m }}>
      <defs>
        {CORES_NATAL.map((c, i) => (
          <radialGradient key={i} id={`${u}c${i}`}>
            <stop offset="0" stopColor={c} stopOpacity=".75" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <path d={caminho} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      {lampadas}
    </svg>
  );
}

// vai DENTRO do cartão verde (que já é position:relative); mede a largura dele
export function Pisca() {
  const epoca = useEpocaAtual();
  const ref = useRef(null);
  const [largura, setLargura] = useState(0);
  useLayoutEffect(() => {
    if (epoca !== "natal") return;
    const pai = ref.current?.parentElement;
    if (!pai) return;
    const medir = () => setLargura(pai.clientWidth);
    medir();
    let ro;
    if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(medir); ro.observe(pai); }
    window.addEventListener("resize", medir);
    return () => { ro?.disconnect(); window.removeEventListener("resize", medir); };
  }, [epoca]);
  if (epoca !== "natal") return null;
  return <span ref={ref} data-pisca="" aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }}>{largura > 120 && <Fio largura={largura} />}</span>;
}

/* ---------------- porquinho do logo (com gorrinho no Natal) ---------------- */

export function LogoPorco({ size = 40 }) {
  const epoca = useEpocaAtual();
  if (epoca !== "natal") return <IconeOink size={size} />;
  return (
    <span className="fx-logo">
      <IconeOink size={size} />
      <svg aria-hidden="true" className="fx-logo-gorro" width={size} height={size} viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: GORRO_LOGO }} />
    </span>
  );
}

/* o logo escrito "oink." do topo do celular; no Natal o gorrinho fica em cima do "o" */
export function LogoTexto() {
  const epoca = useEpocaAtual();
  return (
    <span className="fx-logo fx-logo-txt">
      <span className="oink-logo">oink<i>.</i></span>
      {epoca === "natal" && <svg aria-hidden="true" className="fx-logo-gorro" width="58" height="58" viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: GORRO_LOGO }} />}
    </span>
  );
}

/* ---------------- fundo do Ano novo ---------------- */

export function FundoAno({ larga }) {
  const mac = !!larga;
  return (
    <div className="fx-fundo-ano" aria-hidden="true">
      <svg viewBox={mac ? "0 0 1440 920" : "0 0 390 844"} preserveAspectRatio={mac ? "xMaxYMin slice" : "xMidYMin slice"}
        dangerouslySetInnerHTML={{ __html: FUNDO_ANO[mac ? "mac" : "cel"] }} />
    </div>
  );
}
