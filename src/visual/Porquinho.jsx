// O porquinho do Oink, desenhado (2D com contorno; escolhido pelo Joel em 19/12/2026). Só aparência: não lê nem grava dado.
// O desenho vem de porquinhoArte.js (gerado por design/geradores-dos-mockups/oink2/porquinho2d_para_app.py);
// aqui ficam a roupa da época, a cara do mês e os movimentos, feitos só com transform e opacity.
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useEpocaAtual } from "../festas/Epoca.jsx";
import { VB, PORCO } from "./porquinhoArte.js";

const HUMORES = ["parado", "feliz", "susto"];

// a roupa e a cara que vão na tela pra uma época (src/festas.js) e um humor (função pura, testada)
export function pecasDoPorquinho(epoca, humor) {
  return { roupa: PORCO[epoca] ? epoca : "comum", humor: HUMORES.includes(humor) ? humor : "parado" };
}

// a cara do mês (função pura, testada):
//  festejando (acabou de marcar pago) = feliz;
//  Minhas contas com o saldo do mês negativo = susto;
//  Casa com o total usado passando do previsto do mês = susto;
//  o resto = parado.
export function humorDoMes({ saldo, usado, orcado, festejando } = {}) {
  if (festejando) return "feliz";
  if (Number.isFinite(saldo) && saldo < 0) return "susto";
  if (Number.isFinite(usado) && Number.isFinite(orcado) && orcado > 0 && usado > orcado) return "susto";
  return "parado";
}

const semMovimento = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
// as curvas do app (tema.jsx: --o-chega, --o-muda e --o-sai), sem quique
const CHEGA = "cubic-bezier(.16,1,.3,1)";
const MUDA = "cubic-bezier(.65,0,.35,1)";
const SAI = "cubic-bezier(.7,0,.84,0)";

// ele dá oi uma vez por abertura do app (quem monta nos primeiros segundos acena; depois, só com a prop oi)
let jaDeuOi = false;

// tam (px) é opcional: sem ele, quem usa dá o tamanho pelo CSS (className).
// pulo: um número; cada vez que muda, ele comemora com um pulinho (marcou como pago).
// moeda: um número; cada vez que muda, a moeda da mão gira e brilha (lançou).
// oi: true força o aceno ao aparecer (boas-vindas).
export default function Porquinho({ tam, humor = "parado", epoca, pulo = 0, moeda = 0, oi, className = "" }) {
  const daTela = useEpocaAtual();
  // só na prévia (nunca no app publicado): ?humor=feliz|susto pra conferir as caras
  if (import.meta.env.DEV && typeof location !== "undefined") humor = new URLSearchParams(location.search).get("humor") || humor;
  const [rindo, setRindo] = useState(false); // cutucado: ri um instante, mesmo no mês do susto
  const p = pecasDoPorquinho(epoca !== undefined ? epoca : daTela, rindo ? "feliz" : humor);
  const id = useId().replace(/:/g, "");
  // cada porquinho da tela precisa de um nome próprio pro recorte do braço (dois iguais na página se atrapalham)
  const arte = useMemo(() => PORCO[p.roupa].replaceAll("fora-corpo", "fc" + id), [p.roupa, id]);
  const raiz = useRef(null);
  const [ativo, setAtivo] = useState(true); // na tela e com o app aberto
  const [acenando, setAcenando] = useState(() => oi ?? !jaDeuOi);

  // fora da tela ou com o app escondido: tudo para (CSS pausado)
  useEffect(() => {
    const el = raiz.current;
    let visivel = true;
    let naTela = true;
    const atualizar = () => setAtivo(visivel && naTela);
    const vis = () => { visivel = document.visibilityState !== "hidden"; atualizar(); };
    document.addEventListener("visibilitychange", vis);
    let io;
    if (el && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(([e]) => { naTela = e.isIntersecting; atualizar(); });
      io.observe(el);
    }
    vis();
    // o aceno dura uns 4 s; depois disso ninguém mais acena sozinho nesta abertura
    const t = setTimeout(() => { jaDeuOi = true; setAcenando(false); }, 4200);
    return () => { document.removeEventListener("visibilitychange", vis); io?.disconnect(); clearTimeout(t); };
  }, []);

  // um gesto de uma vez só numa peça do desenho (o jsdom dos testes não tem animate: lá não faz nada)
  const mexe = (seletor, quadros, opcoes) => {
    if (semMovimento()) return;
    raiz.current?.querySelectorAll(seletor).forEach((el, i) => el.animate?.(quadros, { ...opcoes, delay: (opcoes.delay || 0) + i * (opcoes.cascata || 0) }));
  };

  // comemorar: pulinho, um segundo menor, e o braço sobe (sem quicar)
  const comemora = () => {
    mexe(".p-tudo", [
      { transform: "translateY(0)", easing: CHEGA },
      { transform: "translateY(-34px)", offset: 0.27, easing: SAI },
      { transform: "translateY(0)", offset: 0.5, easing: CHEGA },
      { transform: "translateY(-16px)", offset: 0.7, easing: SAI },
      { transform: "translateY(0)", offset: 0.86 },
      { transform: "translateY(0)" },
    ], { duration: 1500, delay: 120 });
    mexe(".p-aceno", [
      { transform: "rotate(55deg)", easing: CHEGA },
      { transform: "rotate(-58deg)", offset: 0.24 },
      { transform: "rotate(-58deg)", offset: 0.72, easing: MUDA },
      { transform: "rotate(55deg)" },
    ], { duration: 1700, delay: 120 });
  };
  const primeiroPulo = useRef(pulo);
  useEffect(() => { if (pulo !== primeiroPulo.current) comemora(); }, [pulo]);

  // lançou: a mão levanta a moeda, ela gira duas vezes e brilha
  const giraMoeda = () => {
    mexe(".p-moeda", [
      { transform: "translateY(0)", easing: CHEGA },
      { transform: "translateY(-12px)", offset: 0.2 },
      { transform: "translateY(-12px)", offset: 0.72, easing: MUDA },
      { transform: "translateY(0)" },
    ], { duration: 1800 });
    mexe(".p-moedinha", [
      { transform: "scaleX(1)" }, { transform: "scaleX(.06)" }, { transform: "scaleX(1)" }, { transform: "scaleX(.06)" }, { transform: "scaleX(1)" },
    ], { duration: 900, delay: 220, easing: "linear" });
    mexe(".p-brilho", [
      { opacity: 0, transform: "scale(.3)" },
      { opacity: 1, transform: "scale(1)", offset: 0.35 },
      { opacity: 0, transform: "scale(1.25)" },
    ], { duration: 800, delay: 900, cascata: 110, easing: "ease-out" });
  };
  const primeiraMoeda = useRef(moeda);
  useEffect(() => { if (moeda !== primeiraMoeda.current) giraMoeda(); }, [moeda]);

  // cutucou: ri, pula e gira a moeda; tocar de novo no meio não embola
  const parar = useRef(0);
  useEffect(() => () => clearTimeout(parar.current), []);
  const cutucar = () => {
    if (rindo) return;
    setRindo(true); comemora(); giraMoeda();
    parar.current = setTimeout(() => setRindo(false), 1900);
  };

  // susto: treme um instante quando a cara muda pra susto (a gotinha fica por conta do CSS)
  useEffect(() => {
    if (p.humor !== "susto") return;
    mexe(".p-tudo", [
      { transform: "translateX(0)" }, { transform: "translateX(-3px)" }, { transform: "translateX(3px)" },
      { transform: "translateX(-2px)" }, { transform: "translateX(2px)" }, { transform: "translateX(0)" },
    ], { duration: 520, easing: "linear" });
  }, [p.humor]);

  return (
    <span ref={raiz} onClick={cutucar} className={"pq " + className} aria-hidden="true" data-humor={p.humor} data-roupa={p.roupa}
      data-oi={acenando ? "" : undefined} data-quieto={ativo ? undefined : ""} style={tam ? { width: tam, height: tam } : undefined}>
      <style>{CSS_PQ}</style>
      <svg viewBox={VB} preserveAspectRatio="xMidYMax meet" focusable="false" dangerouslySetInnerHTML={{ __html: arte }} />
    </span>
  );
}

