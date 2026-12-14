// Aviso de Natal / Ano novo (aprovado pelo Joel em 2026-12-14, quadro "Oink · Avisos de Natal e Ano novo").
// Aparece por cima do app na primeira abertura do período (ver src/festas.js) e só fecha no botão.
// A arte e a animação vêm de ./arte.js (gerado do quadro). Não lê nem grava dado nenhum: só o "já vi" no aparelho.
import React, { useEffect, useState } from "react";
import { PALCO, CSS_FESTA } from "./arte.js";

const TEXTOS = {
  natal: "Que a ceia seja farta e que o único susto do ano fique por conta do amigo secreto.",
  ano: "Ano novo, contas em dia e uma sobrinha guardada no fim de cada mês.",
};

export default function AvisoFesta({ aviso, onFechar }) {
  const [saindo, setSaindo] = useState(false);
  const [largo] = useState(() => typeof window !== "undefined" && window.innerWidth >= 700);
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
        ${CSS_FESTA}
      `}</style>
      <div className="fx-veu"><div className="fx-veu-in" style={{ position: "absolute", inset: 0 }} /></div>
      <div className="fx-caixa">
        <div className="fx-entra">
          <div className="fx-cartao" role="dialog" aria-modal="true" aria-labelledby="fx-tit">
            {/* arte fixa do próprio app (gerada do quadro), sem nada vindo de fora */}
            <div dangerouslySetInnerHTML={{ __html: PALCO[tipo][largo ? "mac" : "cel"] }} />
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
