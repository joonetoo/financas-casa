// Oink 2.0 ("Creme", aprovado em 2026-12-05): peças de visual que todas as abas usam.
// Só aparência e movimento: nada aqui lê nem grava dados.
// As cores vêm das variáveis --o-* do tema (tema.jsx); as curvas, de --o-chega / --o-muda / --o-sai.
export const CSS_BASE = `
/* card, botão redondo e botão em pílula */
.o-card{background:var(--o-sf);border-radius:26px}
.o-red{width:44px;height:44px;border-radius:50%;border:none;background:var(--o-branco);color:var(--o-ink);display:inline-flex;align-items:center;justify-content:center;
  padding:0;cursor:pointer;flex-shrink:0;transition:transform .14s ease-out}
.o-red:active,.o-cta:active{transform:scale(.95)}
.o-cta{height:54px;padding:0 24px;border-radius:999px;border:none;background:var(--o-lima);color:var(--o-lima-ink);font:900 16px 'Nunito',sans-serif;
  display:inline-flex;align-items:center;justify-content:center;gap:9px;cursor:pointer;white-space:nowrap;transition:transform .14s ease-out}

/* quadradinho da categoria: fundo suave e traço escuro, tirados da cor da categoria (--cat) */
.o-tile{--cat:var(--o-verde);width:44px;height:44px;border-radius:36%;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;
  background:color-mix(in srgb, var(--cat) 20%, var(--o-sf));color:color-mix(in srgb, var(--cat) 68%, var(--o-ink))}
html[data-tema="escuro"] .o-tile{background:color-mix(in srgb, var(--cat) 26%, var(--o-sf));color:color-mix(in srgb, var(--cat) 55%, #fff)}

/* etiqueta colorida (resta / no limite / acima) */
.o-etq{height:26px;padding:0 10px;border-radius:13px;font:900 12.5px 'Nunito',sans-serif;display:inline-flex;align-items:center;white-space:nowrap}
.o-etq.ok{background:var(--o-ok-f);color:var(--o-ok-t)}
.o-etq.av{background:var(--o-av-f);color:var(--o-av-t)}
.o-etq.er{background:var(--o-er-f);color:var(--o-er-t)}

/* cartão verde do topo (a cor do logo), com a bola mais clara ao fundo */
.o-heroi{position:relative;overflow:hidden;border-radius:30px;background:var(--o-heroi);color:var(--o-sobre)}
.o-heroi::before{content:"";position:absolute;right:-70px;top:-90px;width:240px;height:240px;border-radius:50%;background:var(--o-heroi2);pointer-events:none}
.o-heroi > *{position:relative}

/* número que rola (componente NumeroRola) */
.o-rola{display:inline-flex;overflow:hidden;height:1.16em;line-height:1.16;vertical-align:bottom}
.o-rola-col{display:flex;flex-direction:column;transition:transform .9s var(--o-chega)}
.o-rola-col > span{height:1.16em}

/* trocar de aba: a tela chega do lado da aba escolhida */
@keyframes o-vem-dir{from{opacity:0;transform:translateX(26px)}}
@keyframes o-vem-esq{from{opacity:0;transform:translateX(-26px)}}
.o-aba[data-dir="dir"]{animation:o-vem-dir .45s var(--o-chega)}
.o-aba[data-dir="esq"]{animation:o-vem-esq .45s var(--o-chega)}

/* linha nova na lista: pisca em lima pra mostrar onde caiu */
@keyframes o-pisca{0%,25%{background-color:color-mix(in srgb, var(--o-lima-base) 60%, transparent)}100%{background-color:transparent}}
.o-nova{animation:o-pisca 1.8s ease-out}

@media (prefers-reduced-motion:reduce){
  .o-rola-col{transition:none}
  .o-aba,.o-nova{animation:none!important}
}
`;
