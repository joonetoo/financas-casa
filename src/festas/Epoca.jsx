// Aparência de época (aprovada pelo Joel em 2026-12-14, quadro "Oink · Avisos de Natal e Ano novo"):
//   Natal (01/12 a 26/12): o lima dos botões vira vermelho de Natal e o logo ganha gorrinho.
//   Ano novo (27/12 a 06/01): o lima vira champanhe.
//   Depois de 06/01 volta tudo ao normal. Datas em src/festas.js (data do aparelho, repete todo ano).
//   Carnaval e Páscoa (proposta de dezembro, 2026-12-18; datas móveis): o lima vira roxo / azul-claro.
//   O que enfeita o cenário em cada festa (varal, neve, fogos, confete, ovos) está em src/visual/Quintal.jsx, sempre atrás do porquinho.
// Só aparência: nada aqui lê ou grava dado. Com "reduzir movimento", tudo aparece parado e aceso.
import React, { createContext, useContext, useEffect, useState } from "react";
import { aparenciaDoDia, avisoDoDia } from "../festas.js";
import { IconeOink } from "../tema.jsx";

// A arte das épocas (./arte.js, ~110 KB) só é baixada quando precisa: num dia de época ou de aviso.
// Fora disso o app abre sem ela. Enquanto não chega, gorrinho e o palco do aviso só não aparecem.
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

/* gorrinho no porquinho do logo */
.fx-logo{position:relative;display:inline-flex;flex-shrink:0}
.fx-logo-gorro{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
/* no logo escrito o gorro senta em cima do "o", quase reto (medidas em em: acompanham o tamanho da letra) */
.fx-logo-txt{font-size:27px}
.fx-logo-txt .oink-logo{font-size:1em;color:var(--o-ink)}
.fx-logo-txt .fx-logo-gorro{left:-1.04em;top:-.574em;width:2.148em;height:2.148em;transform-origin:1.307em .985em;transform:rotate(-11deg)}
.fx-logo-gorro .fx-gorro,.fx-logo-gorro .fx-gorro-mexe{transform-box:fill-box;transform-origin:67% 87%}
.fx-logo-gorro .fx-gorro{animation:fx-k-gorro-logo .55s cubic-bezier(.16,1,.3,1) 1.4s both}
@keyframes fx-k-gorro-logo{from{opacity:0;transform:translateY(-34px) rotate(-14deg)}}

@media (prefers-reduced-motion: reduce){
  .fx-logo-gorro .fx-gorro{animation:none!important}
}
`}</style>
  );
}

/* ---------------- porquinho do logo (com gorrinho no Natal) ---------------- */

export function LogoPorco({ size = 40 }) {
  return <IconeOink size={size} natal={useEpocaAtual() === "natal"} />;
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
