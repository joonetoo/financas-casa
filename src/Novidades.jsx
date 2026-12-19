// Novidades da versão (pedido de 2026-12-09, jeito B aprovado): um cartão que aparece UMA vez
// por aparelho quando o app abre numa versão com novidade que vale contar. "Entendi" fecha e
// não volta mais; pra rever, Configurações → Novidades.
//
// Pra anunciar uma versão nova: troque VERSAO e a lista ITENS. Correção pequena não precisa:
// sem trocar VERSAO, o cartão não aparece de novo.
// Só guarda neste aparelho qual versão já foi vista (localStorage). Não lê nem grava dados.
import React, { useEffect } from "react";
import { Home, Sparkles, PiggyBank, Pencil, Calculator, LayoutGrid, ShieldCheck } from "./visual/Icone.jsx";
import { IconeOink } from "./tema.jsx";

export const VERSAO = "2026-12-19"; // = VERSAO_BOAS em BoasVindas.jsx: nesta versão o tutorial entra no lugar deste cartão
const DATA = "19 de dezembro";
const CHAVE = "oink-novidades-vista";

// soJoel / soAntonio: cada um vê só o que faz sentido pra conta dele
export const ITENS = [
  { icone: PiggyBank, cor: "#D6457A", titulo: "O porquinho ganhou corpo", texto: "Ele fica no cartão verde, comemora quando sobra, se assusta quando passa e se veste pra cada festa do ano." },
  { icone: Pencil, cor: "#3F86D6", titulo: "Trocar o valor com um toque", texto: "Toque no valor de uma conta pra mudar só ele, sem abrir o lançamento inteiro." },
  { icone: Calculator, cor: "#E0733F", titulo: "Lançar começa pelo valor", texto: "O teclado abre nos números e as categorias que você mais usa vêm primeiro." },
  { icone: Home, cor: "#2FA886", titulo: "Na Casa, um botão só pra lançar", texto: "O botão redondo abre o lançamento. Editar e apagar ficaram nos três pontinhos de cada linha.", soJoel: true },
  { icone: LayoutGrid, cor: "#3D4BB0", titulo: "Ícones novos", texto: "O do app e os de dentro dele, mais cheios e fáceis de ler. No Mac, a barra lateral e as telas também mudaram.", soJoel: true },
  { icone: LayoutGrid, cor: "#3D4BB0", titulo: "Ícones novos", texto: "O do app e os de dentro dele, mais cheios e fáceis de ler.", soAntonio: true },
  { icone: ShieldCheck, cor: "#1A7F55", titulo: "Seus dados mais protegidos", texto: "Antes de apagar tudo da Casa o app guarda uma cópia, a Casa ganhou registro de atividades e o restaurar confere se o backup é seu.", soJoel: true },
];

export function novidadesPendentes() {
  try {
    return localStorage.getItem(CHAVE) !== VERSAO;
  } catch (e) {
    return false; // sem acesso ao armazenamento do aparelho: não insiste
  }
}

export function marcarNovidadesVistas() {
  try { localStorage.setItem(CHAVE, VERSAO); } catch (e) { /* só neste aparelho */ }
}

export default function Novidades({ perfil, onFechar }) {
  const itens = ITENS.filter((it) => (!it.soJoel || perfil === "joel") && (!it.soAntonio || perfil === "antonio"));
  const fechar = () => { marcarNovidadesVistas(); onFechar(); };
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape") fechar(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="nv-fundo" onClick={fechar}>
      <style>{`
        .nv-fundo{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:18px;
          background:rgba(21,35,28,.42);animation:nv-fade .3s ease;font-family:'Nunito',sans-serif}
        html[data-tema="escuro"] .nv-fundo{background:rgba(4,8,6,.66)}
        .nv-card{width:100%;max-width:400px;max-height:calc(100dvh - 36px);overflow-y:auto;box-sizing:border-box;padding:22px 20px 18px;border-radius:32px;
          background:var(--o-sf);color:var(--o-ink);box-shadow:var(--o-sombra-flut);display:flex;flex-direction:column;gap:18px;
          animation:nv-entra .45s var(--o-chega, cubic-bezier(.16,1,.3,1))}
        .nv-topo{display:flex;align-items:center;gap:12px}
        .nv-topo small{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:800;color:var(--o-faint)}
        .nv-topo h2{margin:2px 0 0;font-size:23px;font-weight:900;letter-spacing:-.02em;line-height:1.1}
        .nv-lista{display:flex;flex-direction:column;gap:14px;margin:0;padding:0;list-style:none}
        .nv-lista li{display:flex;gap:12px;align-items:flex-start}
        .nv-lista .nv-ic{width:40px;height:40px;border-radius:14px;flex-shrink:0;display:flex;align-items:center;justify-content:center;
          background:color-mix(in srgb, var(--c) 20%, var(--o-sf));color:color-mix(in srgb, var(--c) 70%, var(--o-ink))}
        html[data-tema="escuro"] .nv-lista .nv-ic{background:color-mix(in srgb, var(--c) 26%, var(--o-sf));color:color-mix(in srgb, var(--c) 55%, #fff)}
        .nv-lista b{display:block;font-size:15px;font-weight:900;margin:2px 0 2px}
        .nv-lista span{display:block;font-size:13px;font-weight:700;color:var(--o-soft);line-height:1.35}
        .nv-ok{height:54px;border:none;border-radius:999px;background:var(--o-lima);color:var(--o-lima-ink);font:900 16px 'Nunito',sans-serif;cursor:pointer;
          transition:transform .14s ease-out}
        .nv-ok:active{transform:scale(.97)}
        .nv-pe{margin:0;text-align:center;font-size:12.5px;font-weight:700;color:var(--o-faint)}
        @keyframes nv-fade{from{opacity:0}}
        @keyframes nv-entra{from{opacity:0;transform:translateY(14px) scale(.97)}}
        @media (prefers-reduced-motion:reduce){.nv-fundo,.nv-card{animation:none}}
      `}</style>
      <div className="nv-card" role="dialog" aria-modal="true" aria-labelledby="nv-tit" onClick={(e) => e.stopPropagation()}>
        <div className="nv-topo">
          <IconeOink size={52} />
          <div>
            <small><Sparkles size={14} /> versão de {DATA}</small>
            <h2 id="nv-tit">O que tem de novo</h2>
          </div>
        </div>
        <ul className="nv-lista">
          {itens.map(({ icone: Icone, cor, titulo, texto }) => (
            <li key={titulo}>
              <span className="nv-ic" style={{ "--c": cor }} aria-hidden="true"><Icone size={19} strokeWidth={2.2} /></span>
              <div><b>{titulo}</b><span>{texto}</span></div>
            </li>
          ))}
        </ul>
        <button className="nv-ok" autoFocus onClick={fechar}>Entendi</button>
        <p className="nv-pe">Aparece uma vez. Pra rever: Configurações → Novidades</p>
      </div>
    </div>
  );
}
