import React, { useEffect, useState, useCallback, useRef, useLayoutEffect } from "react";
import { esperarTudoSalvo } from "./salvamento.js";

// Identidade do Oink (aprovada em 2026-09-27):
//  - escuro = paleta "Menta & Chiclete"; claro = paleta "Pistache";
//  - logo em Fredoka 600; o app todo em Nunito;
//  - no Mac: vidro translúcido (estilo Liquid Glass); no celular: estilo One UI.
// As preferências (aparência, ordem, período) ficam só no aparelho.

// Pílula que desliza até o item ativo (mesmo movimento da aba Casa: começa
// lento, acelera e freia). O item ativo leva data-on="1"; a caixa precisa de
// position:relative. Devolve [ref da caixa, estilo da pílula].
const DESLIZE = "transform .44s cubic-bezier(.66,.01,.24,1.02), width .44s cubic-bezier(.66,.01,.24,1.02), height .44s cubic-bezier(.66,.01,.24,1.02), opacity .2s ease";
export function usePilula(deps) {
  const caixaRef = useRef(null);
  const primeira = useRef(true);
  const [estilo, setEstilo] = useState({ opacity: 0 });
  const ultimo = useRef("");
  const medir = useCallback((animar) => {
    const el = caixaRef.current && caixaRef.current.querySelector('[data-on="1"]');
    if (!el || !el.offsetWidth) { ultimo.current = ""; setEstilo((e) => ({ ...e, opacity: 0 })); return; }
    const transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px)`;
    const assinatura = `${el.offsetWidth}|${el.offsetHeight}|${transform}`;
    // já está no lugar certo: não mexe (assim uma medição extra nunca corta um deslize)
    if (assinatura === ultimo.current) return;
    ultimo.current = assinatura;
    setEstilo({
      opacity: 1, width: el.offsetWidth, height: el.offsetHeight, transform,
      transition: animar ? DESLIZE : "none",
    });
  }, []);
  useLayoutEffect(() => {
    medir(!primeira.current);
    primeira.current = false;
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // só quando a janela muda de tamanho de verdade: a aba Casa dispara um
    // "resize" de mentira ao aparecer (pra medir as pílulas dela), e isso
    // fazia a pílula da barra lateral pular em vez de deslizar
    const f = (e) => { if (e && e.isTrusted === false) return; medir(false); };
    window.addEventListener("resize", f);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(f);
    // a janela do app no Mac às vezes ainda está se arrumando nos primeiros
    // instantes: confere de novo algumas vezes logo depois de abrir
    const timers = [150, 500, 1200, 2500].map((ms) => setTimeout(() => medir(false), ms));
    window.addEventListener("load", f);
    return () => {
      window.removeEventListener("resize", f);
      window.removeEventListener("load", f);
      timers.forEach(clearTimeout);
    };
  }, [medir]);
  // Se a caixa ou os botões mudarem de tamanho depois (janela do app abrindo,
  // letra chegando atrasada), mede de novo, sem animar. A primeira resposta
  // do observador é só "comecei a olhar" e é ignorada, pra não cortar o deslize.
  useEffect(() => {
    const c = caixaRef.current;
    if (!c || typeof ResizeObserver === "undefined") return undefined;
    let comecou = false;
    const ro = new ResizeObserver(() => {
      if (!comecou) { comecou = true; return; }
      medir(false);
    });
    ro.observe(c);
    // a própria pílula (data-pilula) fica de fora: ela muda de tamanho ao deslizar
    Array.from(c.children).forEach((f) => { if (!f.hasAttribute("data-pilula")) ro.observe(f); });
    return () => ro.disconnect();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return [caixaRef, estilo];
}

const PREFS_KEY = "oink-prefs";
const PADRAO = { aparencia: "claro", ordem: "crescente", periodo: "mes" };

export function lerPrefs() {
  try {
    return { ...PADRAO, ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") };
  } catch (e) {
    return { ...PADRAO };
  }
}

export function usePrefs() {
  const [prefs, setPrefsState] = useState(lerPrefs);
  useEffect(() => {
    const f = () => setPrefsState(lerPrefs());
    window.addEventListener("oink-prefs", f);
    return () => window.removeEventListener("oink-prefs", f);
  }, []);
  const setPref = useCallback((k, v) => {
    const novo = { ...lerPrefs(), [k]: v };
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(novo)); } catch (e) { /* só nesta sessão */ }
    setPrefsState(novo);
    window.dispatchEvent(new Event("oink-prefs"));
  }, []);
  return [prefs, setPref];
}

export function plataforma() {
  const ua = navigator.userAgent || "";
  const toque = navigator.maxTouchPoints > 1;
  if (/Macintosh|Mac OS X/.test(ua) && !toque) return "mac";
  if (/Android|iPhone|iPad/.test(ua) || toque) return "celular";
  return "pc";
}

// aplica tema e plataforma no <html> (as cores de TODAS as abas saem daí)
export function useTemaNoDocumento() {
  const [prefs] = usePrefs();
  const [escuroSistema, setEscuroSistema] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const m = window.matchMedia("(prefers-color-scheme: dark)");
    const f = () => setEscuroSistema(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  const tema = prefs.aparencia === "auto" ? (escuroSistema ? "escuro" : "claro") : prefs.aparencia;
  useEffect(() => {
    const h = document.documentElement;
    h.dataset.tema = tema;
    h.dataset.plat = plataforma();
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", tema === "claro" ? "#F2EFE6" : "#0E1712");
  }, [tema]);
  return tema;
}

export function TemaStyles() {
  return (
    <style>{`
@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700;800;900&family=Fredoka:wght@500;600&display=swap');

/* ---------------- cores ---------------- */
html[data-tema="escuro"]{
  color-scheme:dark;
  --o-bg:#0E1712; --o-sf:#17231C; --o-sf2:#213128; --o-sf3:#17231C; --o-ink:#F1F5EA; --o-soft:#B7C2B4;
  --o-faint:#8E9A8C; --o-line:#2A3B31; --o-line2:#22332A; --o-verde:#1E8A5E; --o-entrou:#6FDCA4;
  --o-entrou-deep:#06301E; --o-saiu:#FF8076; --o-rosa:#FF8BA5; --o-rosa-deep:#3A0A1D; --o-rosa-sombra:#C94477;
  --o-moeda:#FFC94D; --o-warn:#F2C14E; --o-sombra:rgba(0,0,0,.55);
  --o-hero1:#1F5A41; --o-hero2:#1F5A41;
  /* novos do Oink 2.0 */
  --o-branco:#24362C; --o-trilho:#213128; --o-lima:#CFE35A; --o-lima-ink:#1D2A0E; --o-lima-base:#CFE35A;
  --o-heroi:#1F5A41; --o-heroi2:#2B6E51; --o-sobre:#F3F7EA;
  --o-ok-f:#1D3A2A; --o-ok-t:#9FE0B6; --o-av-f:#3B3414; --o-av-t:#EBD877; --o-er-f:#432723; --o-er-t:#F5B0A6;
  --o-sombra-flut:0 14px 34px -14px rgba(0,0,0,.7);
}
html[data-tema="claro"]{
  color-scheme:light;
  --o-bg:#F2EFE6; --o-sf:#FCFBF6; --o-sf2:#EFECE1; --o-sf3:#FCFBF6; --o-ink:#15231C; --o-soft:#4F5A50;
  --o-faint:#636B5F; --o-line:#E4E0D2; --o-line2:#ECE9DD; --o-verde:#1E8A5E; --o-entrou:#1A7F55;
  --o-entrou-deep:#FFFFFF; --o-saiu:#C8473E; --o-rosa:#FF8BA5; --o-rosa-deep:#3A0A1D; --o-rosa-sombra:#D95C86;
  --o-moeda:#F2B632; --o-warn:#A66C0C; --o-sombra:rgba(40,50,30,.20);
  --o-hero1:#17402F; --o-hero2:#17402F;
  /* novos do Oink 2.0 */
  --o-branco:#FFFFFF; --o-trilho:#E9E6DA; --o-lima:#CFE35A; --o-lima-ink:#1D2A0E; --o-lima-base:#CFE35A;
  --o-heroi:#17402F; --o-heroi2:#235541; --o-sobre:#F3F7EA;
  --o-ok-f:#D7EDDC; --o-ok-t:#1D6B46; --o-av-f:#F5ECBF; --o-av-t:#735A0C; --o-er-f:#F8D9D3; --o-er-t:#9E3B2E;
  --o-sombra-flut:0 14px 34px -14px rgba(40,50,30,.28);
}
/* curvas de movimento (uma família só): chegar, mudar de lugar, sair */
html{--o-chega:cubic-bezier(.16,1,.3,1);--o-muda:cubic-bezier(.65,0,.35,1);--o-sai:cubic-bezier(.7,0,.84,0)}
html,body{background:var(--o-bg)!important;color:var(--o-ink)}
body{font-family:'Nunito',sans-serif}
/* Android: tira o "vulto" escuro que o Chrome pinta por cima de tudo que é tocado */
*{-webkit-tap-highlight-color:transparent}

/* aba "Minhas contas": as variáveis dela passam a vir do tema */
html[data-tema] .mc-wrap{
  --bg:var(--o-bg); --sf:var(--o-sf); --sf2:var(--o-sf2); --sf3:var(--o-sf3); --ink:var(--o-ink); --soft:var(--o-soft);
  --faint:var(--o-faint); --line:var(--o-line); --line2:var(--o-line2); --ac:var(--o-entrou); --ac-deep:var(--o-entrou-deep);
  --ac-br:var(--o-entrou); --neg:var(--o-saiu); --warn:var(--o-warn);
  color-scheme:inherit; font-family:'Nunito',sans-serif;
}
html[data-tema] .mc-wrap *, html[data-tema] .mc-wrap button, html[data-tema] .mc-wrap input, html[data-tema] .mc-wrap textarea{font-family:'Nunito',sans-serif}

/* aba "Contas da casa": o visual dela mora em src/visual/casa.js (Oink 2.0) */

/* ===== Refino 2026-11 — escala geral (Investimentos, Calculadora, Configurações): só tamanho, sem mudar a estrutura ===== */
html[data-tema] .iv-card{border-radius:20px}
html[data-tema] .iv-topo{margin:0 0 12px;min-height:44px}
html[data-tema] .iv-titulo{font-size:22px}
html[data-tema] .iv-tres span{text-transform:none;letter-spacing:0;font-size:12.5px;font-weight:700}
html[data-tema] .cv-grupo h3{text-transform:none;letter-spacing:0;font-size:13px}
html[data-tema] .cv-hero{border-radius:20px}
html[data-tema] .iv-hero .mc-hero-num{font-size:40px;margin:6px 0 10px}
html[data-tema] .iv-hero .mc-hero-ic{position:absolute;right:18px;top:18px}
html[data-tema] .cf-sec{text-transform:lowercase;letter-spacing:0;font-size:13px;font-weight:800;padding:16px 8px 8px}
html[data-tema] .cf-sec::first-letter{text-transform:uppercase}
html[data-tema] .cf-caixa{border-radius:20px}
html[data-tema] .cf-modal{border-radius:20px}
html[data-tema] .cf-larga{left:242px}
/* Mac: botões ~34px com raio ~11 */
html:not([data-plat="celular"]) .mc-larga .iv-mac{grid-template-columns:minmax(0,1fr) 380px;gap:16px}
html:not([data-plat="celular"]) .mc-larga .iv-mac-topo, html:not([data-plat="celular"]) .mc-larga .iv-lado{gap:16px}
html:not([data-plat="celular"]) .mc-larga .cv-mac{gap:16px}
html:not([data-plat="celular"]) .mc-wrap .cv-abas{padding:3px;border-radius:12px}
html:not([data-plat="celular"]) .mc-wrap .cv-abas button{height:34px;padding:0 16px;border-radius:9px;font-size:13.5px}
html:not([data-plat="celular"]) .mc-wrap .cv-abas .cv-pil{border-radius:9px}
html:not([data-plat="celular"]) .mc-wrap .cv-perg{padding:3px;border-radius:12px}
html:not([data-plat="celular"]) .mc-wrap .cv-perg button{height:32px;border-radius:9px;font-size:13.5px}
html:not([data-plat="celular"]) .mc-wrap .cv-perg .cv-pil{border-radius:9px}
html:not([data-plat="celular"]) .mc-wrap .cv-chip{height:32px;border-radius:10px;font-size:13px;padding:0 12px}
html:not([data-plat="celular"]) .mc-wrap .cv-chip-meu{padding:0}
html:not([data-plat="celular"]) .mc-wrap .cv-chip-nome{padding:0 12px}
html:not([data-plat="celular"]) .mc-wrap .cv-bt{height:34px;border-radius:11px;font-size:13px;padding:0 14px}
html:not([data-plat="celular"]) .mc-wrap .cv-salvar input{min-height:40px;border-radius:11px;font-size:14.5px}
html:not([data-plat="celular"]) .mc-wrap .iv-per{padding:3px;border-radius:11px}
html:not([data-plat="celular"]) .mc-wrap .iv-per button{height:28px;border-radius:8px}
html:not([data-plat="celular"]) .mc-wrap .iv-2bts .mc-btn-rosa, html:not([data-plat="celular"]) .mc-wrap .iv-2bts .mc-btn-s{height:36px;border-radius:11px}
html:not([data-plat="celular"]) .mc-wrap .iv-acoes-fim button{height:34px;border-radius:11px;font-size:13px}
html:not([data-plat="celular"]) .mc-wrap .iv-sinal{height:40px;border-radius:11px}
html:not([data-plat="celular"]) .mc-wrap .iv-tipo, html:not([data-plat="celular"]) .mc-wrap .iv-modo button{border-radius:14px;padding:10px 12px}
html:not([data-plat="celular"]) .mc-wrap .iv-pill{height:28px;font-size:12.5px}
html:not([data-plat="celular"]) .cf-topo h1{font-size:22px}
html:not([data-plat="celular"]) .cf-ib{width:34px;height:34px;border-radius:11px}
html:not([data-plat="celular"]) .cf-item{padding:11px 16px}
html:not([data-plat="celular"]) .cf-bt-verde, html:not([data-plat="celular"]) .cf-bt-perigo{height:34px;border-radius:11px}
html:not([data-plat="celular"]) .cf-modal .cf-linha-bts button{height:38px;border-radius:11px;font-size:14px}

/* ---------------- logo ---------------- */
.oink-logo{font-family:'Fredoka',sans-serif!important;font-weight:600;letter-spacing:-.02em;line-height:1}
.oink-logo i{font-style:normal;color:var(--o-rosa)}

/* ---------------- animações da marca ---------------- */
@keyframes oink-cai{0%{transform:translateY(-26px);opacity:0}25%{opacity:1}60%{transform:translateY(6px);opacity:1}80%,100%{transform:translateY(6px);opacity:0}}
.oink-moeda-cai{animation:oink-cai 1.1s cubic-bezier(.5,0,.3,1) 1}
@keyframes oink-pulo{0%{transform:scale(1)}40%{transform:scale(1.22)}65%{transform:scale(.92)}100%{transform:scale(1)}}
.oink-pulo{animation:oink-pulo .5s cubic-bezier(.34,1.56,.64,1)}
@keyframes oink-narina{0%,100%{transform:scale(1);opacity:.5}50%{transform:scale(1.35);opacity:1}}
@keyframes oink-sobe{from{transform:translateY(14px);opacity:0}to{transform:none;opacity:1}}
@keyframes oink-brilho{0%{transform:translateX(-160%) skewX(-20deg)}60%,100%{transform:translateX(420%) skewX(-20deg)}}
.oink-focinho{display:inline-flex;align-items:center;justify-content:center;gap:12px;width:96px;height:62px;border-radius:34px;background:var(--o-rosa)}
.oink-focinho span{width:14px;height:20px;border-radius:50%;background:#7A1F3C;animation:oink-narina 1.1s ease-in-out infinite}
.oink-focinho span+span{animation-delay:.25s}

/* ---------------- sem internet (Nível 1) ---------------- */
@keyframes oink-shimmer{0%{background-position:-200px 0}100%{background-position:200px 0}}
@keyframes oink-pulsa-x{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.oink-sn-fundo{position:absolute;inset:0;overflow:hidden;padding:70px 16px;display:flex;flex-direction:column;gap:8px;opacity:.5;filter:blur(1px)}
.oink-sn-skel{border-radius:14px;background:linear-gradient(90deg,var(--o-sf) 25%,var(--o-sf2) 37%,var(--o-sf) 63%);background-size:400px 100%;animation:oink-shimmer 1.6s linear infinite}
.oink-sn-escurece{position:absolute;inset:0;background:rgba(5,10,8,.35)}
.oink-sn-cartao{position:relative;z-index:1;max-width:340px;margin:auto;border-radius:28px;padding:30px 24px;background:var(--o-sf);border:1px solid var(--o-line);
  box-shadow:0 30px 60px -20px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center;animation:oink-sobe .4s cubic-bezier(.22,.9,.32,1)}
.oink-sn-focinho{position:relative;width:96px;height:62px}
.oink-sn-focinho .oink-focinho span{opacity:.55;animation:none}
.oink-sn-x{position:absolute;right:-10px;bottom:-10px;animation:oink-pulsa-x 1.8s ease-in-out infinite;filter:drop-shadow(0 4px 10px rgba(0,0,0,.4))}
.oink-sn-tit{font-family:'Fredoka',sans-serif;font-weight:600;font-size:19px;color:var(--o-ink)}
.oink-sn-sub{font-size:14px;color:var(--o-faint);line-height:1.5}
@media (prefers-reduced-motion:reduce){.oink-moeda-cai,.oink-pulo,.oink-focinho span,.oink-sn-skel,.oink-sn-x{animation:none!important}}

    `}</style>
  );
}

// Ícone do porquinho (o mesmo do app), pra usar dentro das telas
export function IconeOink({ size = 34, moedaCaindo = false }) {
  const id = React.useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ flexShrink: 0 }}>
      <defs>
        <clipPath id={`k${id}`}><path d="M50 0C88 0 100 12 100 50C100 88 88 100 50 100C12 100 0 88 0 50C0 12 12 0 50 0Z" /></clipPath>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1E8A5E" /><stop offset="1" stopColor="#0C5237" /></linearGradient>
        <linearGradient id={`c${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFB6C6" /><stop offset="1" stopColor="#FF8BA5" /></linearGradient>
        <linearGradient id={`m${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFD66B" /><stop offset="1" stopColor="#E9A21F" /></linearGradient>
      </defs>
      <g clipPath={`url(#k${id})`}>
        <rect width="100" height="100" fill={`url(#b${id})`} />
        <g transform="translate(7 7) scale(.86)">
          <path d="M27 57c-6-1-8-6-5-9" stroke="#FF8BA5" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <rect x="34" y="66" width="7" height="11" rx="3" fill="#FF8BA5" />
          <rect x="58" y="66" width="7" height="11" rx="3" fill="#FF8BA5" />
          <ellipse cx="49" cy="56" rx="23" ry="17" fill={`url(#c${id})`} />
          <ellipse cx="44" cy="49" rx="12" ry="5" fill="#fff" opacity=".35" />
          <path d="M58 42l5-9 5 11z" fill="#FF8BA5" />
          <ellipse cx="72" cy="57" rx="6" ry="6.5" fill="#FF8BA5" />
          <circle cx="70.6" cy="56" r="1.3" fill="#8C2A45" /><circle cx="73.8" cy="56" r="1.3" fill="#8C2A45" />
          <circle cx="63" cy="51" r="2" fill="#8C2A45" />
          <rect x="41" y="39.5" width="14" height="3.2" rx="1.6" fill="#8C2A45" />
          <g className={moedaCaindo ? "oink-moeda-cai" : ""}>
            <circle cx="48" cy="29" r="9.5" fill="#C98714" />
            <circle cx="48" cy="28" r="8.8" fill={`url(#m${id})`} />
            <circle cx="48" cy="28" r="6.2" fill="none" stroke="#C98714" strokeWidth="1.2" />
          </g>
        </g>
      </g>
    </svg>
  );
}

export function Carregando({ texto = "Carregando…" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "80px 16px", color: "var(--o-faint)", fontFamily: "Nunito, sans-serif", fontWeight: 700 }}>
      <span className="oink-focinho" aria-hidden="true"><span /><span /></span>
      {texto}
    </div>
  );
}

// Tela de "não deu pra carregar" (Nível 1 do offline): cartão flutuante sobre
// uma lista de esqueleto, com o focinho + um X vermelho no estilo da moeda de
// "pago". Nunca é mostrada por cima de dados — só quando o carregamento falhou
// de verdade (ver zero-data-loss: o gate de "carregado" nunca é ligado aqui).
// `titulo` e `sub` (opcionais) trocam só o texto — pra um erro que NÃO é de
// internet não aparecer como se fosse. O visual é o mesmo.
export function SemInternet({ onTentar, titulo: tituloProprio, sub: subProprio }) {
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  const titulo = tituloProprio || (offline ? "Ops, sem internet" : "Não deu pra carregar agora");
  const sub = subProprio || (offline
    ? "Suas contas aparecem assim que a conexão voltar"
    : "Verifique a internet e tente de novo — por segurança, nada será salvo até carregar direito");
  return (
    <div style={{ position: "relative", minHeight: "100vh" }}>
      <div className="oink-sn-fundo" aria-hidden="true">
        {[92, 78, 85, 70, 88, 74].map((w, i) => (
          <div key={i} className="oink-sn-skel" style={{ height: 54, width: `${w}%`, flexShrink: 0 }} />
        ))}
      </div>
      <div className="oink-sn-escurece" aria-hidden="true" />
      <div style={{ position: "relative", zIndex: 1, minHeight: "100vh", display: "flex", padding: 24 }}>
        <div className="oink-sn-cartao">
          <div className="oink-sn-focinho">
            <span className="oink-focinho" aria-hidden="true"><span /><span /></span>
            <svg className="oink-sn-x" viewBox="0 0 40 40" width={42} height={42} aria-hidden="true">
              <circle cx="20" cy="20" r="18" fill="#8F1E22" /><circle cx="20" cy="19" r="17" fill="#FF5A5F" />
              <path d="M14 14l12 12M26 14L14 26" stroke="#fff" strokeWidth="3.6" fill="none" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <div className="oink-sn-tit">{titulo}</div>
            <div className="oink-sn-sub" style={{ marginTop: 4 }}>{sub}</div>
          </div>
          <button className="mc-btn-s" style={{ height: 50, borderRadius: 18, padding: "0 26px", fontFamily: "Nunito, sans-serif", fontWeight: 800, fontSize: 15, border: "1px solid var(--o-line)", background: "transparent", color: "var(--o-ink)", display: "inline-flex", alignItems: "center", gap: 8 }} onClick={onTentar || (() => window.location.reload())}>
            <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></svg>
            Tentar de novo
          </button>
        </div>
      </div>
    </div>
  );
}

// Rede de proteção (2026-12-18): se uma parte do app quebrar por erro de programação,
// mostra este aviso SÓ no lugar dela (as outras abas continuam), em vez de a tela
// inteira ficar branca. Não lê nem grava dado. "Tentar de novo" recarrega a página,
// mas antes espera o que as outras abas ainda estão salvando chegar na nuvem.
export class Protecao extends React.Component {
  constructor(props) {
    super(props);
    this.state = { erro: null, aviso: null };
    this.tentar = this.tentar.bind(this);
  }
  static getDerivedStateFromError(erro) {
    return { erro };
  }
  componentDidCatch(erro, info) {
    console.error(`Oink: ${this.props.onde || "o app"} quebrou`, erro, info?.componentStack);
  }
  async tentar() {
    this.setState({ aviso: "Esperando as outras abas terminarem de salvar…" });
    if (await esperarTudoSalvo(6000)) window.location.reload();
    else this.setState({ aviso: "Ainda tem alteração que não chegou na nuvem (sem internet?). Não recarreguei, pra ela não se perder: tente de novo daqui a pouco." });
  }
  render() {
    if (!this.state.erro) return this.props.children;
    const { onde, cobrir } = this.props;
    const tela = (
      <SemInternet
        titulo={onde ? `Algo deu errado em ${onde}` : "Algo deu errado no app"}
        sub={this.state.aviso || "Seus dados estão seguros: o que já foi salvo continua na nuvem. Toque em Tentar de novo pra recarregar."}
        onTentar={this.tentar}
      />
    );
    // a geral (sem `onde`) fica fora do Shell: traz as próprias cores
    if (!onde) return <><TemaStyles />{tela}</>;
    // painel que abre por cima (Configurações): o aviso cobre a tela, senão ficaria escondido embaixo
    if (cobrir) return <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "var(--o-bg)", overflow: "auto" }}>{tela}</div>;
    return tela;
  }
}
