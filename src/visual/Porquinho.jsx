// O porquinho 3D do Oink (proposta de dezembro, etapa 3): peças empilhadas no mesmo enquadramento
// (corpo, braço com a moeda, cabeça, chapéu da época), renderizadas no Blender
// (producao-de-videos/animacao-3d/projetos/004. porquinho-oink). Só aparência: não lê nem grava dado.
// As peças têm a câmera mais aberta que a imagem parada antiga (o boneco ocupa 87,5%), então o palco
// é 1/0,875 maior que a caixa, com o mesmo centro: o boneco fica do tamanho e no lugar de antes.
import React, { useEffect, useRef, useState } from "react";
import { useEpocaAtual } from "../festas/Epoca.jsx";
import corpoComum from "./img/vivo/corpo-largo.webp";
import corpoNatal from "./img/vivo/corpo-natal.webp";
import corpoAno from "./img/vivo/corpo-anonovo.webp";
import corpoCarnaval from "./img/vivo/corpo-carnaval.webp";
import corpoPascoa from "./img/vivo/corpo-pascoa.webp";
import braco from "./img/vivo/braco.webp";
import cabParado from "./img/vivo/cabeca-parado.webp";
import cabPisca from "./img/vivo/cabeca-pisca.webp";
import cabFeliz from "./img/vivo/cabeca-feliz.webp";
import cabSusto from "./img/vivo/cabeca-susto.webp";
import chapeuNatal from "./img/vivo/chapeu-natal.webp";
import chapeuAno from "./img/vivo/chapeu-anonovo.webp";
import chapeuCarnaval from "./img/vivo/chapeu-carnaval.webp";
import chapeuPascoa from "./img/vivo/chapeu-pascoa.webp";

// a época do app (src/festas.js) → a roupa do porquinho
const ROUPA = {
  natal: { corpo: corpoNatal, chapeu: chapeuNatal },
  ano: { corpo: corpoAno, chapeu: chapeuAno },
  carnaval: { corpo: corpoCarnaval, chapeu: chapeuCarnaval },
  pascoa: { corpo: corpoPascoa, chapeu: chapeuPascoa },
};
export const CABECAS = { parado: cabParado, feliz: cabFeliz, susto: cabSusto };

// as peças que vão na tela pra uma época e um humor (função pura, testada)
export function pecasDoPorquinho(epoca, humor) {
  const roupa = ROUPA[epoca] || null;
  const h = CABECAS[humor] ? humor : "parado";
  return {
    corpo: roupa ? roupa.corpo : corpoComum,
    braco,
    cabeca: CABECAS[h],
    humor: h,
    chapeu: roupa ? roupa.chapeu : null,
  };
}

// a cara do mês (função pura, testada):
//  festejando (acabou de lançar ou marcar pago) = feliz;
//  Minhas contas com o saldo do mês negativo = susto;
//  Casa com o total usado passando do previsto do mês = susto;
//  o resto = parado.
export function humorDoMes({ saldo, usado, orcado, festejando } = {}) {
  if (festejando) return "feliz";
  if (Number.isFinite(saldo) && saldo < 0) return "susto";
  if (Number.isFinite(usado) && Number.isFinite(orcado) && orcado > 0 && usado > orcado) return "susto";
  return "parado";
}

const Peca = ({ src, className = "" }) => (
  <img className={className} src={src} alt="" width="640" height="640" decoding="async" draggable="false" />
);

const semMovimento = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
// as curvas do app (tema.jsx: --o-chega e --o-muda), sem quique
const CHEGA = "cubic-bezier(.16,1,.3,1)";
const MUDA = "cubic-bezier(.65,0,.35,1)";

