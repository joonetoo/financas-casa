// Aparência de época (aprovada pelo Joel em 2026-12-14, quadro "Oink · Avisos de Natal e Ano novo"):
//   Natal (01/12 a 26/12): o lima dos botões vira vermelho de Natal, pisca-pisca na borda de cima do cartão verde
//                          e gorrinho no porquinho do logo.
//   Ano novo (27/12 a 06/01): o lima vira champanhe e entram balões, serpentinas e confete no FUNDO do app (atrás dos cards).
//   Depois de 06/01 volta tudo ao normal. Datas em src/festas.js (data do aparelho, repete todo ano).
//   Carnaval e Páscoa (proposta de dezembro, 2026-12-18; datas móveis): o lima vira roxo / azul-claro, confete e
//   serpentina / ovinhos pintados num cantinho em cima do cartão verde (celular), sempre atrás do porquinho.
// Só aparência: nada aqui lê ou grava dado. Com "reduzir movimento", tudo aparece parado e aceso.
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { aparenciaDoDia, avisoDoDia } from "../festas.js";
import { IconeOink } from "../tema.jsx";

// A arte das épocas (./arte.js, ~110 KB) só é baixada quando precisa: num dia de época ou de aviso.
// Fora disso o app abre sem ela. Enquanto não chega, gorrinho, balões e o palco do aviso só não aparecem.
let arteCarregada = null;
let carregando = null;
export function carregarArte() {
  if (!carregando) carregando = import("./arte.js").then((m) => (arteCarregada = m), (e) => { carregando = null; throw e; });
  return carregando;
}
// [arte, falhou]: arte = o módulo (ou null enquanto não chegou)
export function useArte(precisa = true) {
  const [arte, setArte] = useState(arteCarregada);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    if (!precisa || arte) return;
    let vivo = true;
    carregarArte().then((m) => { if (vivo) setArte(m); }, () => { if (vivo) setFalhou(true); });
    return () => { vivo = false; };
  }, [precisa, arte]);
  return [arte, falhou];
}
// hoje é dia de época ou de aviso: começa a baixar já ao abrir o app
try { if (aparenciaDoDia() || avisoDoDia()) carregarArte().catch(() => {}); } catch (e) { /* sem data: baixa quando precisar */ }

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
  const [arte] = useArte(useEpocaAtual() === "ano");
  return (
    <style>{`
/* cor de destaque da época: troca o lima de botão, pago, "+" e Salvar (o que é legenda/gráfico usa --o-lima-base e não muda) */
html[data-epoca="natal"][data-tema="claro"]{--o-lima:#C7343D;--o-lima-ink:#FFF7F0}
html[data-epoca="natal"][data-tema="escuro"]{--o-lima:#DC4750;--o-lima-ink:#FFF7F0}
html[data-epoca="ano"][data-tema="claro"]{--o-lima:#DDBB72;--o-lima-ink:#3A2A0B}
html[data-epoca="ano"][data-tema="escuro"]{--o-lima:#E6C88A;--o-lima-ink:#33250A}
html[data-epoca="carnaval"][data-tema="claro"]{--o-lima:#7C4DDB;--o-lima-ink:#FFFFFF}
html[data-epoca="carnaval"][data-tema="escuro"]{--o-lima:#A98BF0;--o-lima-ink:#1F1147}
html[data-epoca="pascoa"]{--o-lima:#A9D0F2;--o-lima-ink:#163D5C}

/* confete e serpentina (Carnaval) / ovinhos (Páscoa): no vão em cima do cartão verde, à esquerda; o porquinho fica à direita e na frente */
.fx-enfeite{position:absolute;left:10px;top:-44px;width:240px;height:42px;overflow:visible;pointer-events:none;z-index:1}
.fx-enfeite .fx-en{transform-box:fill-box;transform-origin:50% 50%;animation:fx-k-en-chega .5s cubic-bezier(.16,1,.3,1) backwards}
@keyframes fx-k-en-chega{from{opacity:0;transform:translateY(-8px)}}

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
${arte ? arte.CSS_FUNDO_ANO : ""}

@media (prefers-reduced-motion: reduce){
  .fx-lp,.fx-enfeite .fx-en,.fx-logo-gorro .fx-gorro,.fx-fundo-ano .fx-bal,.fx-fundo-ano .fx-serp{animation:none!important}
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
  const [arte] = useArte(epoca === "natal");
  if (epoca !== "natal") return <IconeOink size={size} />;
  return (
    <span className="fx-logo">
      <IconeOink size={size} />
      {arte && <svg aria-hidden="true" className="fx-logo-gorro" width={size} height={size} viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: arte.GORRO_LOGO }} />}
    </span>
  );
}

/* o logo escrito "oink." do topo do celular; no Natal o gorrinho fica em cima do "o" */
export function LogoTexto() {
  const epoca = useEpocaAtual();
  const [arte] = useArte(epoca === "natal");
  return (
    <span className="fx-logo fx-logo-txt">
      <span className="oink-logo">oink<i>.</i></span>
      {epoca === "natal" && arte && <svg aria-hidden="true" className="fx-logo-gorro" width="58" height="58" viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: arte.GORRO_LOGO }} />}
    </span>
  );
}

/* ---------------- fundo do Ano novo ---------------- */

export function FundoAno({ larga }) {
  const mac = !!larga;
  const [arte] = useArte();
  if (!arte) return null;
  return (
    <div className="fx-fundo-ano" aria-hidden="true">
      <svg viewBox={mac ? "0 0 1440 920" : "0 0 390 844"} preserveAspectRatio={mac ? "xMaxYMin slice" : "xMidYMin slice"}
        dangerouslySetInnerHTML={{ __html: arte.FUNDO_ANO[mac ? "mac" : "cel"] }} />
    </div>
  );
}

/* ---------------- confete e serpentina (Carnaval) / ovinhos (Páscoa) ---------------- */

const CORES_CARNAVAL = ["#F4C430", "#E8478B", "#3DB6E3", "#7C4DDB"];
const OVOS = [["#A9D0F2", 20, -8], ["#F7B0C6", 46, 6], ["#EBD877", 88, -4], ["#9FE0B6", 132, 9], ["#CFC6F7", 160, -6]];
// confete sempre no mesmo lugar (sorteio com semente fixa: não pula de lugar a cada abertura)
const CONFETE = (() => {
  let x = 11;
  const r = (a, b) => { x = (x * 16807) % 2147483647; return a + (x % (b - a + 1)); };
  return Array.from({ length: 18 }, (_, i) => ({ i, x: r(4, 226), y: r(4, 36), g: r(0, 150) }));
})();

// vai junto do cartão verde do celular (Minhas contas e Casa); só no Carnaval e na Páscoa
export function Enfeite() {
  const epoca = useEpocaAtual();
  if (epoca !== "carnaval" && epoca !== "pascoa") return null;
  return (
    <svg aria-hidden="true" className="fx-enfeite" viewBox="0 0 240 42">
      {epoca === "pascoa"
        ? OVOS.map(([cor, x, g], i) => (
          <g key={i} transform={`translate(${x} 28) rotate(${g})`}>
            <g className="fx-en" style={{ animationDelay: `${0.2 + i * 0.07}s` }}>
              <ellipse rx="8.5" ry="11" fill={cor} />
              <path d="M-7 1 l3.5 -4 3.5 4 3.5 -4 3.5 4" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        ))
        : (
          <>
            {CONFETE.map(({ i, x, y, g }) => (
              <g key={i} className="fx-en" style={{ animationDelay: `${0.2 + i * 0.03}s` }}>
                {i % 3 === 0
                  ? <circle cx={x} cy={y} r="3" fill={CORES_CARNAVAL[i % 4]} />
                  : <rect x={x} y={y} width="8" height="4" rx="1" fill={CORES_CARNAVAL[i % 4]} transform={`rotate(${g} ${x} ${y})`} />}
              </g>
            ))}
            <path className="fx-en" d="M92 12 q 7 -10 14 0 t 14 0 t 14 0 t 14 0" fill="none" stroke="#3DB6E3" strokeWidth="2.6" strokeLinecap="round" />
            <path className="fx-en" d="M4 30 q 6 -9 12 0 t 12 0 t 12 0" fill="none" stroke="#E8478B" strokeWidth="2.6" strokeLinecap="round" />
          </>
        )}
    </svg>
  );
}