// O palco é um pouco maior que a caixa (o desenho guarda um vão em cima pros chapéus) e os pés ficam a 95,4% dela, como antes:
// a cabeça ocupa a mesma largura do boneco antigo, pra não avançar sobre os números do cartão. Parado ele respira, mexe a cabeça e pisca; com "reduzir movimento" fica imóvel;
// fora da tela, pausa.
const CSS_PQ = `
/* :where = peso zero: o className de quem usa (posição, tamanho) sempre vale por cima */
:where(.pq){position:relative;display:block;flex-shrink:0;pointer-events:none;user-select:none;-webkit-user-select:none}
.pq>svg{position:absolute;left:-3%;bottom:-2.5%;width:106%;height:106%;max-width:none;display:block;overflow:visible}
.pq .cara,.pq .p-gota,.pq .p-brilho{opacity:0}
.pq[data-humor="parado"] .c-normal,.pq[data-humor="feliz"] .c-feliz,.pq[data-humor="susto"] .c-susto{opacity:1}
.pq .p-tronco{transform-origin:201px 352px;animation:pq-respira 3.4s ease-in-out infinite}
.pq .p-cab{transform-origin:201px 258px;animation:pq-cab 6.8s ease-in-out infinite}
.pq .p-aceno{transform:rotate(55deg)}
.pq .p-olho,.pq .p-moedinha,.pq .p-brilho{transform-box:fill-box;transform-origin:center}
.pq .p-olho{animation:pq-pisca 4.6s infinite}
@keyframes pq-respira{50%{transform:scaleY(1.02)}}
@keyframes pq-cab{25%{transform:translateY(-2.5px) rotate(1.6deg)}50%{transform:none}75%{transform:translateY(-2.5px) rotate(-1.6deg)}}
@keyframes pq-pisca{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}
/* dar oi ao abrir: o braço sobe, acena três vezes e desce */
.pq[data-oi] .p-aceno{animation:pq-oi 3.2s cubic-bezier(.65,0,.35,1) .5s 1 both}
.pq[data-oi] .p-cab{animation:pq-cab-oi 3.2s cubic-bezier(.65,0,.35,1) .5s 1 both}
@keyframes pq-oi{0%,100%{transform:rotate(55deg)}15%{transform:rotate(-44deg)}26%{transform:rotate(-24deg)}37%{transform:rotate(-50deg)}48%{transform:rotate(-24deg)}59%{transform:rotate(-48deg)}70%{transform:rotate(-38deg)}}
@keyframes pq-cab-oi{0%,100%{transform:none}18%,70%{transform:rotate(-4deg) translateY(-2px)}}
/* susto: a cabeça para e desce uma gotinha de vez em quando */
.pq[data-humor="susto"] .p-cab{animation:none}
.pq[data-humor="susto"] .p-gota{animation:pq-gota 5.6s ease-in infinite}
@keyframes pq-gota{0%,12%{transform:translateY(-6px);opacity:0}20%{transform:translateY(0);opacity:1}48%{transform:translateY(8px);opacity:1}58%,100%{transform:translateY(12px);opacity:0}}
.pq[data-quieto] *{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){.pq *{animation:none!important}}
`;