// tam (px) é opcional: sem ele, quem usa dá o tamanho pelo CSS (className).
// pulo: um número; cada vez que ele muda, o porquinho dá um pulinho curto (pagou, lançou).
export default function Porquinho({ tam, humor = "parado", epoca, pulo = 0, className = "" }) {
  const daTela = useEpocaAtual();
  // só na prévia (nunca no app publicado): ?humor=feliz|susto pra conferir as caras
  if (import.meta.env.DEV && typeof location !== "undefined") humor = new URLSearchParams(location.search).get("humor") || humor;
  const p = pecasDoPorquinho(epoca !== undefined ? epoca : daTela, humor);
  const raiz = useRef(null);
  const corpo = useRef(null);
  const [ativo, setAtivo] = useState(true); // na tela e com o app aberto
  const [piscando, setPiscando] = useState(false);
  const [todas, setTodas] = useState(false); // as outras caras, buscadas depois que a tela abriu

  // fora da tela ou com o app escondido: tudo para (CSS pausado e sem piscar)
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
    const t = setTimeout(() => setTodas(true), 1500);
    return () => { document.removeEventListener("visibilitychange", vis); io?.disconnect(); clearTimeout(t); };
  }, []);

  // pisca de vez em quando: a cada 4 a 7 s, sorteado, por uns 120 ms
  useEffect(() => {
    if (!ativo || p.humor !== "parado" || semMovimento()) return undefined;
    let t;
    const proximo = () => {
      t = setTimeout(() => {
        setPiscando(true);
        t = setTimeout(() => { setPiscando(false); proximo(); }, 120);
      }, 4000 + Math.random() * 3000);
    };
    proximo();
    return () => { clearTimeout(t); setPiscando(false); };
  }, [ativo, p.humor]);

  // pulinho: sobe rápido e desce macio, sem quicar (só transform)
  const primeiroPulo = useRef(pulo);
  useEffect(() => {
    if (pulo === primeiroPulo.current || semMovimento() || !corpo.current?.animate) return;
    corpo.current.animate([
      { transform: "translateY(0)", easing: CHEGA },
      { transform: "translateY(-7%)", offset: 0.42, easing: MUDA },
      { transform: "translateY(0)" },
    ], { duration: 640, delay: 160 });
  }, [pulo]);

  // susto: treme um instante quando a cara muda pra susto
  useEffect(() => {
    if (p.humor !== "susto" || semMovimento() || !corpo.current?.animate) return;
    corpo.current.animate([
      { transform: "translateX(0)" }, { transform: "translateX(-1.2%)" }, { transform: "translateX(1.2%)" },
      { transform: "translateX(-.8%)" }, { transform: "translateX(.6%)" }, { transform: "translateX(0)" },
    ], { duration: 460, easing: "linear" });
  }, [p.humor]);

  const cara = (h) => (h === p.humor || todas) && (
    <Peca key={h} src={CABECAS[h]} className={"pq-cara" + (h === p.humor && !(h === "parado" && piscando) ? " on" : "")} />
  );
  return (
    <span ref={raiz} className={"pq " + className} aria-hidden="true" data-humor={p.humor} data-quieto={ativo ? undefined : ""}
      style={tam ? { width: tam, height: tam } : undefined}>
      <style>{CSS_PQ}</style>
      <span className="pq-palco" ref={corpo}>
        <span className="pq-resp">
          <Peca src={p.corpo} />
          <span className="pq-braco"><Peca src={p.braco} /></span>
          <span className="pq-cab">
            {cara("parado")}
            {p.humor === "parado" && <Peca src={cabPisca} className={"pq-cara" + (piscando ? " on" : "")} />}
            {cara("feliz")}
            {cara("susto")}
            {p.chapeu && <Peca src={p.chapeu} />}
          </span>
        </span>
      </span>
    </span>
  );
}

// movimento só com transform e opacity (nada mexe no layout). Respira devagar, a cabeça acompanha,
// o braço com a moeda balança de leve. Com "reduzir movimento" ele fica parado; fora da tela, pausa.
const CSS_PQ = `
/* :where = peso zero: o className de quem usa (posição, tamanho) sempre vale por cima */
:where(.pq){position:relative;display:block;flex-shrink:0;pointer-events:none;user-select:none;-webkit-user-select:none}
.pq-palco{position:absolute;inset:-7.1429%}
.pq-palco img,.pq-palco span{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;display:block;-webkit-user-drag:none}
/* a cara que entra aparece por cima da que está; a que sai só some DEPOIS (atraso), senão as duas
   ficam meio apagadas ao mesmo tempo e dá pra ver através da cabeça */
.pq-cara{opacity:0;transition:opacity .08s linear .08s}
.pq-cara.on{opacity:1;transition-delay:0s}
.pq-resp{transform-origin:50% 90%;animation:pq-resp 3.6s ease-in-out infinite}
@keyframes pq-resp{50%{transform:scale(.994,1.016)}}
.pq-cab{transform-origin:50% 58%;animation:pq-cab 3.6s ease-in-out infinite}
@keyframes pq-cab{50%{transform:translateY(-1%) rotate(-1.4deg)}}
.pq-braco{transform-origin:62% 64%;animation:pq-braco 2.9s cubic-bezier(.65,0,.35,1) infinite}
@keyframes pq-braco{50%{transform:rotate(-5deg)}}
.pq[data-quieto] span{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){.pq-resp,.pq-cab,.pq-braco{animation:none}.pq-cara{transition:none}}
`;
