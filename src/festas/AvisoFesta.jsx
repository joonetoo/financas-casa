// Aviso de Natal / Ano novo (aprovado pelo Joel em 2026-12-14, quadro "Oink · Avisos de Natal e Ano novo").
// Aparece por cima do app na primeira abertura do período (ver src/festas.js) e só fecha no botão.
// A arte e a animação vêm de ./arte.js (gerado do quadro, baixado só quando precisa: useArte em Epoca.jsx).
// Se a arte não chegar, o aviso aparece só com o texto e o botão. Não lê nem grava dado nenhum: só o "já vi" no aparelho.
import React, { useEffect, useState } from "react";
import { useArte } from "./Epoca.jsx";
import Porquinho from "../visual/Porquinho.jsx";

const TEXTOS = {
  natal: "Que a ceia seja farta e que o único susto do ano fique por conta do amigo secreto.",
  ano: "Ano novo, contas em dia e uma sobrinha guardada no fim de cada mês.",
  carnaval: "Bloco na rua e contas em dia. O porquinho segura as pontas até a quarta de cinzas.",
  pascoa: "Que o coelho capriche no chocolate e que as contas do mês venham levinhas.",
};

// O porquinho do aviso é sempre o do app, com a roupa da época, na frente do cenário.
// tam = tamanho, pe = distância dos pés até o fim do cartão, meio = onde ele fica na largura (no Ano novo dá lugar pra garrafa).
function Boneco({ tipo, largo }) {
  const H = largo ? 300 : 252;
  const { tam, pe, meio } = {
    natal: largo ? { tam: 256, pe: 22, meio: "50%" } : { tam: 212, pe: 22, meio: "50%" },
    ano: largo ? { tam: 250, pe: 26, meio: "38%" } : { tam: 200, pe: 26, meio: "36%" },
  }[tipo] || { tam: largo ? 262 : 220, pe: 12, meio: "50%" };
  return ( // os pés dele ficam a 95,4% da caixa
    <div className="fx-porco-box" style={{ position: "absolute", left: meio, top: Math.round(H - pe - 0.954 * tam), marginLeft: -tam / 2, width: tam, height: tam }}>
      <Porquinho tam={tam} epoca={tipo} humor="feliz" />
    </div>
  );
}

// Carnaval e Páscoa (2026-12-18): cartão verde com confete ou ovinhos
const CORES_CARNAVAL = ["#F4C430", "#E8478B", "#3DB6E3", "#7C4DDB"];
const CORES_OVOS = ["#A9D0F2", "#F7B0C6", "#EBD877", "#9FE0B6", "#CFC6F7"];
function PalcoNovo({ tipo, largo }) {
  const H = largo ? 300 : 252;
  const W = largo ? 440 : 342;
  let x = 7;
  const r = (a, b) => { x = (x * 16807) % 2147483647; return a + (x % (b - a + 1)); };
  const pecas = [];
  if (tipo === "carnaval") {
    for (let i = 0; i < 34; i++) {
      const px = r(8, W - 8), py = r(8, H - 40), g = r(0, 170), c = CORES_CARNAVAL[i % 4];
      pecas.push(i % 3 === 0
        ? <circle key={i} cx={px} cy={py} r="3.4" fill={c} />
        : <rect key={i} x={px} y={py} width="9" height="4.5" rx="1" fill={c} transform={`rotate(${g} ${px} ${py})`} />);
    }
    pecas.push(<path key="s1" d={`M${W * 0.08} ${H * 0.3} q 8 -12 16 0 t 16 0 t 16 0 t 16 0`} fill="none" stroke="#3DB6E3" strokeWidth="3" strokeLinecap="round" />);
    pecas.push(<path key="s2" d={`M${W * 0.72} ${H * 0.16} q 7 -10 14 0 t 14 0 t 14 0`} fill="none" stroke="#E8478B" strokeWidth="3" strokeLinecap="round" />);
  } else {
    const lugares = [[0.1, 0.78, -10], [0.22, 0.9, 8], [0.78, 0.86, -6], [0.9, 0.74, 10], [0.14, 0.3, 6], [0.86, 0.26, -8]];
    lugares.forEach(([fx, fy, g], i) => pecas.push(
      <g key={i} transform={`translate(${W * fx} ${H * fy}) rotate(${g}) scale(1.35)`}>
        <ellipse rx="8.5" ry="11" fill={CORES_OVOS[i % 5]} />
        <path d="M-7 1 l3.5 -4 3.5 4 3.5 -4 3.5 4" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ));
  }
  return (
    <div className="fx-palco-f" style={{ position: "relative", height: H, background: "var(--o-heroi)", overflow: "hidden" }}>
      <svg aria-hidden="true" width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        preserveAspectRatio="xMidYMid slice">{pecas}</svg>
    </div>
  );
}

