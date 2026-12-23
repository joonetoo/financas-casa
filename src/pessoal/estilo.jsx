import React from "react";

// Oink 2.0 ("Creme", aprovado em 2026-12-05): visual da aba "Minhas contas" e das
// peças mc-* que o app inteiro reaproveita (botões, campos, pílulas, folha, modal,
// aviso, menus, calendário). Só aparência e movimento: nada aqui lê nem grava dados.
// As cores vêm das variáveis --o-* do tema (tema.jsx); as curvas, de --o-chega /
// --o-muda / --o-sai. Tudo com prefixo mc- pra não brigar com os estilos da casa.
export function MCStyles() {
  return (
    <style>{`
.mc-wrap{
  /* apelidos antigos (a aba Investimentos ainda usa): apontam pras cores do tema */
  --bg:var(--o-bg);--sf:var(--o-sf);--sf2:var(--o-sf2);--sf3:var(--o-sf3);--ink:var(--o-ink);--soft:var(--o-soft);--faint:var(--o-faint);
  --line:var(--o-line);--line2:var(--o-line2);--ac:var(--o-entrou);--ac-deep:var(--o-entrou-deep);--ac-br:var(--o-entrou);--neg:var(--o-saiu);--warn:var(--o-warn);
  --ease:var(--o-chega);--veu:rgba(21,35,28,.42);
  --tinta5:color-mix(in srgb, var(--o-ink) 5%, transparent);--tinta12:color-mix(in srgb, var(--o-ink) 12%, transparent);
  background:transparent;color:var(--o-ink);font-family:'Nunito',sans-serif;font-weight:600;line-height:1.3;
  font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;max-width:1320px;margin:0 auto;padding:18px 16px 24px;
}
html[data-tema="escuro"] .mc-wrap{--veu:rgba(4,8,6,.66)}
.mc-wrap *{box-sizing:border-box}
.mc-wrap button,.mc-wrap input,.mc-wrap textarea{font-family:'Nunito',sans-serif;color:inherit}
.mc-wrap button{cursor:pointer}
.mc-wrap button:focus-visible{outline:2px solid var(--o-ink);outline-offset:2px}
.mc-pos{color:var(--o-entrou)} .mc-neg{color:var(--o-saiu)} .mc-fraco{color:var(--o-faint)} .mc-peq{font-size:12.5px;font-weight:700}
.mc-perigo{color:var(--o-saiu)!important}
@keyframes mc-fade{from{opacity:0}}
@keyframes mc-aparece{from{opacity:0}}
@keyframes mc-entra{from{opacity:0;transform:translateY(12px)}}
@keyframes mc-menu-entra{from{opacity:0;transform:translateY(-8px)}}
@keyframes mc-folha-sobe{from{transform:translateY(104%)}}
@keyframes mc-modal-entra{from{opacity:0;transform:translateY(16px) scale(.98)}}
@keyframes mc-toast-sobe{from{opacity:0;transform:translateY(22px)}}
@keyframes mc-tempo{to{transform:scaleX(0)}}
@keyframes mc-barra{from{transform:translateX(-100%)}}
@keyframes mc-pisca{to{opacity:.3}}
/* valor que troca por bolinhas (olho): passagem suave */
.mc-vl{animation:mc-aparece .2s ease}

/* ---------------- botões ---------------- */
.mc-ib{width:44px;height:44px;border-radius:50%;border:none;background:var(--o-branco);display:inline-flex;align-items:center;justify-content:center;color:var(--o-ink);
  padding:0;flex-shrink:0;transition:transform .14s ease-out}
.mc-ib:active{transform:scale(.94)}
.mc-ib-plano{width:40px;height:40px;background:var(--o-bg)}
.mc-btn-p,.mc-btn-s,.mc-btn-perigo,.mc-btn-fraco,.mc-btn-verm{height:54px;border:none;border-radius:999px;font-size:15px;font-weight:800;display:inline-flex;align-items:center;
  justify-content:center;gap:8px;padding:0 20px;white-space:nowrap;transition:transform .14s ease-out}
.mc-btn-p:active,.mc-btn-s:active,.mc-btn-perigo:active,.mc-btn-verm:active,.mc-btn-rosa:active{transform:scale(.97)}
.mc-btn-p{background:var(--o-lima);color:var(--o-lima-ink)!important;font-size:16px;font-weight:900}
.mc-btn-p:disabled{opacity:.45}
.mc-btn-s{background:var(--o-bg);color:var(--o-ink)}
.mc-btn-perigo{background:var(--o-er-f);color:var(--o-er-t)!important}
.mc-btn-verm{background:var(--o-saiu);color:var(--o-sf)!important}
.mc-btn-fraco{background:transparent;color:var(--o-soft)}
.mc-btn-peq{height:40px;font-size:13.5px;padding:0 16px}
.mc-btn-p.mc-btn-peq{font-size:14px}
/* o botão principal de cada tela (o nome da classe é antigo: hoje é a pílula lima) */
.mc-btn-rosa{height:48px;padding:0 22px;border:none;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:8px;
  background:var(--o-lima);color:var(--o-lima-ink);font-size:15.5px;font-weight:900;white-space:nowrap;flex-shrink:0;transition:transform .14s ease-out}
.mc-wrap .mc-btn-rosa,.mc-wrap .o-cta,.mc-wrap .iv-bt-p,.mc-wrap .cv-bt{color:var(--o-lima-ink)}

/* ---------------- topo: porquinho · mês · busca · configurações ---------------- */
.mc-cab{display:flex;align-items:center;gap:6px;min-height:46px}
.mc-cab-esq{display:flex;align-items:baseline;gap:12px;min-width:0}
.mc-cab-tit{margin:0;font-size:30px;font-weight:900;letter-spacing:-.025em;line-height:1.1;white-space:nowrap}
.mc-cab > .mc-ib{width:42px;height:42px}
.mc-periodo{flex:1 1 0;min-width:0;position:relative;display:flex;align-items:center;justify-content:space-between;gap:0;height:46px;padding:4px;border-radius:23px;background:var(--o-branco)}
.mc-periodo > .mc-ib{position:relative;width:38px;height:38px;background:var(--o-bg)}
.mc-periodo > .mc-ib::after{content:"";position:absolute;inset:-4px}
.mc-per-centro{flex:1 1 0;min-width:0;display:flex;justify-content:center}
.mc-per-bt{display:inline-flex;align-items:center;justify-content:center;gap:4px;max-width:100%;height:38px;padding:0 2px;border:none;border-radius:19px;background:transparent;
  color:var(--o-ink);font-size:14px;font-weight:900;white-space:nowrap}
.mc-per-bt svg{color:var(--o-faint);flex-shrink:0;transition:transform .3s var(--o-chega)}
.mc-per-bt.on svg{transform:rotate(180deg)}
.mc-per-nome{overflow:hidden;text-overflow:ellipsis}
.mc-per-n{display:none}
.mc-menu-fundo{position:fixed;inset:0;z-index:44}
.mc-menu{position:absolute;top:52px;left:50%;margin-left:-130px;z-index:45;width:260px;padding:6px;border-radius:26px;background:var(--o-branco);
  box-shadow:var(--o-sombra-flut);display:flex;flex-direction:column;gap:2px;animation:mc-menu-entra .3s var(--o-chega)}
.mc-menu button{display:flex;justify-content:space-between;align-items:center;gap:10px;height:46px;padding:0 16px;border:none;border-radius:23px;background:transparent;
  color:var(--o-ink);font-size:15px;font-weight:800;text-align:left;white-space:nowrap}
.mc-menu button span{color:var(--o-faint);font-weight:700;font-size:13px}
.mc-menu button:not(.on):hover{background:var(--o-bg)}
.mc-menu button.on{background:var(--o-ink);color:var(--o-bg)}
.mc-menu button.on span{color:inherit;opacity:.75}
/* busca: botão redondo que vira campo */
.mc-fbusca{flex:0 0 auto;width:42px;height:42px;border-radius:21px;background:var(--o-branco);display:flex;align-items:center;overflow:hidden}
.mc-fbusca input{flex:1;width:0;min-width:0;height:100%;border:none;outline:none;background:transparent;color:var(--o-ink);font:800 15px 'Nunito',sans-serif;padding:0;opacity:0}
.mc-fbusca input::placeholder{color:var(--o-faint);opacity:1}
.mc-fbusca-bt{width:42px;height:42px;flex-shrink:0;border:none;background:transparent;color:var(--o-ink);display:flex;align-items:center;justify-content:center;border-radius:50%;padding:0}
.mc-fbusca-bt:focus-visible{outline-offset:-4px}
.mc-cab.buscando .mc-fbusca{flex:1 1 0;width:auto}
.mc-cab.buscando .mc-fbusca input{opacity:1;padding-left:18px;animation:mc-aparece .3s ease}
/* celular (proposta de dezembro): logo escrito, mês no meio com setas soltas, busca e Configurações em botões de 44 */
.mc-wrap:not(.mc-larga) .mc-cab{gap:8px}
.mc-cab-logo{display:flex;flex-shrink:0;padding:0 4px 0 2px}
.mc-wrap:not(.mc-larga) .mc-cab > .mc-ib,.mc-wrap:not(.mc-larga) .mc-fbusca,.mc-wrap:not(.mc-larga) .mc-fbusca-bt{width:44px;height:44px;border-radius:22px}
.mc-wrap:not(.mc-larga) .mc-periodo{padding:3px}
.mc-wrap:not(.mc-larga) .mc-periodo > .mc-ib{width:40px;height:40px;background:transparent}
.mc-wrap:not(.mc-larga) .mc-per-bt{font-size:15px}
.mc-wrap:not(.mc-larga) .mc-cab.buscando .mc-cab-logo{display:none}
@media (max-width:374px){
  .mc-wrap:not(.mc-larga) .mc-cab{gap:6px}
  .mc-wrap:not(.mc-larga) .mc-periodo > .mc-ib{width:34px}
  .mc-wrap:not(.mc-larga) .mc-per-bt svg{display:none}
}
/* celular: ao buscar (em todos os meses), o campo toma o lugar do seletor de mês */
.mc-wrap:not(.mc-larga) .mc-cab.buscando .mc-periodo{display:none}

/* ---------------- cartão verde do saldo ---------------- */
.mc-hero-rot{font-size:14px;font-weight:800;opacity:.85}
.mc-hero-num{font-weight:900;line-height:1.05;letter-spacing:-.025em;white-space:nowrap}
.mc-hero-num small{font-size:.55em}
.mc-hero-sobra .mc-hero-num{color:var(--o-lima-base)}
.mc-hero-falta .mc-hero-num{color:var(--o-rosa)}
.mc-hero-rs{font-size:18px;font-weight:800;letter-spacing:0;opacity:.75;margin-bottom:8px}
.mc-hero-int{font-size:44px}
.mc-hero-cent{font-size:22px;opacity:.7;margin:0 0 5px -4px}
.mc-hero-num.longo .mc-hero-int{font-size:34px}
.mc-hero-num.longo .mc-hero-cent{font-size:18px;margin-bottom:4px}
.mc-hero-num.longo .mc-hero-rs{font-size:15px;margin-bottom:6px}
/* celular: o porquinho fica DENTRO do cartão verde, à direita, em pé na sombra (preso pela base, como no Mac), nunca solto no alto.
   Ele fica na frente das luzinhas (.fx-pisca z 2) e o texto na frente de tudo, pra nunca ser coberto. */
.mc-heroi3{position:relative;margin-top:12px;padding:16px 18px;border-radius:30px;background:var(--o-heroi);color:var(--o-sobre)}
.mc-heroi3-bola{position:absolute;border-radius:50%;background:var(--o-heroi2);pointer-events:none}
.mc-heroi3-sombra{position:absolute;border-radius:50%;background:rgba(0,0,0,.26);filter:blur(5px);pointer-events:none}
/* no celular a bola e a sombra são desenhadas pelo próprio porquinho (acompanham o tamanho dele); as peças soltas ficam só no Mac */
.mc-heroi3:not(.mc-heroi-mac) > .mc-heroi3-bola, .mc-heroi3:not(.mc-heroi-mac) > .mc-heroi3-sombra{display:none}
.mc-heroi3:not(.mc-heroi-mac) > .mc-porco3d::before{content:"";position:absolute;z-index:-1;left:11%;top:14%;width:78%;height:78%;border-radius:50%;background:var(--o-heroi2)}
.mc-heroi3:not(.mc-heroi-mac) > .mc-porco3d::after{content:"";position:absolute;z-index:-1;left:24%;bottom:1.5%;width:52%;height:8%;border-radius:50%;background:rgba(0,0,0,.26);filter:blur(5px)}
.o-porco3d{display:block;pointer-events:none;user-select:none;-webkit-user-drag:none}
/* celular: ele ocupa quase a altura toda do cartão (cresce com o cartão), até onde não encosta no texto */
.mc-porco3d{position:absolute;right:-18px;bottom:4px;height:min(calc(100% + 12px),210px,calc(100vw - 204px));width:auto;aspect-ratio:1;z-index:4;transform-origin:50% 92%}
/* Carnaval e Páscoa têm enfeite em cima do cartão: ele desce pra dar lugar */
.mc-heroi3:has(> .fx-enfeite){margin-top:46px}
/* a moeda cai por trás da cabeça do porquinho (ele está na frente, z 4) */
.mc-moeda3d{position:absolute;right:67px;top:-44px;width:24px;height:24px;border-radius:50%;z-index:3;opacity:0;pointer-events:none;
  background:radial-gradient(circle at 36% 30%,#F7DA78,#D29E22 62%,#A87512);box-shadow:inset 0 -2px 0 rgba(0,0,0,.18);animation:mc-moeda3d .62s cubic-bezier(.5,0,.75,0)}
@keyframes mc-moeda3d{0%{opacity:0;transform:translateY(-14px)}18%{opacity:1}100%{opacity:1;transform:translateY(46px)}}
/* a coluna do texto acaba onde a cabeça do porquinho começa (ele cresce com a largura da tela) */
.mc-heroi3-txt{position:relative;z-index:5;max-width:min(198px,calc(25.5vw + 84px))}
.mc-hero-topo2{display:flex;align-items:center;gap:8px;min-height:34px}
.mc-hero-topo2 .mc-hero-rot{font-size:13.5px;opacity:.9}
.mc-heroi3 .mc-olho{position:relative;width:34px;height:34px;background:rgba(255,255,255,.14);color:inherit}
.mc-heroi3 .mc-olho::after{content:"";position:absolute;inset:-5px}
.mc-heroi3 .mc-olho:focus-visible{outline-color:var(--o-sobre)}
.mc-heroi3 .mc-hero-num{display:flex;align-items:flex-end;gap:6px;margin-top:6px;line-height:1;color:var(--o-sobre)}
/* sobrou = verdinho, faltou = vermelhinho leve (no celular também; a regra de cima deixava tudo branco) */
.mc-heroi3.mc-hero-sobra .mc-hero-num{color:var(--o-lima-base)}
.mc-heroi3.mc-hero-falta .mc-hero-num{color:var(--o-rosa)}
.mc-heroi3-linha{display:flex;flex-wrap:wrap;column-gap:4px;margin-top:9px;font-size:12.5px;font-weight:700;opacity:.86}
.mc-heroi3-linha span{white-space:nowrap}
.mc-heroi3-pil{display:inline-flex;align-items:center;gap:7px;height:36px;margin-top:12px;padding:0 14px 0 11px;border-radius:18px;background:rgba(255,255,255,.13);
  font-size:13px;font-weight:800;white-space:nowrap}
@media (max-width:374px){
  .mc-moeda3d{right:50px}
}
@media (prefers-reduced-motion:reduce){.mc-moeda3d{display:none}}

/* ---------------- cartão verde que encolhe ao rolar (19/12/2026) ----------------
   Ele fica preso no alto (sticky) e a borda de baixo acompanha a lista até virar uma faixa; os filtros grudam logo embaixo.
   O JS (pessoal/encolhe.js) só dá --p (0 aberto, 1 faixa), --enc-corte e o lugar do porquinho (--pq-*).
   O cartão nunca muda de altura de verdade (só é recortado), então a lista não pula. */
.mc-pagina{--enc-t:10px;--enc-h1:72px;--enc-gap:12px;--enc-rot-y:-11px;--enc-num-y:-20px;--enc-raio:30px}
.mc-pagina.mc-larga{--enc-t:94px;--enc-h1:82px;--enc-gap:16px;--enc-rot-y:-15px;--enc-num-y:-28px;--enc-raio:32px}
.mc-encolhe{--p:0;position:sticky;top:var(--enc-t);z-index:7}
.mc-encolhe[data-encolhendo]{clip-path:inset(-64px 0 var(--enc-corte,0px) 0 round 0 0 calc(var(--enc-raio) - 6px * var(--p)) calc(var(--enc-raio) - 6px * var(--p)))}
.mc-encolhe .mc-heroi3-linha,.mc-encolhe .mc-heroi3-txt > .mc-heroi3-pil,.mc-encolhe .mc-heroi-pils{opacity:calc(1 - var(--p) * 3.2)}
.mc-encolhe .mc-olho{opacity:calc(1 - var(--p) * 2)}
.mc-encolhe[data-faixa] .mc-heroi3-linha,.mc-encolhe[data-faixa] .mc-heroi3-pil,.mc-encolhe[data-faixa] .mc-olho{pointer-events:none;visibility:hidden}
.mc-encolhe .mc-hero-topo2{translate:0 calc(var(--p) * var(--enc-rot-y))}
.mc-encolhe .mc-hero-rot{transform-origin:0 50%;scale:calc(1 - .14 * var(--p))}
.mc-encolhe .mc-hero-num{transform-origin:0 0;translate:0 calc(var(--p) * var(--enc-num-y));scale:calc(1 - .5 * var(--p))}
.mc-encolhe > .mc-porco3d{translate:var(--pq-x,0px) var(--pq-y,0px);scale:var(--pq-s,1)}
.mc-encolhe > .mc-porco3d::before,.mc-encolhe > .mc-porco3d::after,.mc-encolhe > .mc-heroi3-bola,.mc-encolhe > .mc-heroi3-sombra{opacity:calc(1 - var(--p) * 2.5)}
.mc-encolhe > .fx-enfeite,.mc-encolhe[data-faixa] > .mc-moeda3d{opacity:calc(1 - var(--p) * 6)}
/* na faixa as luzinhas de Natal sairiam por cima do texto: elas se apagam enquanto o cartão encolhe */
.mc-encolhe .fx-pisca{opacity:calc(1 - var(--p) * 1.4)}
/* filtros: grudam embaixo da faixa; o fundinho creme atrás deles cobre a lista que passa por baixo */
.mc-pagina .mc-lista-card{display:flow-root}
.mc-pagina .mc-encolhe ~ .mc-fbar{position:sticky;top:calc(var(--enc-t) + var(--enc-h1) + var(--enc-gap));z-index:6;margin-top:var(--enc-gap)}
.mc-pagina .mc-encolhe ~ .mc-fbar::before{content:"";position:absolute;z-index:-1;left:-16px;right:-16px;bottom:-8px;pointer-events:none;
  height:calc(100% + 8px + var(--enc-t) + var(--enc-h1) + var(--enc-gap));background:var(--o-bg)}
.mc-pagina.mc-larga .mc-encolhe ~ .mc-fbar::before{left:-10px;right:-10px}

/* ---------------- filtros ---------------- */
.mc-fbar{display:flex;align-items:center;gap:8px;margin-top:12px}
.mc-chips{display:flex;align-items:center}
.mc-fpill{position:relative;flex:1 1 0;min-width:0;padding:4px;border-radius:22px;background:var(--o-branco)}
.mc-chip{position:relative;z-index:1;height:36px;padding:0 14px;border:none;border-radius:18px;background:transparent;color:var(--o-soft);font-size:13px;font-weight:800;
  display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;flex-shrink:0;transition:color .3s ease}
.mc-chip.on{color:var(--o-bg);font-weight:900}
.mc-chip.on:not([data-on]){background:var(--o-ink)}
.mc-fpill > .mc-chip[data-f]{flex:1 1 auto;min-width:0;padding:0 2px} /* largura pelo texto: "A receber" é o maior */
/* alvo de toque de 44px sem engordar a pílula */
.mc-fpill > .mc-chip::after{content:"";position:absolute;inset:-4px 0}
.mc-pilula{position:absolute;top:0;left:0;z-index:0;border-radius:999px;background:var(--o-ink);pointer-events:none;will-change:transform,width}
.mc-fbar-fim{display:flex;gap:8px;flex-shrink:0}
.mc-fred{position:relative;width:44px;height:44px;border-radius:22px;border:none;background:var(--o-branco);color:var(--o-ink);display:inline-flex;align-items:center;justify-content:center;
  gap:7px;padding:0;flex-shrink:0;font-size:14px;font-weight:800;white-space:nowrap;transition:transform .14s ease-out}
.mc-fred:active{transform:scale(.95)}
.mc-fred.on{background:var(--o-ink);color:var(--o-bg)}
.mc-fred-txt{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.mc-fred.txt{width:auto;padding:0 16px}
.mc-fred.txt .mc-fred-txt{position:static;width:auto;height:auto;overflow:visible;clip-path:none}
.mc-fred-n{position:absolute;top:-4px;right:-3px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--o-lima);color:var(--o-lima-ink);font-size:11px;font-weight:900;
  display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px var(--o-bg)}
/* seleção: contagem no lugar dos filtros, Cancelar no lugar do Selecionar */
.mc-sel-conta{flex:1 1 auto;min-width:0;display:inline-flex;align-items:center;height:36px;font-size:14px;font-weight:900;padding:0 12px;white-space:nowrap}
.mc-fpill > .mc-chip-todos{background:var(--o-bg);color:var(--o-ink)}
/* categorias escolhidas no filtro */
.mc-fcats{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;animation:mc-entra .3s var(--o-chega)}
.mc-chip-cat{display:inline-flex;align-items:center;max-width:100%;height:40px;padding:0 4px 0 5px;border-radius:20px;background:var(--o-ink);color:var(--o-bg);font-size:13.5px;font-weight:800}
.mc-chip-cat button{height:100%;min-width:0;border:none;background:none;color:inherit;font:inherit;display:inline-flex;align-items:center;gap:7px;padding:0 6px;white-space:nowrap;border-radius:18px}
.mc-chip-cat button:focus-visible{outline-color:var(--o-bg);outline-offset:-3px}
.mc-chip-cat-nome{overflow:hidden;text-overflow:ellipsis}
.mc-chip-cat-x{width:32px;justify-content:center;padding:0!important;opacity:.8}
.mc-chip-cat-x:hover{opacity:1}
.mc-pilhas{display:inline-flex}
.mc-pilhas .mc-ic{box-shadow:0 0 0 1.5px var(--o-ink)}
.mc-pilhas .mc-ic + .mc-ic{margin-left:-8px}
.mc-filtro-tot{font-size:13px;font-weight:700;color:var(--o-soft);padding:12px 8px 0}
.mc-filtro-tot b{font-weight:900;color:var(--o-ink)}
.mc-soma-cats{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding:14px 18px;border-radius:24px;background:var(--o-sf)}
.mc-soma-cats span{font-size:14px;font-weight:800;color:var(--o-faint);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mc-soma-cats b{font-size:20px;font-weight:900;white-space:nowrap}
.mc-sel-aviso{font-size:13px;color:var(--o-faint);font-weight:700;padding:10px 8px 0}
.mc-vazio{color:var(--o-faint);text-align:center;padding:40px 12px;line-height:1.6;font-size:14px;font-weight:700}
.mc-vazio b{color:var(--o-ink);font-weight:900}

/* ---------------- lista: um card por dia ---------------- */
.mc-corpo{display:block}
.mc-lista-card{min-width:0}
/* a entrada é da lista inteira e só quando ela nasce (troca de período ou busca), não a cada mudança */
.mc-lista-anim{animation:mc-entra .45s var(--o-chega)}
.mc-dia{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 8px 8px;font-size:13px;font-weight:900;color:var(--o-faint)}
.mc-dia span:last-child{font-weight:800;white-space:nowrap}
.mc-dia-hoje span:first-child{display:inline-flex;align-items:center;color:var(--o-ink)}
.mc-dia-hoje span:first-child::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--o-lima);box-shadow:0 0 0 2px var(--o-ink);margin:0 9px 0 2px;flex-shrink:0}
.mc-dia-card{padding:6px 14px;border-radius:24px;background:var(--o-sf)}
.mc-linha{display:flex;align-items:center;gap:8px;min-height:62px;margin:0 -6px;padding:0 6px;border-radius:18px}
.mc-linha.sel{background:var(--o-trilho)}
.mc-linha.marcada{background:color-mix(in srgb, var(--o-lima) 30%, transparent)}
.mc-linha-bt{flex:1 1 0;min-width:0;align-self:stretch;display:flex;align-items:center;gap:12px;background:none;border:none;padding:0;text-align:left;border-radius:14px}
.mc-ic{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.mc-nm{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:1px}
.mc-t{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mc-s{font-size:12.5px;font-weight:700;color:var(--o-faint);display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden}
.mc-s-txt{min-width:0;overflow:hidden;text-overflow:ellipsis}
.mc-val{font-size:15.5px;font-weight:900;white-space:nowrap}
.mc-val.mc-pos{color:var(--o-entrou)}
/* celular: título inteiro (até 2 linhas) e o valor num botão próprio, longe da marca de pago */
.mc-wrap:not(.mc-larga) .mc-linha-bt{gap:11px;padding:8px 0}
.mc-wrap:not(.mc-larga) .mc-t{font-size:14.5px;line-height:1.22;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.mc-wrap:not(.mc-larga) .mc-s{font-size:12px}
.mc-val-bt{flex-shrink:0;height:38px;padding:0 10px;border:none;border-radius:13px;background:var(--o-bg);color:var(--o-ink);font:inherit;display:inline-flex;align-items:center;
  position:relative;transition:transform .14s ease-out}
.mc-val-bt::after{content:"";position:absolute;inset:-4px 0}
/* a moeda de pago fica num alvo próprio de 44 px, afastada do valor, pra não desmarcar sem querer */
.mc-wrap:not(.mc-larga) .mc-moeda-bt{margin-left:4px}
.mc-val-bt:active{transform:scale(.96)}
.mc-val-bt .mc-val{font-size:14.5px}
.mc-linha.fora .mc-val-bt{opacity:.7}
/* fora da soma: apagadinha, valor riscado e etiqueta */
.mc-linha.fora .mc-ic,.mc-linha.fora .mc-t,.mc-linha.fora .mc-s-txt,.mc-linha.fora .mc-val,.mc-linha.fora .mc-icones{opacity:.5}
.mc-linha.fora .mc-val{text-decoration:line-through;text-decoration-thickness:2px}
.mc-fora-tag{display:inline-flex;align-items:center;gap:3px;height:19px;padding:0 7px;border-radius:99px;font-size:10.5px;font-weight:900;flex-shrink:0;background:var(--o-av-f);color:var(--o-av-t)}
/* faturamento que vem do TakeOne: o sinal embaixo do nome e, só quando há o que contar, a faixa embaixo da linha */
.mc-veio{display:flex;align-items:center;gap:4px;flex-shrink:0;font-size:12px;font-weight:800;color:var(--o-entrou);white-space:nowrap}
.mc-linha.com-aviso{flex-wrap:wrap;row-gap:0}
.mc-tk-aviso{flex:0 0 100%;box-sizing:border-box;padding:0 0 10px 53px} /* linha inteira: nunca sobe para o lado do valor */
.mc-tk-aviso span{display:inline-block;padding:8px 12px;border-radius:14px;background:var(--o-av-f);color:var(--o-av-t);font-size:12.5px;font-weight:800;line-height:1.35}
.mc-larga .mc-tk-aviso{padding:4px 0 10px 50px}
.mc-fora-roda{display:flex;align-items:center;gap:10px;margin-top:12px;padding:12px 18px;border-radius:22px;background:var(--o-sf);color:var(--o-faint);font-size:13px;font-weight:800}
.mc-fora-roda b{margin-left:auto;color:var(--o-soft);font-weight:900}
/* ícones da linha + balãozinho da observação (passar o mouse; no celular, tocar) */
.mc-icones{display:flex;align-items:center;gap:2px;color:var(--o-faint);flex-shrink:0}
.mc-obs{position:relative;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;cursor:pointer}
.mc-obs:hover,.mc-obs.aberta{color:var(--o-ink);background:var(--o-bg)}
.mc-balao{position:fixed;z-index:1000;width:max-content;min-width:180px;max-width:min(280px,calc(100vw - 24px));padding:12px 16px;border-radius:20px;
  background:var(--o-ink);color:var(--o-bg);font-size:14px;font-weight:700;line-height:1.4;text-align:left;white-space:normal;overflow-wrap:anywhere;cursor:auto;
  box-shadow:var(--o-sombra-flut);visibility:hidden;opacity:0;transform:translateY(6px);transition:opacity .18s ease,transform .3s var(--o-chega)}
.mc-balao.on{visibility:visible;opacity:1;transform:none}
.mc-balao::before{content:"";position:absolute;top:-6px;left:var(--seta,50%);margin-left:-7px;width:14px;height:14px;border-radius:3px;background:inherit;transform:rotate(45deg)}
.mc-balao.em-cima::before{top:auto;bottom:-6px}
.mc-balao small{display:block;font-size:12px;font-weight:800;opacity:.7;margin-bottom:3px}
/* marca de pago: a pagar = aro tracejado; pago = bolinha lima que cresce e o visto que se desenha */
.mc-moeda-bt{width:44px;height:44px;margin-right:-8px;border:none;background:transparent;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;padding:0}
.mc-selo{display:block;overflow:visible}
.mc-selo .sa{stroke:var(--o-faint);transition:opacity .2s ease}
.mc-selo .sb{fill:var(--o-lima);opacity:0;transform-origin:14px 14px;transform:scale(.6);transition:transform .2s var(--o-sai),opacity .15s ease}
.mc-selo .sc{stroke:var(--o-lima-ink);opacity:0;stroke-dasharray:18;stroke-dashoffset:18;transition:opacity .15s ease}
.mc-selo.pago .sa{opacity:0}
.mc-selo.pago .sb{opacity:1;transform:scale(1);transition:transform .32s var(--o-chega),opacity .2s ease}
.mc-selo.pago .sc{opacity:1;stroke-dashoffset:0;transition:stroke-dashoffset .36s var(--o-chega) .1s,opacity .1s ease .1s}
.mc-moeda-bt:hover .mc-selo:not(.pago) .sa{stroke:var(--o-ink)}
/* seleção de vários */
.mc-caixa{position:relative;width:26px;height:26px;border-radius:50%;border:2px solid var(--o-faint);background:transparent;flex-shrink:0;display:flex;align-items:center;justify-content:center;
  color:var(--o-lima-ink);padding:0;margin:0 2px}
.mc-caixa::after{content:"";position:absolute;inset:-10px}
.mc-caixa.on{background:var(--o-lima);border-color:var(--o-lima)}
.mc-sel-barra{display:flex;flex-direction:column;gap:4px;padding:6px;border-radius:31px;background:var(--o-branco);box-shadow:var(--o-sombra-flut);
  position:sticky;bottom:16px;margin-top:14px;animation:mc-toast-sobe .45s var(--o-chega)}
.mc-sel-barra.fixa{position:fixed;left:14px;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:35;max-width:640px;margin:0 auto}
.mc-sel-barra button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:50px;border:none;border-radius:25px;background:transparent;
  color:var(--o-ink);font-size:12px;font-weight:800;padding:0}
.mc-sel-barra button:disabled{opacity:.35}
/* no celular a barra com a soma é mais alta: a lista ganha espaço pra última conta não ficar escondida atrás dela */
.mc-selecionando:not(.mc-larga) .mc-lista-card{padding-bottom:40px}
.mc-sel-bts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
/* soma dos marcados: só pra ver; o número rola a cada toque */
.mc-sel-soma{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:10px 16px;border-radius:24px;background:var(--o-heroi);color:var(--o-sobre);animation:mc-entra .3s var(--o-chega)}
.mc-sel-soma-txt{display:flex;flex-direction:column;gap:2px;min-width:0}
.mc-sel-soma-rot{font-size:13px;font-weight:800;opacity:.9;white-space:nowrap}
.mc-sel-soma-sub{font-size:12px;font-weight:700;opacity:.8;overflow-wrap:anywhere}
.mc-sel-soma-num{display:flex;align-items:flex-end;gap:5px;flex-shrink:0;font-size:30px;font-weight:900;line-height:1;letter-spacing:-.025em;white-space:nowrap}
.mc-sel-soma-rs{font-size:13px;font-weight:800;letter-spacing:0;opacity:.75;margin-bottom:4px}
.mc-sel-soma-val{display:inline-flex;align-items:flex-end}
.mc-sel-soma-cent{font-size:15px;opacity:.7;margin-bottom:2px}
.mc-sel-vazio{display:flex;align-items:center;justify-content:center;min-height:56px;padding:0 16px;border-radius:24px;background:var(--o-bg);color:var(--o-soft);font-size:13.5px;font-weight:800;text-align:center}

/* ---------------- folha de lançar / editar ---------------- */
.mc-folha-fundo{position:fixed;inset:0;z-index:40;background:var(--veu);display:flex;align-items:flex-end;justify-content:center;padding-bottom:var(--teclado,0px);animation:mc-fade .4s ease}
.mc-folha{width:100%;max-width:640px;max-height:94vh;max-height:calc(100dvh - 40px - var(--teclado,0px));display:flex;flex-direction:column;overflow:hidden;background:var(--o-sf);
  border-radius:34px 34px 0 0;box-shadow:var(--o-sombra-flut);animation:mc-folha-sobe .55s var(--o-chega)}
.mc-folha::before{content:"";width:40px;height:5px;border-radius:3px;background:var(--o-trilho);align-self:center;margin-top:10px;flex-shrink:0}
.mc-form{display:flex;flex-direction:column;gap:14px;min-width:0}
.mc-form-topo{display:flex;align-items:center;justify-content:space-between;gap:10px}
.mc-form-tipo{font-size:12.5px;font-weight:800}
.mc-form-tit{font-size:22px;font-weight:900;letter-spacing:-.02em;line-height:1.15;overflow-wrap:anywhere}
/* o lançamento: cabeça, miolo que rola e os botões de salvar presos embaixo */
.mc-form-lanc{gap:0;min-height:0}
.mc-folha .mc-form-lanc{flex:1 1 auto}
.mc-form-lanc > .mc-form-topo{padding:10px 18px 12px;flex-shrink:0}
.mc-form-miolo{display:flex;flex-direction:column;gap:12px;padding:2px 18px 16px;min-height:0}
.mc-folha .mc-form-miolo,.mc-lado .mc-form-miolo{flex:1 1 auto;overflow-y:auto;overscroll-behavior:contain}
.mc-form-pe{display:flex;flex-direction:column;gap:10px;flex-shrink:0;padding:12px 18px 16px;border-top:1px solid var(--o-trilho);background:var(--o-sf)}
.mc-folha .mc-form-pe{padding-bottom:calc(16px + env(safe-area-inset-bottom))}
.mc-form-bts{display:flex;gap:10px}
.mc-form-bts button{flex:1 1 0;min-width:0}
.mc-form-pe .mc-form-bts .mc-btn-s{font-size:14px;padding:0 8px}
.mc-form-pe .mc-form-bts .mc-btn-p{flex-grow:1.15;padding:0 10px}
.mc-parc-nav{display:flex;align-items:center;justify-content:space-between;height:50px;padding:0 5px;border-radius:25px;background:var(--o-bg)}
.mc-parc-nav button{width:38px;height:38px;border:none;border-radius:50%;background:var(--o-sf);display:flex;align-items:center;justify-content:center;padding:0}
.mc-parc-nav button:disabled{opacity:.3}
.mc-parc-nav span{font-size:14px;font-weight:900}
/* pílula de opções: trilho claro e a opção ativa em pílula escura */
.mc-seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;padding:4px;border-radius:23px;background:var(--o-bg)}
.mc-seg button{height:38px;border:none;border-radius:19px;background:transparent;color:var(--o-soft);font-size:14px;font-weight:800;white-space:nowrap;padding:0 6px;
  transition:background-color .25s var(--o-muda),color .25s ease}
.mc-seg button.on{background:var(--o-ink);color:var(--o-bg);font-weight:900}
.mc-tela-in > .mc-seg{background:var(--o-branco)}
/* campos */
.mc-campo{display:flex;flex-direction:column;gap:6px;min-width:0}
.mc-rot{font-size:12.5px;font-weight:800;color:var(--o-faint);padding-left:4px}
.mc-inp{width:100%;min-height:50px;background:var(--o-bg);border:none;border-radius:17px;padding:0 14px;font-size:16px;font-weight:800;color:var(--o-ink);outline:none;transition:box-shadow .15s ease}
.mc-inp::placeholder{color:var(--o-faint);opacity:1}
.mc-inp:focus,.mc-wrap button.mc-inp:focus-visible{box-shadow:0 0 0 2px var(--o-ink);outline:none}
.mc-inp-valor{font-size:17px}
.mc-area{padding:12px 14px;min-height:76px;resize:vertical;font-weight:700;font-size:15px;line-height:1.4;display:block}
.mc-2col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.mc-cat-bt{display:flex;align-items:center;gap:9px;text-align:left;padding:0 14px 0 10px}
.mc-cat-bt span:not(.mc-ic){flex-grow:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mc-cat-bt > .mc-fraco:first-child{padding-left:4px}
.mc-valor-wrap{position:relative}
.mc-valor-wrap .mc-inp{padding-right:48px}
.mc-calc-bt{position:absolute;right:5px;top:50%;margin-top:-20px;width:40px;height:40px;border:none;border-radius:50%;background:transparent;color:var(--o-soft);display:flex;
  align-items:center;justify-content:center;padding:0}
.mc-calc-bt:hover{color:var(--o-ink)}
/* chave liga/desliga */
.mc-chave{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:15px;font-weight:800;position:relative;cursor:pointer;min-height:44px;padding:0 4px}
.mc-chave small{display:block;font-size:12px;font-weight:700;color:var(--o-faint);margin-top:1px}
.mc-chave input{position:absolute;opacity:0;width:1px;height:1px}
.mc-chave-trilho{width:48px;height:28px;border-radius:14px;background:var(--o-trilho);position:relative;flex-shrink:0;display:block;transition:background-color .25s ease}
.mc-chave-trilho span{position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:var(--o-branco);transition:transform .3s var(--o-muda),background-color .25s ease}
html[data-tema="escuro"] .mc-chave-trilho span{background:var(--o-faint)}
.mc-chave input:checked + .mc-chave-trilho,.mc-bt-op.on .mc-chave-trilho{background:var(--o-lima)}
.mc-chave input:checked + .mc-chave-trilho span,.mc-bt-op.on .mc-chave-trilho span{transform:translateX(20px);background:var(--o-lima-ink)}
.mc-chave input:focus-visible + .mc-chave-trilho{outline:2px solid var(--o-ink);outline-offset:2px}
.mc-chave-fora{padding:6px 12px;margin:0 -8px;border-radius:18px;background:var(--o-av-f)}
.mc-chave-fora small{color:var(--o-av-t)}
/* blocos "Repetir" e "Observação": um fundinho com a chave e, aberto, as opções dentro */
.mc-rep{display:flex;flex-direction:column;gap:10px;padding:4px 12px;border-radius:22px;background:var(--o-bg)}
.mc-rep.aberta{padding-bottom:12px}
.mc-rep .mc-inp,.mc-rep .mc-passo,.mc-rep .mc-seg,.mc-rep .mc-info{background:var(--o-sf)}
.mc-rep-obs .mc-rot{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.mc-bt-op{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:44px;padding:0 4px;border:none;background:transparent;color:var(--o-ink);
  font-size:15px;font-weight:800;text-align:left;border-radius:14px}
.mc-bt-op > span:first-child{display:inline-flex;align-items:center;gap:8px}
.mc-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mc-opt{display:flex;gap:9px;align-items:flex-start;text-align:left;padding:11px 12px;border:none;border-radius:18px;background:transparent;color:var(--o-ink);
  box-shadow:inset 0 0 0 2px var(--o-trilho);transition:box-shadow .2s ease}
.mc-opt.on{box-shadow:inset 0 0 0 2px var(--o-ink)}
.mc-opt b{display:block;font-size:14px;font-weight:900}
.mc-opt small{display:block;font-size:11.5px;font-weight:700;line-height:1.3;color:var(--o-faint);margin-top:2px}
.mc-dot{width:18px;height:18px;border-radius:50%;border:2px solid var(--o-faint);flex-shrink:0;margin-top:1px}
.mc-opt.on .mc-dot{border:6px solid var(--o-ink)}
.mc-rep-linha{display:grid;grid-template-columns:112px minmax(0,1fr);gap:10px}
.mc-rep-linha .mc-seg{border-radius:25px}
.mc-rep-linha .mc-seg button{height:42px;border-radius:21px;font-size:12.5px;padding:0 2px}
.mc-passo{height:50px;background:var(--o-bg);border-radius:25px;display:flex;align-items:center;justify-content:space-between;padding:0 5px}
.mc-passo button{width:38px;height:38px;border:none;border-radius:50%;background:var(--o-branco);font-size:20px;font-weight:800;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;flex-shrink:0}
.mc-passo input{flex:1;width:20px;min-width:0;text-align:center;background:none;border:none;font-size:17px;font-weight:900;outline:none;padding:0}
.mc-info{display:flex;gap:9px;align-items:flex-start;border-radius:18px;padding:11px 14px;font-size:13px;font-weight:700;line-height:1.45;background:var(--o-sf);color:var(--o-soft)}
.mc-info svg{flex-shrink:0;color:var(--o-entrou);margin-top:1px}
.mc-erro{background:var(--o-er-f);color:var(--o-er-t);border-radius:18px;padding:11px 16px;font-size:14px;font-weight:800}
.mc-acoes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding-top:4px}
.mc-acoes button{display:flex;flex-direction:column;align-items:center;gap:6px;background:none;border:none;color:var(--o-soft);font-size:12px;font-weight:800;padding:0;border-radius:14px}
.mc-acoes button span{width:50px;height:50px;border-radius:50%;background:var(--o-bg);display:flex;align-items:center;justify-content:center;color:var(--o-ink);transition:transform .14s ease-out}
.mc-acoes button:active span{transform:scale(.94)}
.mc-acoes .mc-perigo span{color:var(--o-saiu)}

/* ---------------- janelas: escolher categoria, período, perguntas ---------------- */
.mc-modal-fundo{position:fixed;inset:0;z-index:60;background:var(--veu);display:flex;align-items:flex-end;justify-content:center;animation:mc-fade .3s ease}
.mc-modal{width:100%;max-width:480px;background:var(--o-sf);border-radius:34px 34px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:14px;
  max-height:90vh;max-height:90dvh;overflow-y:auto;box-shadow:var(--o-sombra-flut);animation:mc-folha-sobe .5s var(--o-chega)}
@media (min-width:700px){
  .mc-modal-fundo{align-items:center;padding:18px}
  .mc-modal{border-radius:30px;padding-bottom:18px;animation:mc-modal-entra .4s var(--o-chega)}
}
/* com o calendário aberto, a janela ganha altura pra ele caber */
.mc-modal:has(.mc-cal){min-height:min(470px,90dvh)}
.mc-modal-lista{height:80vh;height:80dvh}
.mc-busca{display:flex;align-items:center;gap:8px;height:48px;flex-shrink:0;background:var(--o-bg);border-radius:24px;padding:0 16px;color:var(--o-faint)}
.mc-busca input{flex-grow:1;min-width:0;height:100%;background:none;border:none;outline:none;font-size:16px;font-weight:800;color:var(--o-ink)}
.mc-busca input::placeholder{color:var(--o-faint);opacity:1}
.mc-busca:focus-within{box-shadow:0 0 0 2px var(--o-ink)}
.mc-cat-lista{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;padding:0 8px;margin:0 -8px}
.mc-cat-grupo{font-size:12.5px;font-weight:800;color:var(--o-faint);padding:12px 4px 4px}
.mc-cat-item{display:flex;align-items:center;gap:12px;min-height:56px;flex-shrink:0;background:none;border:none;border-radius:18px;padding:0 8px;margin:0 -8px;font-size:15px;font-weight:800;text-align:left}
.mc-cat-item span:not(.mc-ic){flex-grow:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.mc-cat-item small{font-size:12px;font-weight:800}
.mc-cat-item:hover{background:var(--o-bg)}
.mc-cat-item.on{background:color-mix(in srgb, var(--o-lima) 30%, transparent)}
.mc-cat-marca{width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--o-faint);flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;margin-left:auto}
.mc-cat-item.on .mc-cat-marca{background:var(--o-lima);box-shadow:none;color:var(--o-lima-ink)}
.mc-cat-acoes{display:grid;grid-template-columns:1fr 2fr;gap:10px;flex-shrink:0}
.mc-cat-acoes .mc-btn-rosa{height:54px;padding:0 10px}
.mc-dialogo-fundo{align-items:center;padding:18px}
.mc-dialogo{border-radius:30px;align-items:stretch;text-align:center;padding:24px 18px 18px;max-width:420px;gap:12px;animation:mc-modal-entra .4s var(--o-chega)}
.mc-dialogo p{margin:0 0 4px;color:var(--o-soft);font-size:14px;font-weight:700;line-height:1.45}
.mc-dialogo-ic{width:56px;height:56px;border-radius:36%;background:var(--o-ok-f);color:var(--o-ok-t);display:flex;align-items:center;justify-content:center;align-self:center}
.mc-dialogo-ic.perigo{background:var(--o-er-f);color:var(--o-er-t)}
/* menu do calendário */
.mc-data{position:relative}
.mc-data-bt{display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;text-align:left}
.mc-data-bt svg{color:var(--o-soft);flex-shrink:0}
.mc-cal{position:absolute;top:56px;right:0;z-index:46;width:292px;padding:12px;border-radius:26px;background:var(--o-branco);box-shadow:var(--o-sombra-flut);animation:mc-menu-entra .3s var(--o-chega)}
.mc-2col > .mc-campo:first-child .mc-cal{right:auto;left:0}
.mc-cal-topo{display:flex;align-items:center;justify-content:space-between;padding:0 0 8px}
.mc-cal-topo b{font-size:15.5px;font-weight:900}
.mc-cal-topo button{width:38px;height:38px;border:none;border-radius:50%;background:var(--o-bg);color:var(--o-ink);display:flex;align-items:center;justify-content:center;padding:0}
.mc-cal-grade{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;justify-items:center}
.mc-cal-sem{text-align:center;font-size:12px;font-weight:900;color:var(--o-faint);padding:4px 0}
.mc-cal-dia{width:36px;height:36px;border:none;border-radius:50%;background:transparent;color:var(--o-ink);font-size:14px;font-weight:800;padding:0}
.mc-cal-dia:hover{background:var(--o-bg)}
.mc-cal-dia.hoje{background:var(--o-lima);color:var(--o-lima-ink);font-weight:900}
.mc-cal-dia.on{background:var(--o-ink);color:var(--o-bg);font-weight:900}
.mc-cal-hoje{width:100%;height:42px;margin-top:8px;border:none;border-radius:21px;background:var(--o-bg);color:var(--o-ink);font-size:14px;font-weight:900}
/* trocar só o valor (celular): cabeça, número grande, só este mês / em diante, teclado e salvar */
.mc-form-valor{gap:12px;padding:6px 16px calc(16px + env(safe-area-inset-bottom))}
.mc-fv-topo{display:flex;align-items:center;gap:12px;min-width:0}
.mc-fv-topo .mc-nm{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}
.mc-fv-tit{font-size:15.5px;font-weight:900;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mc-fv-meta{font-size:12.5px;font-weight:700;color:var(--o-soft);line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mc-fv-abrir,.mc-fv-fechar{background:var(--o-bg);flex-shrink:0}
.mc-fv-fechar{margin-left:-4px}
.mc-vgrande{display:flex;flex-direction:column;align-items:center;padding:2px 0 8px;border-bottom:3px solid var(--o-lima);margin:0 -16px;padding-left:16px;padding-right:16px}
.mc-vgrande-conta{min-height:18px;font-size:14px;font-weight:800;color:var(--o-faint)}
.mc-vgrande-num{display:flex;align-items:baseline;gap:6px;font-variant-numeric:tabular-nums;letter-spacing:-.02em;line-height:1}
.mc-vgrande-num small{font-size:19px;font-weight:800;color:var(--o-soft)}
.mc-vgrande-num b{font-size:46px;font-weight:900}
.mc-vgrande-num span{font-size:23px;font-weight:800;color:var(--o-soft);margin-left:-5px}
.mc-teclado{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.mc-tk{height:52px;border:none;border-radius:17px;background:var(--o-bg);color:var(--o-ink);font-size:21px;font-weight:800;padding:0;display:flex;align-items:center;justify-content:center;
  font-variant-numeric:tabular-nums;transition:transform .12s ease-out}
.mc-tk:active{transform:scale(.95)}
.mc-tk.op{background:var(--o-trilho);font-weight:900}
.mc-fv-salvar{width:100%;height:52px}
@media (max-height:700px){.mc-tk{height:46px}.mc-vgrande-num b{font-size:40px}.mc-form-valor{gap:10px}}
/* lançar no celular: começa pelo valor (teclado aberto), depois descrição, categorias mais usadas, data e repetir */
.mc-lv-valor,.mc-lv-desc,.mc-lv-sugs,.mc-lv-cats,.mc-lv-chips,.mc-form-lanc .mc-teclado{flex-shrink:0}
.mc-lv-valor{display:flex;flex-direction:column;align-items:stretch;width:100%;padding:0;border:none;background:transparent;color:var(--o-ink);font:inherit;cursor:pointer}
.mc-lv-valor .mc-vgrande{margin:0;padding:2px 0 8px;border-bottom-color:var(--o-trilho)}
.mc-lv-valor.on .mc-vgrande{border-bottom-color:var(--o-lima)}
.mc-lv-rot{align-self:center;font-size:12.5px;font-weight:800;color:var(--o-faint)}
.mc-lv-desc{display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;border-radius:17px;background:var(--o-bg);color:var(--o-soft)}
.mc-lv-desc input{flex:1 1 auto;min-width:0;height:50px;border:none;background:transparent;outline:none;font:inherit;font-size:16px;font-weight:800;color:var(--o-ink)}
.mc-lv-desc input::placeholder{color:var(--o-faint);opacity:1}
.mc-lv-desc:focus-within{box-shadow:0 0 0 2px var(--o-ink)}
.mc-lv-sugs{display:flex;gap:8px;overflow-x:auto;margin:-4px -18px 0;padding:0 18px 2px;scrollbar-width:none}
.mc-lv-sugs::-webkit-scrollbar{display:none}
.mc-lv-sugs button{flex-shrink:0;height:36px;padding:0 14px;border:none;border-radius:18px;background:var(--o-bg);color:var(--o-ink);font:inherit;font-size:13px;font-weight:800;white-space:nowrap}
.mc-lv-cats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.mc-lv-cat{display:flex;flex-direction:column;align-items:center;gap:5px;min-height:76px;padding:8px 2px 6px;border:2px solid transparent;border-radius:18px;background:transparent;color:var(--o-ink);font:inherit;cursor:pointer;min-width:0}
.mc-lv-cat > span:last-child{max-width:100%;font-size:12px;font-weight:800;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mc-lv-cat.on{border-color:var(--o-ink);background:var(--o-bg)}
.mc-lv-todas-ic{width:40px;height:40px;border-radius:13px;border:1.5px dashed var(--o-faint);display:flex;align-items:center;justify-content:center;color:var(--o-soft)}
.mc-lv-todas > span:last-child{color:var(--o-soft)}
.mc-lv-chips{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mc-lv-chips .mc-data{flex:0 0 auto}
.mc-lv-chip{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:44px;min-height:44px;width:auto;padding:0 16px;border:none;border-radius:22px;background:var(--o-bg);color:var(--o-ink);font:inherit;font-size:14px;font-weight:800;white-space:nowrap;cursor:pointer}
.mc-lv-chip.mc-data-bt{flex-direction:row-reverse}
.mc-lv-chip.on{background:var(--o-ink);color:var(--o-bg)}
.mc-lv-chip.on svg{color:inherit}
.mc-lv-rep .mc-lv-pago{margin-left:auto;gap:10px;font-size:14px;padding:0 0 0 4px}
@media (max-width:374px){.mc-lv-chip{padding:0 12px;font-size:13.5px}.mc-lv-rep{gap:6px}}
/* calculadora do campo Valor */
.mc-calc-portal{padding:0;margin:0;max-width:none}
.mc-calc-fundo{z-index:80}
.mc-calc{max-width:380px;gap:8px}
.mc-calc-expr{min-height:20px;text-align:right;color:var(--o-faint);font-size:15px;font-weight:800;padding:4px 6px 0;word-break:break-all}
.mc-calc-res{text-align:right;font-size:38px;font-weight:900;letter-spacing:-.02em;line-height:1.1;padding:0 6px 8px;word-break:break-all}
.mc-calc-teclas{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.mc-calc-k{height:54px;border:none;border-radius:27px;background:var(--o-bg);color:var(--o-ink);font-size:20px;font-weight:800;padding:0;transition:transform .12s ease-out}
.mc-calc-k:active{transform:scale(.95)}
.mc-calc-k.op{background:var(--o-trilho);font-weight:900}
.mc-calc-k.limpa{color:var(--o-saiu)}
.mc-calc-k.cancela{font-size:12.5px;color:var(--o-soft)}
.mc-calc-k.usar{grid-column:span 2;background:var(--o-lima);color:var(--o-lima-ink);font-size:16px;font-weight:900}
.mc-calc-k.usar:disabled{opacity:.45;cursor:default}

/* ---------------- telas cheias: Categorias e Registro de atividades ---------------- */
.mc-tela{position:fixed;inset:0;z-index:50;background:var(--o-bg);overflow-y:auto;animation:mc-entra .4s var(--o-chega)}
.mc-tela-in{max-width:640px;margin:0 auto;padding:18px 16px 40px;display:flex;flex-direction:column;gap:12px}
.mc-tela-topo{display:flex;align-items:center;gap:12px;justify-content:space-between;min-height:46px}
.mc-tela-topo .mc-form-tit{flex-grow:1}
.mc-cat-card{padding:4px 14px;border-radius:24px;background:var(--o-sf)}
.mc-cat-card:empty{display:none}
.mc-cat-linha{width:100%;display:flex;align-items:center;gap:12px;background:none;border:none;border-radius:16px;padding:0;min-height:56px;font-size:15px;font-weight:800;text-align:left}
.mc-cat-linha span:not(.mc-ic){flex-grow:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.mc-cat-linha.arq{opacity:.6}
/* criar categoria na hora de lançar (2026-12-09) */
.mc-cat-nova span{display:flex;flex-direction:column;gap:1px;font-weight:900}
.mc-cat-nova small{font-size:12.5px;font-weight:700}
.mc-cat-mais{width:38px;height:38px;border-radius:14px;background:var(--o-lima);color:var(--o-lima-ink);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.mc-cat-criar{gap:14px;padding-top:2px;padding-bottom:4px}
.mc-cat-criar-nota{margin:0;padding:10px 14px;border-radius:18px;background:var(--o-bg);color:var(--o-soft);font-size:12.5px;font-weight:700;line-height:1.4}
.mc-modal-lista > .mc-btn-p{flex-shrink:0;width:100%}
/* Categorias · Selecionar (2026-12-09): marcar várias e arquivar/desarquivar de uma vez */
.mc-tela-topo:has(.mc-ib-lima){gap:8px}
.mc-tela-topo .mc-form-tit{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mc-ib-lima{background:var(--o-lima);color:var(--o-lima-ink)}
.mc-btn-branco{background:var(--o-branco)}
.mc-btn-tinta{height:48px;padding:0 18px;border:none;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:8px;
  background:var(--o-ink);color:var(--o-bg)!important;font-size:15px;font-weight:900;white-space:nowrap;flex-shrink:0;transition:transform .14s ease-out}
.mc-btn-tinta:active{transform:scale(.97)}
.mc-btn-tinta:disabled{opacity:.4}
.mc-btn-tinta.mc-btn-peq{height:44px;font-size:14px;padding:0 16px}
.mc-cat-sel{width:calc(100% + 12px);margin:0 -6px;padding:0 6px;transition:background .2s ease}
.mc-cat-sel .mc-cat-marca{margin-left:0}
.mc-cat-sel.on{background:color-mix(in srgb, var(--o-lima) 30%, transparent)}
.mc-cat-sel.on .mc-cat-marca{background:var(--o-lima);box-shadow:none;color:var(--o-lima-ink)}
.mc-cat-sel.arq{opacity:1}
.mc-cat-sel small{font-size:12px;font-weight:700;white-space:nowrap;flex-shrink:0}
.mc-cat-selbar{position:sticky;bottom:calc(16px + env(safe-area-inset-bottom));margin-top:4px;padding:8px;border-radius:30px;background:var(--o-branco);
  box-shadow:var(--o-sombra-flut);display:flex;flex-direction:column;gap:4px}
.mc-cat-selbar p{margin:0;padding:2px 12px 4px;line-height:1.35}
.mc-cat-selbar-linha{display:flex;align-items:center;gap:8px}
.mc-cat-selbar-conta{flex:1;min-width:0;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px;border-radius:24px;background:var(--o-bg)}
.mc-cat-selbar-conta span{padding:0 10px;font-size:14px;font-weight:900;white-space:nowrap}
.mc-cat-selbar-conta button{height:40px;padding:0 14px;border:none;border-radius:20px;background:var(--o-sf);color:var(--o-ink);font-size:13px;font-weight:800}
.mc-arq-bt{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:48px;border-radius:24px;border:none;background:var(--o-branco);color:var(--o-soft);font-size:14px;font-weight:800}
.mc-arq-bt svg:last-child{transition:transform .3s var(--o-chega)}
.mc-cat-prev{display:flex;align-items:flex-end;gap:12px}
.mc-grade-ic{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.mc-grade-ic button{aspect-ratio:1;border-radius:36%;border:none;background:var(--o-bg);display:flex;align-items:center;justify-content:center;color:var(--o-soft);padding:0}
.mc-grade-ic button.on{background:color-mix(in srgb, var(--cat) 20%, var(--o-sf));color:color-mix(in srgb, var(--cat) 68%, var(--o-ink));box-shadow:0 0 0 2px var(--o-ink)}
html[data-tema="escuro"] .mc-grade-ic button.on{background:color-mix(in srgb, var(--cat) 26%, var(--o-sf));color:color-mix(in srgb, var(--cat) 55%, #fff)}
.mc-grade-cor{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:8px}
.mc-grade-cor button{aspect-ratio:1;border-radius:50%;border:none;padding:0}
.mc-grade-cor button.on{box-shadow:0 0 0 2px var(--o-sf),0 0 0 4.5px var(--o-ink)}
.mc-cat-extra{display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--o-trilho);padding-top:14px}
.mc-cat-extra p{margin:0;text-align:center}
.mc-ev{background:var(--o-sf);border-radius:24px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;margin-bottom:10px}
.mc-ev-topo{display:flex;gap:11px;align-items:flex-start}
.mc-ev-t{font-size:14.5px;font-weight:800;line-height:1.35}
.mc-ev-ic{width:36px;height:36px;border-radius:36%;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.mc-ev-ic.pos{background:var(--o-ok-f);color:var(--o-ok-t)} .mc-ev-ic.neg{background:var(--o-er-f);color:var(--o-er-t)}
.mc-ev-ic.amarelo{background:var(--o-av-f);color:var(--o-av-t)} .mc-ev-ic.neutro{background:var(--o-sf2);color:var(--o-soft)}
.mc-ba{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mc-bx{background:var(--o-bg);border-radius:16px;padding:10px 12px;font-size:12.5px;font-weight:700;line-height:1.6;color:var(--o-faint);min-width:0;overflow-wrap:anywhere}
.mc-bx span{color:var(--o-ink);font-weight:800}
.mc-bx-rot{font-size:12.5px;font-weight:900;margin-bottom:2px}
.mc-bx-rot.dep{color:var(--o-ink)}
.mc-mudou{background:var(--o-av-f);color:var(--o-av-t)!important;font-weight:900!important;border-radius:6px;padding:0 4px}
.mc-voltar{align-self:flex-start}
.mc-ev > .mc-peq{display:flex;align-items:center;gap:6px}

/* ---------------- avisos ---------------- */
.mc-aviso{position:fixed;left:50%;transform:translateX(-50%);top:12px;z-index:80;width:max-content;max-width:min(560px,calc(100vw - 24px));border-radius:26px;padding:12px 12px 12px 18px;
  font-size:14px;font-weight:700;line-height:1.45;display:flex;gap:12px;align-items:center;box-shadow:var(--o-sombra-flut)}
.mc-aviso-conf{background:var(--o-av-f);color:var(--o-av-t)}
.mc-aviso-conf button{height:40px;border:none;border-radius:20px;background:var(--o-av-t);color:var(--o-av-f);font-weight:900;font-size:14px;padding:0 16px;flex-shrink:0}
.mc-aviso-erro{background:var(--o-er-f);color:var(--o-er-t);font-weight:800;padding:12px 18px}
.mc-ponto{width:9px;height:9px;border-radius:50%;background:var(--o-er-t);flex-shrink:0;animation:mc-pisca 1s ease infinite alternate}
/* aviso com Desfazer: sobe de baixo; a linha lima encolhe durante os 10 s */
.mc-toast{position:fixed;left:14px;right:86px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:70;max-width:540px;margin:0 auto;min-height:52px;padding:8px 8px 8px 18px;border-radius:26px;
  background:var(--o-ink);color:var(--o-bg);display:flex;align-items:center;justify-content:space-between;gap:12px;overflow:hidden;font-size:14px;font-weight:800;line-height:1.3;
  box-shadow:var(--o-sombra-flut);animation:mc-toast-sobe .55s var(--o-chega)}
.mc-toast button{height:36px;padding:0 14px;border:none;border-radius:18px;background:var(--o-lima);color:var(--o-lima-ink);font-size:13.5px;font-weight:900;flex-shrink:0}
.mc-toast-tempo{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--o-lima);transform-origin:left center;animation:mc-tempo 10s linear both}

/* ====================== Mac / tela larga ====================== */
/* proposta de dezembro (etapa 4): topo título · mês · busca · Lançar; em cima o cartão verde com o porquinho e o
   "Para onde foi"; embaixo a lista e, ao lado, o "A pagar" (ou o lançamento aberto). Colunas 1,3 : 1. */
.mc-larga.mc-wrap{padding:26px 32px 28px}
.mc-larga .mc-cab{gap:14px;min-height:46px;margin-bottom:22px}
.mc-pagina.mc-larga > .mc-cab{position:sticky;top:0;z-index:9;margin-top:-26px;padding:26px 0 16px;margin-bottom:6px;background:var(--o-bg)}
.mc-larga .mc-periodo{flex:0 0 auto;height:46px;padding:0 3px;border-radius:23px;gap:2px}
.mc-larga .mc-periodo > .mc-ib{width:40px;height:40px;background:transparent}
.mc-larga .mc-per-bt{min-width:140px;padding:0 8px;font-size:15px;gap:6px}
.mc-larga .mc-cab-esq{flex-shrink:0}
.mc-larga .mc-fbusca{flex:0 1 270px;min-width:150px;width:auto;height:46px;border-radius:23px;margin-left:auto;padding-left:16px;gap:10px}
.mc-larga .mc-fbusca-lupa{flex-shrink:0;color:var(--o-faint)}
.mc-larga .mc-fbusca input,.mc-larga .mc-cab.buscando .mc-fbusca input{opacity:1;padding:0;font-size:14px;font-weight:700;animation:none}
.mc-larga .mc-fbusca:focus-within{box-shadow:0 0 0 2px var(--o-ink)}
.mc-larga .mc-fbusca:focus-within .mc-fbusca-lupa{color:var(--o-ink)}
.mc-larga .mc-fbusca-bt{width:46px;height:46px}
.mc-larga .mc-cab.buscando .mc-fbusca{flex:0 1 270px;width:auto}
.mc-larga .mc-cab:not(:has(.mc-fbusca)) .mc-btn-rosa{margin-left:auto}
.mc-larga .mc-cab .mc-btn-rosa{height:46px}
@media (max-width:1199px){.mc-larga .mc-per-bt{min-width:118px}.mc-larga .mc-fbusca{min-width:212px}}
/* nas épocas o porquinho usa chapéu (e no Carnaval/Páscoa o enfeite fica em cima do cartão): a fileira desce */
html[data-epoca] .mc-larga .mc-corpo{margin-top:34px}
.mc-wrap.mc-larga .mc-heroi-mac{flex:1.3 1 0;min-width:0;min-height:256px;margin-top:0;padding:22px 26px;border-radius:32px;container-type:inline-size}
.mc-heroi-mac .mc-heroi3-bola{top:auto;bottom:26px;right:44px;width:min(214px,34cqw);height:min(214px,34cqw)}
.mc-heroi-mac .mc-heroi3-sombra{right:calc(4px + min(292px,46cqw) * .27);bottom:12px;width:calc(min(292px,46cqw) * .46);height:20px}
.mc-heroi-mac .mc-porco3d,html[data-epoca] .mc-heroi-mac .mc-porco3d{top:auto;bottom:4px;right:4px;width:min(292px,46cqw);height:min(292px,46cqw)}
.mc-heroi-mac .mc-moeda3d{top:auto;bottom:calc(min(292px,46cqw) * .78);right:calc(4px + min(292px,46cqw) * .25)}
.mc-heroi-mac > .fx-enfeite{top:-42px}
.mc-heroi-mac .mc-heroi3-txt{max-width:calc(100% + 34px - min(292px,46cqw))}
.mc-heroi-mac .mc-hero-rot{font-size:14.5px}
.mc-heroi-mac.mc-hero-sobra .mc-hero-num{color:var(--o-lima-base)}
.mc-heroi-mac.mc-hero-falta .mc-hero-num{color:var(--o-rosa)}
.mc-heroi-mac .mc-hero-num{margin-top:12px}
.mc-heroi-mac .mc-hero-rs{font-size:22px;margin-bottom:10px}
.mc-heroi-mac .mc-hero-int{font-size:60px}
.mc-heroi-mac .mc-hero-cent{font-size:28px;margin-bottom:7px}
.mc-heroi-mac .mc-hero-num.longo .mc-hero-int{font-size:44px}
.mc-heroi-mac .mc-hero-num.longo .mc-hero-cent{font-size:22px;margin-bottom:5px}
@container (max-width:520px){
  .mc-heroi-mac .mc-hero-int{font-size:48px}
  .mc-heroi-mac .mc-hero-cent{font-size:24px}
  .mc-heroi-mac .mc-hero-num.longo .mc-hero-int{font-size:36px}
}
.mc-heroi-pils{display:flex;flex-wrap:wrap;gap:8px;max-width:340px;margin-top:18px}
.mc-heroi-pils .mc-heroi3-pil{margin-top:0;padding:0 14px}
.mc-heroi-pils .mc-heroi3-pil:has(svg){padding-left:11px}
/* Mac: à esquerda o cartão verde e a lista; à direita, do topo até embaixo, "Para onde foi" (ou o lançamento aberto) */
.mc-larga .mc-corpo{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:20px;align-items:start}
.mc-larga .mc-lista-card{grid-column:1;grid-row:1}
.mc-larga .mc-lado{grid-column:2;grid-row:1}
/* sticky prende as janelas abertas daqui (categoria, data) numa camada: z-index acima do porquinho, luzinhas e filtros (e da barra lateral, 30) */
.mc-lado{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:14px;position:sticky;top:var(--enc-t,16px);z-index:31;max-height:calc(100vh - var(--enc-t,16px) - 16px);overflow-y:auto;scrollbar-width:none;border-radius:30px}
.mc-lado::-webkit-scrollbar{display:none}
.mc-larga .mc-t{font-size:14.5px;line-height:1.22;white-space:normal;overflow-wrap:anywhere}
.mc-lado-dica{color:var(--o-faint);font-size:12.5px;font-weight:700;text-align:center;padding:0 12px}
.mc-lado .mc-form-lanc{flex:1 1 auto;min-height:320px;background:var(--o-sf);border-radius:28px;overflow:hidden}
.mc-lado .mc-form-lanc > .mc-form-topo{padding:18px 20px 12px}
.mc-lado .mc-form-miolo{padding:2px 20px 16px}
.mc-lado .mc-form-pe{padding:12px 20px 18px}
.mc-larga .mc-fbar{margin-top:0;justify-content:space-between;gap:10px;flex-wrap:nowrap}
.mc-larga .mc-fpill{flex:0 1 420px;border-radius:23px}
.mc-larga .mc-fpill > .mc-chip[data-f]{flex:1 1 0;height:36px;padding:0 10px;border-radius:18px;font-size:13.5px}
.mc-larga .mc-fpill > .mc-chip::after{display:none}
.mc-larga .mc-sel-conta{height:38px}
.mc-larga .mc-fred:not(.txt):hover{background:color-mix(in srgb, var(--o-ink) 7%, var(--o-branco))}
.mc-larga .mc-val-bt:hover{background:color-mix(in srgb, var(--o-ink) 7%, var(--o-bg))}
.mc-larga .mc-dia{padding:16px 8px 8px}
.mc-larga .mc-linha{min-height:56px}
.mc-larga .mc-linha{position:relative}
.mc-larga .mc-linha + .mc-linha::before{content:"";position:absolute;left:6px;right:6px;top:0;height:1px;background:var(--o-trilho);pointer-events:none}
.mc-larga .mc-linha:hover:not(.sel):not(.marcada){background:color-mix(in srgb, var(--o-ink) 4%, transparent)}
.mc-larga .mc-sel-barra button{flex-direction:row;gap:8px;min-height:44px;border-radius:22px;font-size:13.5px;background:var(--o-bg)}
.mc-larga .mc-sel-barra{border-radius:28px}
.mc-larga .mc-toast{left:236px;right:0;bottom:24px;width:max-content;max-width:min(540px,calc(100vw - 290px))}
/* "Para onde foi": saídas do período por categoria */
.mc-onde{border-radius:28px;padding:18px 20px 14px;background:var(--o-sf);flex-shrink:0}
.mc-onde-topo{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px}
.mc-onde-topo h2{margin:0;font-size:17px;font-weight:900;letter-spacing:-.01em}
.mc-onde-topo span{font-size:12.5px;font-weight:700;color:var(--o-faint);white-space:nowrap}
.mc-onde-vazio{padding:4px 0 6px;font-size:14px;font-weight:700;color:var(--o-faint)}
.mc-onde-cat{display:grid;grid-template-columns:36px minmax(0,1fr) auto;column-gap:12px;row-gap:6px;align-items:center;width:100%;min-height:50px;padding:4px 0;border:none;
  background:none;text-align:left;color:inherit;border-radius:14px;transition:opacity .2s ease}
.mc-onde-cat .mc-ic{grid-row:1 / span 2}
.mc-onde-nome{font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;align-self:end}
.mc-onde-val{font-size:14px;font-weight:900;white-space:nowrap;align-self:end}
.mc-onde-barra{grid-column:2 / -1;height:7px;border-radius:7px;background:var(--o-trilho);overflow:hidden;align-self:start}
.mc-onde-barra i{display:block;height:100%;border-radius:7px;background:color-mix(in srgb, var(--cat, var(--o-verde)) 68%, var(--o-ink));
  transition:transform .5s var(--o-chega);animation:mc-barra .8s var(--o-chega) backwards}
html[data-tema="escuro"] .mc-onde-barra i{background:color-mix(in srgb, var(--cat, var(--o-verde)) 55%, #fff)}
.mc-onde-cat.resto{grid-template-columns:minmax(0,1fr) auto;min-height:36px;padding:8px 0 2px 48px}
.mc-onde-cat.resto .mc-onde-nome,.mc-onde-cat.resto .mc-onde-val{font-size:13px;font-weight:700;color:var(--o-faint);align-self:center}
.mc-onde-cat:hover .mc-onde-nome{text-decoration:underline;text-underline-offset:3px}
.mc-onde:has(.mc-onde-cat.on) .mc-onde-cat:not(.on){opacity:.5}
.mc-onde-cat.resto.on .mc-onde-nome,.mc-onde-cat.resto.on .mc-onde-val{color:var(--o-ink);font-weight:900}

/* Mac (mouse): os mesmos desenhos, um pouco mais baixos */
html:not([data-plat="celular"]) .mc-wrap .mc-btn-p,html:not([data-plat="celular"]) .mc-wrap .mc-btn-s,html:not([data-plat="celular"]) .mc-wrap .mc-btn-perigo,
html:not([data-plat="celular"]) .mc-wrap .mc-btn-fraco,html:not([data-plat="celular"]) .mc-wrap .mc-btn-verm{height:46px;font-size:14.5px}
html:not([data-plat="celular"]) .mc-wrap .mc-btn-p{font-size:15px}
html:not([data-plat="celular"]) .mc-wrap .mc-btn-peq{height:38px;font-size:13.5px}
html:not([data-plat="celular"]) .mc-wrap .mc-cat-acoes .mc-btn-rosa{height:46px}
html:not([data-plat="celular"]) .mc-wrap .mc-inp{min-height:46px;font-size:15px}
html:not([data-plat="celular"]) .mc-wrap .mc-inp-valor{font-size:16px}
html:not([data-plat="celular"]) .mc-wrap .mc-area{min-height:68px;font-size:14.5px}
html:not([data-plat="celular"]) .mc-wrap .mc-calc-bt{width:36px;height:36px;margin-top:-18px}
html:not([data-plat="celular"]) .mc-wrap .mc-cal{top:52px}
html:not([data-plat="celular"]) .mc-wrap .mc-form-tit{font-size:20px}
html:not([data-plat="celular"]) .mc-wrap .mc-passo,html:not([data-plat="celular"]) .mc-wrap .mc-parc-nav{height:46px}
html:not([data-plat="celular"]) .mc-wrap .mc-passo button,html:not([data-plat="celular"]) .mc-wrap .mc-parc-nav button{width:36px;height:36px}
html:not([data-plat="celular"]) .mc-wrap .mc-rep-linha .mc-seg button{height:38px}
html:not([data-plat="celular"]) .mc-wrap .mc-acoes button span{width:44px;height:44px}
html:not([data-plat="celular"]) .mc-wrap .mc-menu button{height:42px}
html:not([data-plat="celular"]) .mc-wrap .mc-calc-k{height:48px}
html:not([data-plat="celular"]) .mc-wrap .mc-busca{height:44px}
html:not([data-plat="celular"]) .mc-wrap .mc-busca input{font-size:15px}
html:not([data-plat="celular"]) .mc-wrap .mc-cat-item{min-height:50px}

@media (prefers-reduced-motion:reduce){.mc-wrap *,.mc-wrap *::before,.mc-wrap *::after{animation-duration:.001ms!important;animation-delay:0s!important;transition-duration:.001ms!important;transition-delay:0s!important}
  .mc-toast-tempo{display:none}.mc-balao{transition:none}}
    `}</style>
  );
}
