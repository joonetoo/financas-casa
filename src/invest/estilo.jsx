import React from "react";

// Estilos da aba Investimentos no visual Oink 2.0 "Creme" (aprovado em 05/12/2026).
// Só aparência e movimento. As cores vêm das variáveis --o-* do tema; aqui ficam as
// peças iv-*. Os tamanhos que o tema antigo ainda força no Mac (bloco "Refino 2026-11"
// do tema.jsx) e as peças mc-* usadas dentro desta aba são acertados em
// src/visual/invest.js, que é carregado por último.
export function IVStyles() {
  return (
    <style>{`
/* cores suaves que só esta aba usa (céu, rosa e lilás; menta e manteiga já vêm do tema) */
.iv{--iv-ceu-f:#D6E7F6;--iv-ceu-t:#22608F;--iv-rosa-f:#FADBE4;--iv-rosa-t:#A53560;--iv-lilas-f:#E3DCF6;--iv-lilas-t:#4E3F9A;--iv-lilas-bola:rgba(255,255,255,.35);
  --iv-veu:rgba(21,35,28,.42)}
html[data-tema="escuro"] .iv{--iv-ceu-f:#1E3447;--iv-ceu-t:#A9D0F2;--iv-rosa-f:#432531;--iv-rosa-t:#F7B0C6;--iv-lilas-f:#2E2A4D;--iv-lilas-t:#CFC6F7;--iv-lilas-bola:rgba(255,255,255,.06);
  --iv-veu:rgba(4,8,6,.66)}
/* o número que rola guarda os espaços ("R$ 452 mil") */
.iv .o-rola{white-space:pre}

/* ---------------- topo ---------------- */
.iv-topo-bts{display:flex;gap:8px;align-items:center;margin-left:auto}
.mc-larga .iv-red{width:48px;height:48px}
.mc-larga .iv-cta{height:48px;padding:0 22px;font-size:15px}

.iv-col{display:flex;flex-direction:column;gap:10px;min-width:0}
.mc-larga .iv-col{gap:14px}
.iv-mac-topo{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:stretch}
.iv-lado{position:sticky;top:24px;display:flex;flex-direction:column;min-width:0}
.iv-lista-rola{max-height:calc(100vh - 400px);min-height:220px;overflow-y:auto;scrollbar-width:thin;margin-right:-8px;padding-right:8px}
.iv-estica{flex:1}
@media (max-width:1280px){.iv-mac-topo{grid-template-columns:minmax(0,1fr)}}

.iv-card{background:var(--o-sf);padding:16px;min-width:0}
.mc-larga .iv-card{padding:18px 20px}
.iv-card-lista{padding-top:4px;padding-bottom:4px}
.mc-larga .iv-card-lista{padding-top:18px;padding-bottom:8px}
.iv-sec{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.iv-sec h2{margin:0;font-size:17px;font-weight:900;letter-spacing:-.01em;line-height:1.25}
.iv-sec > span{font-size:12.5px;font-weight:700;color:var(--o-faint);white-space:nowrap}
.iv-sec-fora{padding:10px 8px 0}
.iv-link{border:none;background:none;color:var(--o-soft);font:800 12.5px 'Nunito',sans-serif;cursor:pointer;padding:10px 6px;margin:-10px -6px;border-radius:12px}
.iv-link:hover{color:var(--o-ink)}

/* ---------------- cartão verde (.o-heroi) ---------------- */
.iv-hero{padding:20px}
.iv-hero-rot{font-size:14px;font-weight:800;opacity:.85}
.iv-hero-num{display:flex;align-items:baseline;gap:6px;margin-top:6px;font-size:44px;font-weight:900;line-height:1;letter-spacing:-.025em;white-space:nowrap}
.iv-hero-num > small{font-size:.42em;font-weight:800;letter-spacing:0;opacity:.75}
.iv-hero-num > span{display:inline-flex;align-items:baseline}
.iv-hero-num > span > small{display:inline-flex;font-size:.5em;font-weight:900;opacity:.7}
.mc-larga .iv-hero-num{font-size:50px}
.iv-hero-det .iv-hero-num{font-size:40px}
.iv-lado .iv-hero-det .iv-hero-num{font-size:36px}
.iv-pills{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.iv-pill b{font-weight:900}
.iv-hero .iv-pos{color:var(--o-lima-base)} .iv-hero .iv-neg{color:var(--o-rosa)}
.iv-liq{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;padding:12px 14px;border-radius:18px;background:rgba(255,255,255,.1)}
.iv-liq span{font-size:12.5px;font-weight:700;line-height:1.35}
.iv-liq span small{font-size:inherit;opacity:.75}
.iv-liq b{font-size:18px;font-weight:900;white-space:nowrap}
.iv-pills + .iv-liq{margin-top:10px}
.iv-hero-num + .iv-liq{margin-top:14px}
/* linha "ao vivo": a bolinha pulsa só com opacidade e tamanho */
.iv-vivo{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:12px;font-weight:700;line-height:1.35;opacity:.85}
.iv-vivo i{width:8px;height:8px;border-radius:50%;flex-shrink:0;background:var(--o-lima-base);animation:iv-pulsa 2.4s ease-in-out infinite}
.iv-vivo.off i{background:var(--o-moeda);animation:none}
@keyframes iv-pulsa{50%{opacity:.35;transform:scale(.8)}}

/* ---------------- três números ---------------- */
.iv-tres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.iv-tres > div{display:flex;flex-direction:column;gap:3px;padding:12px 14px;border-radius:20px;min-width:0;background:var(--o-ok-f);color:var(--o-ok-t)}
.iv-tres > div.t2{background:var(--o-av-f);color:var(--o-av-t)}
.iv-tres > div.t3{background:var(--iv-ceu-f);color:var(--iv-ceu-t)}
.iv-tres > div.er{background:var(--o-er-f);color:var(--o-er-t)}
.iv-tres b{font-size:18px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.iv-lado .iv-tres > div{padding:10px 12px}
.iv-lado .iv-tres b{font-size:16px}

/* ---------------- aviso de taxa ---------------- */
.iv-aviso-taxa{display:flex;gap:10px;align-items:flex-start;padding:14px 16px;border-radius:22px;background:var(--o-av-f);color:var(--o-av-t);font-size:13.5px;font-weight:700;line-height:1.45}
.iv-aviso-taxa svg{flex-shrink:0;margin-top:1px}
.iv-aviso-taxa .iv-link{color:inherit;font-weight:900;font-size:inherit;text-decoration:underline;text-underline-offset:3px;margin:-10px 0}

/* ---------------- evolução: barras gordinhas ---------------- */
.iv-per{position:relative;display:flex}
.iv-per button{position:relative;z-index:1;border:none;background:transparent;color:var(--o-soft);cursor:pointer;white-space:nowrap;transition:color .3s ease}
.iv-per button::after{content:"";position:absolute;inset:-8px 0}
.iv-per button.on{color:var(--o-bg);font-weight:900}
.iv-per-pil{position:absolute;top:0;left:0;z-index:0;border-radius:999px;background:var(--o-ink);pointer-events:none;will-change:transform,width}
.iv-graf{display:flex;gap:10px;padding-top:34px}
.iv-eixo{position:relative;flex:0 0 auto;width:42px;height:var(--alt)}
.iv-eixo span{position:absolute;right:0;transform:translateY(-50%);font-size:11px;font-weight:800;color:var(--o-faint);white-space:nowrap}
.iv-eixo span:nth-child(1){top:0} .iv-eixo span:nth-child(2){top:50%} .iv-eixo span:nth-child(3){top:100%}
.iv-barras{position:relative;flex:1;min-width:0;display:flex;gap:var(--vao,8px)}
.iv-bcol{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:8px}
.iv-barea{position:relative;width:100%;height:var(--alt);display:flex;align-items:flex-end}
.iv-b{position:relative;width:100%;border-radius:14px;background:var(--o-trilho);transform-origin:center bottom;transition:opacity .2s ease;
  animation:iv-cresce .8s var(--o-chega) both;animation-delay:calc(min(var(--i), 14) * 45ms)}
.iv-b i{position:absolute;left:0;right:0;top:0;min-height:4px;max-height:100%;border-radius:14px 14px 6px 6px;background:color-mix(in srgb, var(--o-ink) 24%, var(--o-trilho))}
.iv-bcol.ult .iv-b{background:var(--o-heroi)}
.iv-bcol.ult .iv-b i{background:var(--o-lima-base)}
.iv-barras:has(.foco) .iv-bcol:not(.foco) .iv-b{opacity:.5}
@keyframes iv-cresce{from{transform:scaleY(0)}}
.iv-bmes{height:16px;font-size:12px;font-weight:700;line-height:16px;color:var(--o-faint);white-space:nowrap}
.iv-bcol.ult .iv-bmes{font-weight:900;color:var(--o-ink)}
.iv-bolha{position:absolute;left:50%;z-index:1;transform:translate(-50%,-6px);height:24px;padding:0 9px;border-radius:12px;background:var(--o-ink);color:var(--o-bg);
  font-size:11.5px;font-weight:900;display:flex;align-items:center;white-space:nowrap;pointer-events:none;animation:iv-aparece .3s ease .6s both}
@keyframes iv-aparece{from{opacity:0}}
.iv-leg{display:flex;gap:14px;font-size:12px;font-weight:700;color:var(--o-soft);margin-top:10px}
.iv-leg i{display:inline-block;width:10px;height:10px;border-radius:5px;margin-right:6px;vertical-align:-1px}
.iv-leg i.g{background:var(--o-heroi)} .iv-leg i.r{background:var(--o-lima-base)}
.iv-tip{position:absolute;top:-30px;z-index:3;min-width:176px;padding:10px 12px;border-radius:16px;background:var(--o-ink);color:var(--o-bg);font:800 12.5px 'Nunito',sans-serif;
  pointer-events:none;box-shadow:var(--o-sombra-flut)}
.iv-tip b{display:block;font-weight:900;font-size:13px;margin-bottom:4px;text-transform:capitalize}
.iv-tip div{display:flex;justify-content:space-between;gap:16px}
.iv-tip span{font-weight:700;opacity:.72}

/* ---------------- meus investimentos ---------------- */
.iv-ic svg{display:block}
.iv-grp{border-bottom:1px solid var(--o-trilho)}
.iv-grp:last-child{border-bottom:none}
.iv-gcab{width:100%;display:flex;align-items:center;gap:12px;min-height:66px;padding:8px 0;border:none;background:none;color:var(--o-ink);text-align:left;cursor:pointer}
.iv-nome{font-size:15px;font-weight:900;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.iv-sub{font-size:12px;font-weight:700;color:var(--o-faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.iv-val{font-size:15px;font-weight:900;white-space:nowrap;text-align:right}
.iv-ganho{font-size:12px;font-weight:800;text-align:right;white-space:nowrap;color:var(--o-entrou)}
.iv-ganho.neg{color:var(--o-saiu)}
.iv-chev{color:var(--o-faint);display:flex;flex-shrink:0;transition:transform .35s var(--o-muda)}
.iv-grp.aberto .iv-chev{transform:rotate(180deg)}
/* abrir e fechar o grupo: a altura anima por grid-template-rows */
.iv-subs{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .3s var(--o-muda),visibility 0s .3s}
.iv-grp.aberto .iv-subs{grid-template-rows:1fr;visibility:visible;transition:grid-template-rows .45s var(--o-chega),visibility 0s}
.iv-subs-in{overflow:hidden;min-height:0}
.iv-it{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:54px;padding:8px 14px;margin-bottom:8px;border:none;border-radius:18px;
  background:var(--o-bg);color:var(--o-ink);text-align:left;cursor:pointer}
.iv-it .iv-nome{font-size:14px;font-weight:800}
.iv-it .iv-val{font-size:14px}
.iv-it.on{box-shadow:inset 0 0 0 2px var(--o-ink)}
.iv-it:focus-visible{outline:2px solid var(--o-ink);outline-offset:-2px}
.iv-tag{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 8px;border-radius:10px;font-size:11px;font-weight:900;margin-left:6px;vertical-align:1px;
  background:var(--o-av-f);color:var(--o-av-t)}
.iv-vazio{text-align:center;padding:26px 12px 22px;display:flex;flex-direction:column;align-items:center;gap:12px;color:var(--o-soft);font-size:14px;font-weight:700;line-height:1.5}
.iv-vazio b{font-size:18px;font-weight:900;color:var(--o-ink)}

/* ---------------- metas e "onde está o dinheiro" ---------------- */
.iv-meta{display:flex;flex-direction:column;gap:8px;width:100%;padding:12px 0;border:none;border-bottom:1px solid var(--o-trilho);background:none;color:var(--o-ink);text-align:left;cursor:pointer}
.iv-meta:last-child{border-bottom:none;padding-bottom:2px}
.iv-meta:first-of-type{padding-top:2px}
.iv-meta-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:14.5px;font-weight:800}
.iv-meta-top small{font-size:14.5px;font-weight:900}
.iv-barra{height:8px;border-radius:8px;background:var(--o-trilho);overflow:hidden}
.iv-barra i{display:block;height:100%;border-radius:8px;background:var(--o-entrou);transform-origin:left center;transform:scaleX(var(--p,0));
  transition:transform .6s var(--o-chega);animation:iv-enche .9s var(--o-chega) .1s both}
.iv-barra i.ouro{background:var(--o-moeda)}
@keyframes iv-enche{from{transform:scaleX(0)}}
.iv-meta-box{padding:14px 16px;border-radius:22px;background:var(--o-sf)}
.iv-lado .iv-meta-box{background:var(--o-bg)}
.iv-onde{display:flex;gap:4px;height:14px}
.iv-onde i{display:block;flex:1 1 0;min-width:8px;border-radius:7px;transform-origin:left center;animation:iv-enche .8s var(--o-chega) both;animation-delay:calc(var(--i) * 90ms)}
.iv-dleg{display:flex;gap:8px 20px;flex-wrap:wrap;margin-top:12px}
.iv-dleg > div{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:var(--o-soft);min-width:0}
.iv-dleg i{width:10px;height:10px;border-radius:5px;flex-shrink:0}
.iv-dleg span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.iv-dleg b{color:var(--o-ink);font-weight:900}
.iv-c-cdi{background:var(--o-ok-t)} .iv-c-selic{background:var(--o-av-t)} .iv-c-ipca{background:var(--iv-rosa-t)}

/* ---------------- dentro de um investimento ---------------- */
.iv-det{display:flex;flex-direction:column;gap:12px}
.iv-voltar{display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 16px 0 10px;border:none;border-radius:22px;background:var(--o-branco);color:var(--o-ink);
  font:800 14px 'Nunito',sans-serif;cursor:pointer;align-self:flex-start;transition:transform .14s ease-out}
.iv-voltar:active{transform:scale(.96)}
.iv-lado .iv-voltar{height:40px;background:var(--o-bg)}
.iv-det-cab{display:flex;align-items:center;gap:12px;min-width:0;padding:2px 2px 0}
.iv-det-cab h1{margin:0;font-size:22px;font-weight:900;line-height:1.15;letter-spacing:-.02em}
.iv-2bts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.iv-tela .iv-2bts .iv-bt-s{background:var(--o-branco)}
.iv-extrato.iv-card{padding-bottom:6px}
.iv-ext{width:100%;display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 0;border:none;border-bottom:1px solid var(--o-trilho);background:none;color:var(--o-ink);text-align:left;cursor:pointer}
.iv-ext:last-child{border-bottom:none}
.iv-ext .iv-nome{font-size:14.5px;font-weight:800}
.iv-seta{width:38px;height:38px;border-radius:36%;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.iv-seta.mais{background:var(--o-ok-f);color:var(--o-ok-t)}
.iv-seta.menos{background:var(--o-er-f);color:var(--o-er-t)}
.iv-seta.ajuste{background:var(--o-trilho);color:var(--o-soft)}
.iv-acoes-fim{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.iv-acoes-fim button{display:inline-flex;align-items:center;gap:7px;border:none;background:var(--o-branco);color:var(--o-ink);cursor:pointer;transition:transform .14s ease-out}
.iv-acoes-fim button:active{transform:scale(.96)}
.iv-lado .iv-acoes-fim button{background:var(--o-bg)}

/* ---------------- botões das janelas ---------------- */
.iv-bt{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:54px;padding:0 20px;border:none;border-radius:999px;font:900 15.5px 'Nunito',sans-serif;
  cursor:pointer;white-space:nowrap;transition:transform .14s ease-out}
.iv-bt:active{transform:scale(.97)}
.iv-bt-p{background:var(--o-lima);color:var(--o-lima-ink)}
.iv-bt-s{background:var(--o-bg);color:var(--o-ink);font-weight:800}
.iv-bt-apagar{background:transparent;color:var(--o-soft);font-weight:800;font-size:14.5px;padding:0 14px}
.iv-bt-apagar:hover{color:var(--o-saiu)}
.iv-bt-verm{background:var(--o-er-t);color:var(--o-er-f);font-size:14px;padding:0 16px}
.iv-bt-perigo{background:transparent;color:var(--o-saiu);font-weight:800}
.iv-bt-peq{height:44px;padding:0 16px;font-size:14px}
.mc-larga .iv-bt{height:48px;font-size:15px}
.mc-larga .iv-bt-peq{height:40px;font-size:13.5px}
.iv-form-bts{display:flex;gap:8px}
.iv-form-bts .iv-bt{flex:1 1 0;min-width:0}
.iv-form-bts .iv-bt-apagar,.iv-form-bts .iv-bt-verm,.iv-form-bts .iv-bt-perigo{flex:0 0 auto}
.iv-modal .iv-fechar{width:40px;height:40px;background:var(--o-bg)}

/* ---------------- formulários ---------------- */
.iv-tipos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.iv-tipo{display:flex;flex-direction:column;align-items:flex-start;gap:8px;border:none;background:var(--o-bg);color:var(--o-ink);font:800 13px 'Nunito',sans-serif;text-align:left;line-height:1.2;
  cursor:pointer;transition:background-color .2s ease,color .2s ease}
.iv-tipo.on{background:var(--o-ink);color:var(--o-bg)}
.iv-modo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.iv-modo button{display:flex;flex-direction:column;align-items:flex-start;gap:3px;border:none;background:var(--o-bg);color:var(--o-ink);font:900 14px 'Nunito',sans-serif;text-align:left;cursor:pointer;
  transition:box-shadow .2s ease}
.iv-modo button small{font-size:12px;font-weight:700;color:var(--o-faint);line-height:1.3}
.iv-modo button.on{box-shadow:inset 0 0 0 2px var(--o-ink)}
.iv-ajuda{font-size:12.5px;font-weight:700;color:var(--o-faint);line-height:1.45;margin:0;padding:0 4px}
.iv-linha-mov{display:grid;grid-template-columns:46px minmax(0,1.1fr) minmax(0,1fr) 40px;gap:8px;align-items:center}
.iv-sinal{border:none;background:var(--o-bg);font:900 20px/1 'Nunito',sans-serif;cursor:pointer}
.iv-sinal.mais{color:var(--o-entrou)} .iv-sinal.menos{color:var(--o-saiu)}
.iv-tirar{width:40px;height:40px;border-radius:50%;border:none;background:transparent;color:var(--o-faint);display:flex;align-items:center;justify-content:center;cursor:pointer}
.iv-tirar:hover:not(:disabled){background:var(--o-bg);color:var(--o-saiu)}
.iv-tirar:disabled{opacity:.35;cursor:default}
.iv-calc{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-radius:22px;background:var(--o-ok-f);color:var(--o-ok-t)}
.iv-calc span{font-size:14px;font-weight:800;line-height:1.3}
.iv-calc small{display:block;font-size:12px;font-weight:700;opacity:.8}
.iv-calc b{font-size:18px;font-weight:900;white-space:nowrap}
.iv-sel{appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%237C8678' stroke-width='2.5' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 16px center;padding-right:42px!important;text-overflow:ellipsis}
.iv-caixa{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:22px;background:var(--o-bg)}
.iv-marcar{display:flex;align-items:center;gap:12px;min-height:52px;padding:8px 2px;border:none;border-bottom:1px solid var(--o-trilho);background:none;color:var(--o-ink);font:800 14.5px 'Nunito',sans-serif;
  text-align:left;width:100%;cursor:pointer}
.iv-marcar:last-child{border-bottom:none}
.iv-marcar-so{border-bottom:none;min-height:44px;padding:0 2px}
.iv-marca{width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--o-faint);flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;margin-left:auto;
  transition:background-color .2s ease,box-shadow .2s ease}
.iv-marcar.on .iv-marca{background:var(--o-lima);box-shadow:none;color:var(--o-lima-ink)}
/* calendário dentro das janelinhas: abre no meio do formulário (em vez de flutuar), assim a borda da janela nunca corta */
.iv-modal .mc-cal{position:static;width:100%;max-width:340px;margin:8px 0 0 auto;box-shadow:none}
.iv-modal .mc-menu-fundo{display:none}
.iv-modal .mc-2col:has(.mc-cal){grid-template-columns:minmax(0,1fr)}
.iv-modal .iv-linha-mov:has(.mc-cal) .mc-data{grid-column:1 / -1;grid-row:2}

@media (prefers-reduced-motion:reduce){
  .iv *,.iv *::before,.iv *::after{animation-duration:.001ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.001ms!important;transition-delay:0s!important}
}
    `}</style>
  );
}