export default function AvisoFesta({ aviso, onFechar }) {
  const [saindo, setSaindo] = useState(false);
  const [largo] = useState(() => typeof window !== "undefined" && window.innerWidth >= 700);
  const [arte, falhou] = useArte();
  const fechar = () => {
    if (saindo) return;
    setSaindo(true);
    setTimeout(onFechar, 300);
  };
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape") fechar(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const { tipo, titulo } = aviso;
  const W = largo ? 440 : 342;
  if (!arte && !falhou) return null; // a arte ainda está chegando (costuma ser instantâneo)
  return (
    <div className={"fx-aviso" + (saindo ? " fx-saindo" : "")} role="presentation">
      <style>{`
        .fx-aviso{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;padding:18px;font-family:'Nunito',sans-serif}
        .fx-veu{position:absolute;inset:0;background:rgba(21,35,28,.42);transition:opacity .3s ease}
        html[data-tema="escuro"] .fx-veu{background:rgba(4,8,6,.66)}
        .fx-caixa{position:relative;transition:transform .28s var(--o-sai, cubic-bezier(.7,0,.84,0)),opacity .22s ease}
        .fx-saindo .fx-veu{opacity:0}
        .fx-saindo .fx-caixa{opacity:0;transform:translateY(18px) scale(.97)}
        .fx-cartao{width:${W}px;max-width:calc(100vw - 24px);border-radius:32px;overflow:hidden;background:var(--o-sf);box-shadow:var(--o-sombra-flut);
          color:var(--o-ink);font-weight:600;line-height:1.3}
        .fx-corpo{padding:${largo ? "24px 28px 26px" : "20px 22px 22px"};display:flex;flex-direction:column;gap:${largo ? 14 : 12}px}
        .fx-corpo h2{margin:0;font-family:'Fredoka',sans-serif;font-weight:600;font-size:${largo ? 40 : 34}px;line-height:1.05;letter-spacing:-.02em}
        .fx-corpo h2 span{color:var(--o-rosa)}
        .fx-corpo p{margin:0;font-size:${largo ? 16 : 15}px;font-weight:700;color:var(--o-soft);line-height:1.4;text-wrap:pretty}
        .fx-bt{height:54px;width:100%;border:none;border-radius:27px;background:var(--o-lima);color:var(--o-lima-ink);font:900 16px 'Nunito',sans-serif;
          cursor:pointer;transition:transform .14s ease-out}
        .fx-bt:active{transform:scale(.97)}
        ${arte ? arte.CSS_FESTA : ""}
      `}</style>
      <div className="fx-veu"><div className="fx-veu-in" style={{ position: "absolute", inset: 0 }} /></div>
      <div className="fx-caixa">
        <div className="fx-entra">
          <div className="fx-cartao" role="dialog" aria-modal="true" aria-labelledby="fx-tit">
            {/* arte fixa do próprio app (gerada do quadro), sem nada vindo de fora */}
            {arte && (
              <div style={{ position: "relative", overflow: "hidden" }}>
                {arte.PALCO[tipo] ? <div dangerouslySetInnerHTML={{ __html: arte.PALCO[tipo][largo ? "mac" : "cel"] }} /> : <PalcoNovo tipo={tipo} largo={largo} />}
                <Boneco tipo={tipo} largo={largo} />
              </div>
            )}
            <div className="fx-corpo">
              <h2 id="fx-tit" className="fx-tx1">{titulo}<span>.</span></h2>
              <p className="fx-tx2">{TEXTOS[tipo]}</p>
              <div className="fx-tx3" style={{ marginTop: largo ? 8 : 6 }}>
                <button className="fx-bt" autoFocus onClick={fechar}>Ver minhas contas</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
