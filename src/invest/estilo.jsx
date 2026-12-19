import React from "react";

// Estilos da aba Investimentos (repaginada em dezembro de 2026, visual "Creme" / "Noite").
// Só aparência e movimento. As cores vêm das variáveis --o-* do tema; aqui ficam as peças iv-*.
// O cartão verde do topo é o mesmo da Minhas contas (classes mc-heroi3, que vêm de MCStyles).
// O que precisa vencer o tema antigo (bloco "Refino 2026-11" do tema.jsx) e as peças mc-* usadas
// dentro desta aba (janelas, avisos, a chave) fica em src/visual/invest.js, carregado por último.
export function IVStyles() {
  return (
    <style>{`
/* cores suaves que só esta aba usa (menta e manteiga já vêm do tema) */
.iv{--iv-ceu-f:#D6E7F6;--iv-ceu-t:#22608F;--iv-rosa-f:#FADBE4;--iv-rosa-t:#A53560;--iv-lilas-f:#E3DCF6;--iv-lilas-t:#4E3F9A;--iv-pes-f:#F9E1CE;--iv-pes-t:#99501F;
  --iv-veu:rgba(21,35,28,.42);--iv-lima-suave:color-mix(in srgb, var(--o-lima-base) 32%, var(--o-sf))}
html[data-tema="escuro"] .iv{--iv-ceu-f:#1E3447;--iv-ceu-t:#A9D0F2;--iv-rosa-f:#432531;--iv-rosa-t:#F7B0C6;--iv-lilas-f:#2E2A4D;--iv-lilas-t:#CFC6F7;--iv-pes-f:#40301F;--iv-pes-t:#F5C39B;
  --iv-veu:rgba(4,8,6,.66);--iv-lima-suave:color-mix(in srgb, var(--o-lima-base) 16%, var(--o-sf))}
/* o número que rola guarda os espaços ("R$ 452 mil") */
.iv .o-rola{white-space:pre}
.iv ::selection{background:var(--o-lima);color:var(--o-lima-ink)}
.iv button{font-family:'Nunito',sans-serif}
.iv :is(button,a,input,select):focus-visible{outline:2px solid var(--o-ink);outline-offset:2px}

/* ---------------- a página ---------------- */
.iv-cab{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:46px;margin-bottom:6px}
.iv-cab h1{margin:0;font-size:30px;font-weight:900;letter-spacing:-.025em;line-height:1.1}
.iv-cab-bts{display:flex;align-items:center;gap:10px}
.iv .iv-r46{width:46px;height:46px}
.iv .iv-r40{width:40px;height:40px;background:var(--o-bg);flex-shrink:0}
.iv .iv-cta{height:46px;padding:0 20px;font-size:15px;gap:8px;display:inline-flex;align-items:center}
.mc-larga .iv-cab{margin-bottom:18px}
.iv-pilha{display:flex;flex-direction:column;gap:12px;min-width:0}
.iv-cols{display:flex;align-items:flex-start;gap:20px}
.iv-esq{flex:1.35 1 0;min-width:0;display:flex;flex-direction:column;gap:20px}
.iv-dir{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:20px;position:sticky;top:24px}
@media (max-width:1180px){.iv-esq{flex-grow:1.15}}

.iv-bl{background:var(--o-sf);border-radius:24px;padding:14px 16px;min-width:0}
.mc-larga .iv-bl{border-radius:28px;padding:18px 20px}
.iv-sec{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.iv-sec :is(h2,h3){margin:0;font-size:17px;font-weight:900;letter-spacing:-.01em;line-height:1.25}
.mc-larga .iv-sec :is(h2,h3){font-size:16px}
.iv-sec > span{font-size:12.5px;font-weight:700;color:var(--o-faint);white-space:nowrap}
.iv-link{border:none;background:none;color:var(--o-soft);font:800 13px 'Nunito',sans-serif;cursor:pointer;padding:10px 6px;margin:-10px -6px;border-radius:12px;white-space:nowrap}
.iv-link:hover{color:var(--o-ink)}
.iv-nota{font-size:12.5px;font-weight:700;color:var(--o-faint);line-height:1.45;margin:0;padding:0 4px;text-wrap:pretty}
.iv-divisor{height:1px;background:var(--o-trilho);margin:16px 0 14px}
.iv-tracejado{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 18px;margin-top:12px;border:1.5px dashed var(--o-faint);border-radius:22px;background:none;
  color:var(--o-ink);font:800 14px 'Nunito',sans-serif;cursor:pointer;align-self:flex-start;transition:border-color .2s ease,background-color .2s ease}
.iv-tracejado:hover{border-color:var(--o-ink);background:var(--o-bg)}
.mc-larga .iv-tracejado{height:38px;font-size:13.5px}

/* ---------------- cartão verde: o da Minhas contas, com duas linhas embaixo do número ---------------- */
.iv-heroi-linha{flex-direction:column;row-gap:2px}
.iv-heroi .mc-heroi3-pil svg{flex-shrink:0}
/* Mac: a altura acompanha as pílulas (numa coluna o "flex" da Minhas contas cortaria a última fileira) */
.mc-wrap.iv.mc-larga .iv-heroi{flex:none}
.mc-wrap.iv.mc-larga .iv-heroi .mc-heroi-pils{max-width:none;gap:6px;margin-top:16px}
.mc-wrap.iv.mc-larga .iv-heroi .mc-heroi3-pil{height:34px;padding:0 12px;font-size:12.5px}
.mc-wrap.iv.mc-larga .iv-heroi .mc-heroi3-pil:has(svg){padding-left:10px}

/* ---------------- quadradinhos de cor suave ---------------- */
.iv-tl{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:var(--o-ok-f);color:var(--o-ok-t)}
.iv-tl svg{display:block}
.iv-tn-man{background:var(--o-av-f);color:var(--o-av-t)}
.iv-tn-ceu{background:var(--iv-ceu-f);color:var(--iv-ceu-t)}
.iv-tn-rosa{background:var(--iv-rosa-f);color:var(--iv-rosa-t)}
.iv-tn-lil{background:var(--iv-lilas-f);color:var(--iv-lilas-t)}
.iv-tn-pes{background:var(--iv-pes-f);color:var(--iv-pes-t)}
.iv-tn-cinza{background:var(--o-trilho);color:var(--o-soft)}
.iv-novo{display:inline-flex;align-items:center;height:20px;padding:0 8px;margin-left:8px;border-radius:10px;background:var(--o-lima);color:var(--o-lima-ink);font-size:11px;font-weight:900;vertical-align:2px}

/* ---------------- opções lado a lado, com a pílula que desliza ---------------- */
.iv-seg{position:relative;display:grid;padding:4px;border-radius:999px;background:var(--o-sf)}
.iv-seg button{position:relative;z-index:1;height:34px;padding:0 12px;border:none;border-radius:999px;background:transparent;color:var(--o-soft);font-size:14px;font-weight:800;cursor:pointer;
  white-space:nowrap;transition:color .3s ease}
.iv-seg button.on{color:var(--o-bg);font-weight:900}
.iv-seg-pil{position:absolute;top:0;left:0;z-index:0;border-radius:999px;background:var(--o-ink);pointer-events:none;will-change:transform,width}
.iv-seg-visao{width:206px}
.mc-larga .iv-seg-visao{width:200px;background:var(--o-bg)}
.mc-larga .iv-seg-visao button{height:30px;font-size:13px}
.iv-form .iv-seg{background:var(--o-bg)}
.iv-form .iv-seg button{height:36px}
.iv-visao{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px}
.iv-visao > span{font-size:13px;font-weight:800;color:var(--o-faint);white-space:nowrap}

/* ---------------- metas ---------------- */
.iv-mls{display:flex;flex-direction:column}
.iv-ml{display:flex;align-items:flex-start;gap:12px;width:100%;padding:12px 0;border:none;border-top:1px solid var(--o-trilho);background:none;color:var(--o-ink);text-align:left}
button.iv-ml{cursor:pointer}
.iv-ml:first-child{border-top:none;padding-top:2px}
.iv-ml:last-child{padding-bottom:2px}
.iv-ml-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.iv-ml-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.iv-ml-top b{font-size:14.5px;font-weight:800;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.iv-ml-top em{font-style:normal;font-size:13px;font-weight:900;color:var(--o-entrou)}
.iv-ml small{font-size:12px;font-weight:700;color:var(--o-faint);line-height:1.35}
.iv-barra{display:block;height:8px;border-radius:8px;background:var(--o-trilho);overflow:hidden}
.iv-barra.alta{height:10px;border-radius:10px}
.iv-barra i{display:block;height:100%;border-radius:inherit;background:var(--o-entrou);transform-origin:left center;transform:scaleX(var(--p,0));
  transition:transform .6s var(--o-chega);animation:iv-enche .9s var(--o-chega) .1s both}
.iv-barra i.ouro{background:var(--o-moeda)}
@keyframes iv-enche{from{transform:scaleX(0)}}

/* ---------------- por tipo: a barra de cores e os grupos ---------------- */
.iv-onde2{display:flex;gap:3px;height:10px;margin:2px 0 4px}
.mc-larga .iv-onde2{height:8px;margin:4px 0 6px}
.iv-onde2 i{display:block;flex:1 1 0;min-width:10px;border-radius:5px;transform-origin:left center;animation:iv-enche .8s var(--o-chega) both;animation-delay:calc(var(--i) * 90ms)}
.iv-g-rf{background:var(--o-ok-t)} .iv-g-td{background:var(--o-av-t)} .iv-g-rv{background:var(--iv-ceu-t)}
.iv-gr-cab{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:0 4px;border:none;background:none;color:var(--o-ink);text-align:left;cursor:pointer}
.iv-bol{width:9px;height:9px;border-radius:50%;flex-shrink:0}
.iv-gr-cab b{font-size:14px;font-weight:900;white-space:nowrap}
.iv-gr-cab > span{flex:1;min-width:0;display:flex;font-size:12.5px;font-weight:800;color:var(--o-faint);white-space:pre}
/* sem espaço, corta a descrição; a % do grupo nunca some */
.iv-gr-cab > span > span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
.iv-gr-cab > span > span:last-child{flex-shrink:0}
.iv-gr-cab em{font-style:normal;font-size:14px;font-weight:900;white-space:nowrap}
.iv-gr-cab svg{color:var(--o-faint);flex-shrink:0;transition:transform .35s var(--o-muda)}
.iv-gr.aberto .iv-gr-cab svg{transform:rotate(180deg)}
/* abrir e fechar o grupo: a altura anima por grid-template-rows */
.iv-subs{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .3s var(--o-muda),visibility 0s .3s}
.iv-gr.aberto .iv-subs{grid-template-rows:1fr;visibility:visible;transition:grid-template-rows .45s var(--o-chega),visibility 0s}
.iv-subs-in{overflow:hidden;min-height:0}
.iv-gr-lista{display:flex;flex-direction:column}
.iv-pilha > .iv-gr .iv-gr-lista{background:var(--o-sf);border-radius:24px;padding:2px 14px}

.iv-ln{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:8px 0;border:none;border-top:1px solid var(--o-trilho);background:none;color:var(--o-ink);text-align:left;cursor:pointer}
.iv-ln:first-child{border-top:none}
.iv-ln-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.iv-ln-txt b{font-size:15px;font-weight:800;line-height:1.25;overflow-wrap:anywhere;text-wrap:balance}
.iv-ln-txt small{font-size:12.5px;font-weight:700;color:var(--o-faint);line-height:1.3;text-wrap:pretty}
.iv-ln-val{display:flex;flex-direction:column;align-items:flex-end;gap:1px;flex-shrink:0}
.iv-ln-val b{font-size:15px;font-weight:900;white-space:nowrap}
.iv-ln-val small{font-size:12.5px;font-weight:800;color:var(--o-entrou);white-space:nowrap}
.iv-ln-val small.neg{color:var(--o-saiu)}
/* Mac: a linha aberta fica marcada com o fundo da página */
.mc-larga .iv-ln{min-height:60px;padding:8px 10px;margin:0 -10px;width:calc(100% + 20px);border-radius:16px;transition:background-color .2s ease}
.mc-larga .iv-ln:hover,.mc-larga .iv-ln.on{background:var(--o-bg)}
.mc-larga .iv-ln.on,.mc-larga .iv-ln.on + .iv-ln,.mc-larga .iv-ln:hover,.mc-larga .iv-ln:hover + .iv-ln{border-top-color:transparent}
.mc-larga .iv-gr + .iv-gr{margin-top:6px}

/* ---------------- por meta ---------------- */
.iv-pms{display:flex;flex-direction:column;gap:12px}
.iv-pm{display:flex;flex-direction:column}
.iv-pm-cab{display:flex;align-items:center;gap:12px}
.iv-pm-cab > div{flex:1;min-width:0}
.iv-pm-cab h3{margin:0;font-size:16.5px;font-weight:900;line-height:1.2;letter-spacing:-.01em}
.iv-pm-cab small{font-size:12.5px;font-weight:700;color:var(--o-faint)}
.iv-pm-num{display:flex;align-items:baseline;gap:8px;margin:12px 0 8px}
.iv-pm-num > span:not(.iv-grande){font-size:13px;font-weight:800;color:var(--o-faint)}
.iv-pm-num > em{margin-left:auto;font-style:normal;font-size:14px;font-weight:900;color:var(--o-entrou)}
.iv-grande{display:inline-flex;align-items:baseline;gap:4px;font-size:28px;font-weight:900;line-height:1;letter-spacing:-.025em;white-space:nowrap}
.iv-grande > small{font-size:.5em;font-weight:800;letter-spacing:0;opacity:.7}
.iv-grande > small:last-child{margin-left:-4px}
.iv-pm-falta{margin:8px 0 4px;font-size:12.5px;font-weight:800;color:var(--o-soft)}
.iv-pm .iv-gr-lista{margin-top:6px;border-top:1px solid var(--o-trilho)}
.iv-pm .iv-sec + .iv-gr-lista{margin-top:0}
.iv-pms > .iv-tracejado{margin-top:0}
.iv-pilha .iv-pms > .iv-tracejado{align-self:stretch;height:52px;border-radius:26px;font-size:15px}
.iv-pilha .iv-pms > .iv-nota{text-align:center;margin-top:-4px}
/* Mac: dentro do cartão "O que eu tenho" as metas não viram cartão dentro de cartão */
.iv-tenho .iv-pm{background:none;border-radius:0;padding:14px 0 0;border-top:1px solid var(--o-trilho)}
.iv-tenho .iv-pm:first-child{border-top:none;padding-top:4px}

.iv-vazio{text-align:center;padding:30px 20px 26px;display:flex;flex-direction:column;align-items:center;gap:12px;color:var(--o-soft);font-size:14px;font-weight:700;line-height:1.5}
.iv-vazio b{font-size:18px;font-weight:900;color:var(--o-ink)}
.iv-vazio .o-cta{display:inline-flex;align-items:center;gap:8px;margin-top:4px}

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
.iv-b{position:relative;width:100%;border-radius:10px;background:color-mix(in srgb, var(--o-heroi) 55%, var(--o-sf));transform-origin:center bottom;transition:opacity .2s ease;
  animation:iv-cresce .8s var(--o-chega) both;animation-delay:calc(min(var(--i), 14) * 45ms)}
.iv-b i{position:absolute;left:0;right:0;top:0;min-height:4px;max-height:100%;border-radius:10px 10px 3px 3px;background:var(--o-lima-base)}
.iv-bcol.ult .iv-b{background:var(--o-heroi)}
.iv-barras:has(.foco) .iv-bcol:not(.foco) .iv-b{opacity:.5}
@keyframes iv-cresce{from{transform:scaleY(0)}}
.iv-bmes{height:16px;font-size:12px;font-weight:700;line-height:16px;color:var(--o-faint);white-space:nowrap}
.iv-bcol.ult .iv-bmes{font-weight:900;color:var(--o-ink)}
.iv-bolha{position:absolute;left:50%;z-index:1;transform:translate(-50%,-6px);height:24px;padding:0 9px;border-radius:12px;background:var(--o-ink);color:var(--o-bg);
  font-size:11.5px;font-weight:900;display:flex;align-items:center;white-space:nowrap;pointer-events:none;animation:iv-aparece .3s ease .6s both}
@keyframes iv-aparece{from{opacity:0}}
.iv-leg{display:flex;gap:14px;font-size:12px;font-weight:700;color:var(--o-soft);margin-top:10px}
.iv-leg i{display:inline-block;width:10px;height:10px;border-radius:4px;margin-right:6px;vertical-align:-1px}
.iv-leg i.g{background:var(--o-heroi)} .iv-leg i.r{background:var(--o-lima-base)}
.iv-tip{position:absolute;top:-30px;z-index:3;min-width:176px;padding:10px 12px;border-radius:16px;background:var(--o-ink);color:var(--o-bg);font:800 12.5px 'Nunito',sans-serif;
  pointer-events:none;box-shadow:var(--o-sombra-flut)}
.iv-tip b{display:block;font-weight:900;font-size:13px;margin-bottom:4px;text-transform:capitalize}
.iv-tip div{display:flex;justify-content:space-between;gap:16px}
.iv-tip span{font-weight:700;opacity:.72}

/* ---------------- se precisar do dinheiro hoje ---------------- */
.iv-sp > div{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 0;border-top:1px solid var(--o-trilho)}
.iv-sp > div:first-child{border-top:none;padding-top:2px}
.iv-sp span{display:flex;flex-direction:column;gap:1px;min-width:0}
.iv-sp b{font-size:14.5px;font-weight:800}
.iv-sp small{font-size:12.5px;font-weight:700;color:var(--o-faint);line-height:1.35}
.iv-sp em{font-style:normal;font-size:15px;font-weight:900;white-space:nowrap}
.iv-vivo2{display:flex;align-items:center;gap:8px;padding-top:12px;border-top:1px solid var(--o-trilho);font-size:12.5px;font-weight:700;line-height:1.4;color:var(--o-soft)}
.iv-vivo2 i{width:8px;height:8px;border-radius:50%;flex-shrink:0;background:var(--o-entrou)}
.iv-vivo2.off i{background:var(--o-moeda)}
.iv-vivo2 .iv-link{color:var(--o-ink);text-decoration:underline;text-underline-offset:3px;margin:-10px 0}

/* ---------------- dentro de um investimento ---------------- */
.iv-painel{background:var(--o-sf);border-radius:28px;padding:18px 22px;min-width:0;max-height:calc(100vh - 48px);overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--o-trilho) transparent;
  animation:iv-painel .4s var(--o-chega) both}
.iv-painel[hidden]{display:none}
@keyframes iv-painel{from{opacity:0;transform:translateX(18px)}}
.iv-det{display:flex;flex-direction:column;gap:12px}
.iv-painel .iv-det{gap:14px}
.iv-det-topo{display:flex;align-items:center;gap:8px}
.iv-voltar{display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 16px 0 10px;margin-right:auto;border:none;border-radius:22px;background:var(--o-sf);color:var(--o-ink);
  font:800 14px 'Nunito',sans-serif;cursor:pointer;transition:transform .14s ease-out}
.iv-voltar:active{transform:scale(.96)}
.iv-painel .iv-voltar{height:40px;background:var(--o-bg)}
.iv-tela .iv-det-topo .iv-r40{width:44px;height:44px;background:var(--o-sf)}
.iv-det-cab{display:flex;align-items:center;gap:12px;min-width:0;padding:2px 2px 0}
.iv-det-cab > div{min-width:0}
.iv-det-cab h1{margin:0;font-size:24px;font-weight:900;line-height:1.15;letter-spacing:-.02em;text-wrap:balance}
.iv-det-cab small{font-size:13px;font-weight:700;color:var(--o-faint);line-height:1.35}
.iv-painel .iv-det-cab h1{font-size:22px}
.iv-dh{display:flex;flex-direction:column;align-items:flex-start;padding:16px 18px;border-radius:28px;background:var(--o-heroi);color:var(--o-sobre)}
.iv-painel .iv-dh{border-radius:22px}
.iv-dh-rot{font-size:13.5px;font-weight:800;opacity:.85}
.iv-dh .iv-grande{font-size:40px;margin-top:6px}
.iv-painel .iv-dh .iv-grande{font-size:38px}
.iv-dh-linha{margin-top:10px;font-size:13px;font-weight:700;opacity:.92}
.iv-dh-linha b{font-weight:900;color:var(--o-lima-base)}
.iv-dh-linha b.neg{color:var(--o-rosa)}
.iv-dh-pils{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.iv-dh-pils:empty{display:none}
.iv-dh-pils span{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:4px 13px;border-radius:17px;background:rgba(255,255,255,.13);font-size:12.5px;font-weight:700}
.iv-dh-pils b{font-weight:900}
.iv-acoes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.iv-acoes .iv-bt{height:50px}
.iv-painel .iv-acoes .iv-bt{height:46px}
.iv-bt-larga{grid-column:1 / -1}
.iv-db{background:var(--o-sf);border-radius:24px;padding:14px 16px 8px}
.iv-painel .iv-db{background:none;border-radius:0;padding:14px 0 0;border-top:1px solid var(--o-trilho)}
.iv-db-meta{padding-bottom:14px}
.iv-db-meta .iv-nota{padding:0}
.iv-db-meta .iv-ml{border-top:none;padding:0}
.iv-ext{width:100%;display:flex;align-items:center;gap:12px;min-height:58px;padding:8px 0;border:none;border-top:1px solid var(--o-trilho);background:none;color:var(--o-ink);text-align:left;cursor:pointer}
.iv-sec + .iv-ext{border-top:none}
.iv-ext .iv-ln-txt b{font-size:14.5px}
.iv-ext em{font-style:normal;font-size:14.5px;font-weight:900;white-space:nowrap}
.iv-seta{width:36px;height:36px;border-radius:34%;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.iv-seta.mais{background:var(--o-ok-f);color:var(--o-ok-t)}
.iv-seta.menos{background:var(--o-er-f);color:var(--o-er-t)}
.iv-seta.ajuste{background:var(--o-trilho);color:var(--o-soft)}
.iv-dl{margin:0;display:flex;flex-direction:column}
.iv-dl > div{display:flex;align-items:baseline;justify-content:space-between;gap:14px;padding:10px 0;border-top:1px solid var(--o-trilho)}
.iv-dl > div:first-child{border-top:none;padding-top:0}
.iv-dl dt{font-size:13.5px;font-weight:700;color:var(--o-soft);flex-shrink:0}
.iv-dl dd{margin:0;font-size:13.5px;font-weight:900;text-align:right;text-wrap:balance}
.iv-dl + .iv-nota{padding:0 0 8px}
.iv-info{display:flex;align-items:flex-start;gap:10px;margin:0;padding:14px 16px;border-radius:22px;background:var(--o-trilho);color:var(--o-soft);font-size:13px;font-weight:700;line-height:1.45;text-wrap:pretty}
.iv-info svg{flex-shrink:0;margin-top:1px}
.iv-chips-fim{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding-top:2px}
.iv-chips-fim button{display:inline-flex;align-items:center;gap:7px;height:44px;padding:0 16px;border:none;border-radius:22px;background:var(--o-sf);color:var(--o-ink);font:800 13.5px 'Nunito',sans-serif;
  cursor:pointer;transition:transform .14s ease-out}
.iv-chips-fim button:active{transform:scale(.96)}
.iv-painel .iv-chips-fim button{height:40px;background:var(--o-bg)}

/* ---------------- botões ---------------- */
.iv-bt{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:54px;padding:0 20px;border:none;border-radius:999px;font:900 15.5px 'Nunito',sans-serif;
  cursor:pointer;white-space:nowrap;min-width:0;transition:transform .14s ease-out}
.iv-bt:active{transform:scale(.97)}
.iv-bt-p{background:var(--o-lima);color:var(--o-lima-ink)}
.iv-bt-e{background:var(--o-ink);color:var(--o-bg)}
.iv-bt-s{background:var(--o-bg);color:var(--o-ink);font-weight:800}
.iv-tela .iv-bt-s{background:var(--o-sf)}
.iv-bt-apagar{background:transparent;color:var(--o-soft);font-weight:800;font-size:14.5px;padding:0 14px}
.iv-bt-apagar:hover{color:var(--o-saiu)}
.iv-bt-verm{background:var(--o-er-t);color:var(--o-er-f);font-size:14px;padding:0 16px}
.iv-bt-peq{height:44px;padding:0 16px;font-size:14px;align-self:flex-start}
.iv-bt-fim > span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.mc-larga .iv-bt{height:48px;font-size:15px}
.mc-larga .iv-bt-peq{height:40px;font-size:13.5px}
.iv-fbts{display:flex;gap:8px}
.iv-fbts .iv-bt{flex:1 1 0}
.iv-fbts .iv-bt-apagar,.iv-fbts .iv-bt-verm{flex:0 0 auto}

/* ---------------- formulários ---------------- */
.iv-fcol{display:flex;flex-direction:column;gap:14px;min-width:0}
.iv-ftopo{display:flex;align-items:center;gap:12px}
.iv-ftopo > div{flex:1;min-width:0}
.iv-ftopo h2{margin:0;font-size:18px;font-weight:900;line-height:1.2;letter-spacing:-.02em;text-wrap:balance}
.iv-ftopo small{font-size:12.5px;font-weight:800;color:var(--o-faint)}
.iv-rot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 4px 7px;font-size:12.5px;font-weight:800;color:var(--o-faint)}
.iv-cx{display:flex;flex-direction:column;gap:1px;min-width:0;padding:8px 14px;border-radius:18px;background:var(--o-bg);transition:box-shadow .15s ease}
.iv-cx:focus-within{box-shadow:0 0 0 2px var(--o-ink)}
.iv-cx > label,.iv-cx-rot{font-size:11.5px;font-weight:800;color:var(--o-soft)}
.iv-cx-v{display:flex;align-items:baseline;gap:6px;min-width:0}
.iv-cx-v em{font-style:normal;font-size:13px;font-weight:800;color:var(--o-soft);white-space:nowrap}
.iv-rs{font-size:15.5px;font-weight:900}
.iv-in{flex:1;min-width:0;width:100%;height:26px;padding:0;border:none;background:none;color:var(--o-ink);font:900 16px 'Nunito',sans-serif;outline:none;font-variant-numeric:tabular-nums}
.iv .iv-in:focus-visible{outline:none}
.iv-in::placeholder{color:var(--o-faint);font-weight:700}
.iv-in-so{height:46px;padding:0 14px;border-radius:23px;background:var(--o-bg);font-size:15px}
.iv .iv-in-so:focus-visible{box-shadow:0 0 0 2px var(--o-ink)}
.iv-sel{appearance:none;-webkit-appearance:none;cursor:pointer;text-overflow:ellipsis;padding-right:26px;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%237C8678' stroke-width='2.5' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 0 center}
.iv-cx-solta{margin-top:8px}
.iv-2c{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.iv-rende{display:flex;align-items:stretch;gap:10px}
.iv-rende .iv-cx{flex:1}
.iv-rende .iv-chips{flex-wrap:nowrap;align-items:center}
.iv-chips{display:flex;flex-wrap:wrap;gap:8px}
/* os bancos ficam numa linha só, que rola de lado */
.iv-chips-rola{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -18px;padding:2px 18px}
.iv-chips-rola::-webkit-scrollbar{display:none}
.iv-chip{flex-shrink:0;height:38px;padding:0 16px;border:none;border-radius:19px;background:var(--o-bg);color:var(--o-ink);font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap;
  transition:background-color .2s ease,color .2s ease,transform .14s ease-out}
.iv-chip:active{transform:scale(.96)}
.iv-chip.on{background:var(--o-ink);color:var(--o-bg);font-weight:900}
/* 1º passo: o que vai cadastrar */
.iv-ops{display:flex;flex-direction:column;gap:8px}
.iv-op{display:flex;align-items:center;gap:12px;min-height:76px;padding:12px 14px;border:none;border-radius:22px;background:var(--o-bg);color:var(--o-ink);text-align:left;cursor:pointer;
  transition:transform .14s ease-out}
.iv-op:active{transform:scale(.98)}
.iv-op > span:nth-child(2){flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.iv-op b{font-size:15.5px;font-weight:900}
.iv-op small{font-size:12.5px;font-weight:700;color:var(--o-faint);line-height:1.35}
.iv-op > svg{color:var(--o-faint);flex-shrink:0}
/* Mac: os três caminhos ficam no alto do painel */
.iv-tipos3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.iv-tipos3 button{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:12px;border:none;border-radius:18px;background:var(--o-bg);color:var(--o-ink);text-align:left;cursor:pointer;
  transition:box-shadow .2s ease}
.iv-tipos3 button.on{box-shadow:inset 0 0 0 2px var(--o-ink)}
.iv-tipos3 b{font-size:13px;font-weight:900;line-height:1.2}
.iv-calc2{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-radius:20px;background:var(--iv-lima-suave);color:var(--o-ink)}
.iv-calc2 span{font-size:14px;font-weight:900;line-height:1.3}
.iv-calc2 small{display:block;font-size:12.5px;font-weight:700;color:var(--o-soft)}
.iv-calc2 b{font-size:18px;font-weight:900;white-space:nowrap}
.iv-modo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.iv-modo button{display:flex;flex-direction:column;align-items:flex-start;gap:3px;border:none;background:var(--o-bg);color:var(--o-ink);font:900 14px 'Nunito',sans-serif;text-align:left;cursor:pointer;
  transition:box-shadow .2s ease}
.iv-modo button small{font-size:12px;font-weight:700;color:var(--o-faint);line-height:1.3}
.iv-modo button.on{box-shadow:inset 0 0 0 2px var(--o-ink)}
.iv-linhas{display:flex;flex-direction:column;gap:8px}
.iv-linhas .iv-rot{margin-bottom:0}
.iv-linha-mov{display:grid;grid-template-columns:46px minmax(0,1.1fr) minmax(0,1fr) 40px;gap:8px;align-items:center}
.iv-sinal{border:none;background:var(--o-bg);font:900 20px/1 'Nunito',sans-serif;cursor:pointer}
.iv-sinal.mais{color:var(--o-entrou)} .iv-sinal.menos{color:var(--o-saiu)}
.iv-tirar{width:40px;height:40px;border-radius:50%;border:none;background:transparent;color:var(--o-faint);display:flex;align-items:center;justify-content:center;cursor:pointer}
.iv-tirar:hover:not(:disabled){background:var(--o-bg);color:var(--o-saiu)}
.iv-tirar:disabled{opacity:.35;cursor:default}
/* o que conta para a meta: linhas com a caixinha de marcar */
.iv-marcas{display:flex;flex-direction:column;margin-bottom:8px}
.iv-marcar{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 2px;border:none;border-top:1px solid var(--o-trilho);background:none;color:var(--o-ink);text-align:left;width:100%;cursor:pointer}
.iv-marcar:first-child{border-top:none}
.iv-marca{width:26px;height:26px;border-radius:9px;box-shadow:inset 0 0 0 2px var(--o-faint);flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;
  transition:background-color .2s ease,box-shadow .2s ease}
.iv-marcar[role="radio"] .iv-marca{border-radius:50%}
.iv-marcar.on .iv-marca{background:var(--o-lima);box-shadow:none;color:var(--o-lima-ink)}
/* a data dentro da caixa do campo: sem fundo próprio; o calendário abre no meio do formulário (a borda da janela nunca corta) */
.iv-cx .mc-data{flex:1;min-width:0}
.iv-form .mc-cal{position:static;width:100%;max-width:340px;margin:8px 0 0 auto;box-shadow:none}
.iv-form .mc-menu-fundo{display:none}
.iv-form .iv-2c:has(.mc-cal){grid-template-columns:minmax(0,1fr)}
.iv-form .iv-linha-mov:has(.mc-cal) .mc-data{grid-column:1 / -1;grid-row:2}

@media (prefers-reduced-motion:reduce){
  .iv *,.iv *::before,.iv *::after{animation-duration:.001ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.001ms!important;transition-delay:0s!important}
}
    `}</style>
  );
}
