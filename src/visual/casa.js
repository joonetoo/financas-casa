// Oink 2.0 ("Creme"): visual desta área. Carregado DEPOIS do tema (ver Creme.jsx), então ganha das regras antigas.
// Aba "Contas da casa" inteira: este é o ÚNICO lugar com o visual dela (o bloco antigo
// do App.jsx e as regras .fc-* do tema.jsx saíram). Só aparência e movimento.
// Celular primeiro; o Mac (janela larga, a mesma medida que o Shell usa: 1000px) vem no fim.
export const CSS_CASA = `
.fc-wrap{
  /* as cores que o estado do orçamento usa (verde folga, amarelo no limite, vermelho acima) */
  --pos:var(--o-entrou); --neg:var(--o-saiu); --warn:var(--o-warn);
  color:var(--o-ink); font:600 15px/1.3 'Nunito',sans-serif; font-variant-numeric:tabular-nums; -webkit-font-smoothing:antialiased;
  max-width:1320px; margin:0 auto; padding:0 16px 8px; box-sizing:border-box;
}
.fc-wrap *, .fc-wrap *::before, .fc-wrap *::after{box-sizing:border-box}
.fc-wrap button, .fc-wrap input, .fc-wrap textarea{font-family:'Nunito',sans-serif}
.fc-wrap h1, .fc-wrap h2{font-family:'Nunito',sans-serif}
.fc-wrap :is(button,input,textarea):focus-visible{outline:2px solid var(--o-ink);outline-offset:2px}
.fc-tabular{font-variant-numeric:tabular-nums}
.fc-loading{text-align:center}
.fc-wrap .fc-so-mac{display:none}

/* ---------------- topo ---------------- */
.fc-header{display:flex;flex-direction:column;gap:12px;padding-top:18px;margin-bottom:12px}
.fc-topo{display:flex;align-items:center;gap:10px;min-height:46px}
.fc-topo-porco{display:flex;flex-shrink:0}
.fc-brand{flex:1;min-width:0;display:flex;flex-direction:column}
.fc-brand-name{margin:0;font-size:23px;font-weight:900;letter-spacing:-.02em;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fc-subtitle{font-size:12.5px;font-weight:700;color:var(--o-faint)}
.fc-topo-acoes{display:flex;align-items:center;gap:6px;flex-shrink:0}
.fc-wrap .fc-hide-btn, .fc-wrap .fc-cfg-btn{position:relative;width:40px;height:40px}
/* o desenho tem 40px; a área de toque passa dos 44 */
.fc-wrap .fc-hide-btn::after, .fc-wrap .fc-cfg-btn::after, .fc-chip::after, .fc-mais::after, .fc-toast-undo::after{content:"";position:absolute;inset:-3px}
.fc-wrap .fc-lancar{display:none}
.fc-barra{display:flex;flex-direction:column;gap:12px}

/* sub-abas: trilho claro e a pílula escura que desliza */
.fc-tabs{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;padding:4px;border-radius:999px;background:var(--o-branco)}
.fc-slide-pill{position:absolute;top:0;left:0;z-index:0;pointer-events:none;border-radius:999px;background:var(--o-ink);will-change:transform,width}
.fc-tab{position:relative;z-index:1;height:38px;padding:0 6px;border:none;border-radius:999px;background:transparent;color:var(--o-soft);
  font-size:14px;font-weight:800;white-space:nowrap;cursor:pointer;transition:color .3s ease}
.fc-tab-active{color:var(--o-bg)}
.fc-tab-long{display:none}

/* mês: ‹ mês ▾ › numa pílula e o botão de criar o próximo mês ao lado */
.fc-period{position:relative;display:flex;align-items:center;gap:8px}
.fc-period-pill{flex:1;min-width:0;display:flex;align-items:center;justify-content:space-between;height:52px;padding:5px;border-radius:26px;background:var(--o-branco)}
.fc-period-arrow{width:42px;height:42px;flex-shrink:0;padding:0;border:none;border-radius:50%;background:var(--o-bg);color:var(--o-ink);
  display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:transform .14s ease-out,opacity .2s ease}
.fc-period-arrow:active:not(:disabled){transform:scale(.94)}
.fc-period-arrow:disabled{opacity:.35;cursor:default}
.fc-period-label{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:0;height:42px;padding:0 10px;border:none;border-radius:21px;background:transparent;
  color:var(--o-ink);font-size:15.5px;font-weight:900;white-space:nowrap;cursor:pointer}
.fc-period-caret{flex-shrink:0;color:var(--o-faint);transition:transform .25s var(--o-muda)}
.fc-period-label-open .fc-period-caret{transform:rotate(180deg)}
.fc-period-add{width:52px;height:52px;background:var(--o-branco)}
.fc-mes-curto{display:none}
@media (max-width:339px){ .fc-mes-longo{display:none} .fc-mes-curto{display:inline} }

/* menu do mês */
.fc-mes-fundo{position:fixed;inset:0;z-index:44}
.fc-mes-menu{position:absolute;top:calc(100% + 8px);left:0;right:0;z-index:45;display:flex;flex-direction:column;gap:2px;padding:10px;border-radius:26px;
  background:var(--o-branco);box-shadow:var(--o-sombra-flut);max-height:min(66vh,600px);overflow-y:auto;transform-origin:50% 0;animation:fc-menu .28s var(--o-chega)}
@keyframes fc-menu{from{opacity:0;transform:translateY(-8px) scale(.98)}}
.fc-mes-ano{display:flex;align-items:center;justify-content:space-between;padding:0 0 8px}
.fc-mes-ano b{font-size:16px;font-weight:900}
.fc-mes-ano button{width:40px;height:40px;padding:0;border:none;border-radius:50%;background:var(--o-bg);color:var(--o-ink);display:flex;align-items:center;justify-content:center;cursor:pointer}
.fc-mes-ano button:disabled{opacity:.35;cursor:default}
.fc-mes-item{display:flex;align-items:center;min-height:48px;border-radius:24px}
.fc-mes-item.on{background:var(--o-ink)}
.fc-mes-abrir{flex:1;min-width:0;display:flex;align-items:center;justify-content:space-between;gap:10px;height:48px;padding:0 6px 0 18px;border:none;border-radius:24px;
  background:transparent;color:var(--o-ink);font-size:15.5px;font-weight:800;text-align:left;cursor:pointer}
.fc-mes-abrir small{font-size:12.5px;font-weight:700;color:var(--o-faint);white-space:nowrap}
.fc-mes-item.on .fc-mes-abrir{color:var(--o-bg);font-weight:900}
.fc-mes-item.on .fc-mes-abrir small{color:color-mix(in srgb, var(--o-bg) 72%, transparent)}
.fc-mes-lixo{width:40px;height:40px;margin-right:4px;flex-shrink:0;padding:0;border:none;border-radius:50%;background:transparent;color:var(--o-faint);
  display:flex;align-items:center;justify-content:center;cursor:pointer}
.fc-mes-item.on .fc-mes-lixo{color:color-mix(in srgb, var(--o-bg) 66%, transparent)}
.fc-mes-confirma{justify-content:space-between;gap:8px;padding:0 6px 0 18px;background:var(--o-er-f);color:var(--o-er-t);font-size:15px;font-weight:900}
.fc-mes-acoes{display:flex;gap:6px}
.fc-mes-sim{height:36px;padding:0 14px;border:none;border-radius:18px;background:var(--o-saiu);color:var(--o-bg);font-size:13.5px;font-weight:900;display:flex;align-items:center;gap:5px;cursor:pointer}
.fc-mes-nao{width:36px;height:36px;padding:0;border:none;border-radius:50%;background:var(--o-branco);color:var(--o-ink);display:flex;align-items:center;justify-content:center;cursor:pointer}
.fc-mes-vazio{padding:12px 18px;font-size:14px;font-weight:700;color:var(--o-faint)}
.fc-mes-add{display:flex;align-items:center;gap:12px;min-height:56px;margin-top:6px;padding:8px 16px 8px 8px;border:none;border-radius:28px;background:var(--o-bg);color:var(--o-ink);
  font-size:15px;font-weight:900;text-align:left;cursor:pointer}
.fc-mes-add > svg{width:40px;height:40px;padding:11px;border-radius:50%;background:var(--o-lima);color:var(--o-lima-ink);flex-shrink:0}
.fc-mes-add small{display:block;margin-top:1px;font-size:12px;font-weight:700;color:var(--o-faint)}
.fc-mes-form{display:flex;gap:6px;padding:6px 0 0}
.fc-mes-form .fc-input{flex:1}
.fc-mes-menu .fc-input, .fc-mes-menu .fc-icon-btn{background:var(--o-bg)}

/* ---------------- campos e botões pequenos ---------------- */
.fc-input{min-width:0;height:44px;padding:0 16px;border:none;border-radius:22px;background:var(--o-branco);color:var(--o-ink);font-size:15px;font-weight:700;transition:box-shadow .15s ease}
.fc-input::placeholder{color:var(--o-faint);opacity:1}
.fc-wrap .fc-input:focus-visible{outline:none;box-shadow:0 0 0 2px var(--o-ink)}
.fc-icon-btn{min-width:40px;height:40px;padding:0 10px;border:none;border-radius:20px;background:var(--o-branco);color:var(--o-ink);font-size:13.5px;font-weight:800;
  display:inline-flex;align-items:center;justify-content:center;gap:6px;flex-shrink:0;cursor:pointer;transition:transform .14s ease-out,background-color .2s ease,color .2s ease}
.fc-icon-btn:active{transform:scale(.95)}
.fc-icon-btn-solid{background:var(--o-lima);color:var(--o-lima-ink)}
.fc-icon-btn-danger{background:var(--o-saiu);color:var(--o-bg)}
.fc-icon-btn-trash{width:40px;padding:0;border-radius:50%;background:transparent;color:var(--o-faint)}
.fc-mais{position:relative;width:38px;min-width:38px;height:38px;padding:0;border-radius:50%;background:var(--o-lima);color:var(--o-lima-ink)}
.fc-add-month-form{display:inline-flex;align-items:center;gap:6px}

/* valor que se edita ao tocar */
.fc-amount-btn{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 8px;border:none;border-radius:12px;background:transparent;color:var(--o-ink);
  font-size:15px;font-weight:900;white-space:nowrap;cursor:pointer;transition:background-color .2s ease}
.fc-input-amount{width:116px;height:40px;padding:0 12px;border-radius:20px;background:var(--o-bg);font-weight:900;-moz-appearance:textfield;appearance:textfield}
.fc-input-amount::-webkit-inner-spin-button, .fc-input-amount::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}

/* ---------------- troca de sub-aba e barras ---------------- */
.fc-tab-content{animation:fc-entra .32s var(--o-chega)}
@keyframes fc-entra{from{opacity:0;transform:translateY(12px)}}
@keyframes fc-cresce{from{transform:scaleX(0)}}

/* ---------------- Resumo: cartão verde ---------------- */
.fc-hero-resumo{display:flex;flex-direction:column}
.fc-hero{padding:16px;display:flex;flex-direction:column}
.fc-hero-topo{display:flex;align-items:flex-end;justify-content:space-between;gap:10px}
.fc-hero-total{min-width:0}
.fc-hero-eyebrow{display:block;margin-bottom:6px;font-size:14px;font-weight:800;opacity:.85}
.fc-hero-number{display:flex;align-items:baseline;gap:6px;font-size:40px;font-weight:900;line-height:1;letter-spacing:-.025em;color:var(--o-sobre)}
.fc-hero-rs{font-size:.42em;font-weight:800;letter-spacing:0;opacity:.75}
.fc-hero-valor{display:inline-flex;align-items:baseline}
.fc-hero-cent{font-size:.5em;opacity:.7}
.fc-hero-resumo{position:relative}
/* o porquinho fica DENTRO do cartão verde, à direita, em pé na sombra (preso pela base); o texto ocupa a coluna da esquerda */
.fc-hero.o-heroi::before{display:none}
.fc-hero-bola{position:absolute;border-radius:50%;background:var(--o-heroi2);pointer-events:none}
.fc-hero-sombra{position:absolute;border-radius:50%;background:rgba(0,0,0,.26);filter:blur(5px);pointer-events:none}
/* celular: ele ocupa quase a altura toda do cartão (cresce com o cartão), até onde não encosta no texto */
.fc-porco-mac{position:absolute;right:-16px;bottom:4px;height:min(calc(100% + 12px),206px,calc(100vw - 196px));width:auto;aspect-ratio:1;z-index:4;transform-origin:50% 92%}
.fc-hero-topo, .fc-hero-divide, .fc-pessoas{position:relative;z-index:5;max-width:calc(100% - 145px)}
.fc-hero-divide{display:flex;gap:4px;height:8px;margin:14px 0 10px}
.fc-hero-divide i{display:block;height:100%;min-width:8px;border-radius:4px;transform-origin:left center;animation:fc-cresce .7s var(--o-chega) .1s backwards}
.fc-div-a{background:var(--o-lima-base)}
.fc-div-j{flex:1;background:var(--o-rosa);animation-delay:.2s!important}
.fc-pessoas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.fc-pes{display:grid;grid-template-columns:30px minmax(0,1fr);grid-template-rows:auto 22px;grid-template-areas:"av nome" "av valor";column-gap:8px;align-items:center;
  min-width:0;padding:8px 8px 8px 10px;border-radius:18px;background:rgba(255,255,255,.1)}
.fc-hero-avatar{grid-area:av;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:900;color:#1D2A0E}
.fc-av-antonio{background:var(--o-lima-base)}
.fc-av-joel{background:var(--o-rosa)}
.fc-pes-nome{grid-area:nome;font-size:12px;font-weight:700;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fc-pes-nota{display:none}
.fc-hero-chip-value{grid-area:valor;justify-self:start;font-size:15px;font-weight:900;color:var(--o-sobre);white-space:nowrap}
.fc-hero .fc-amount-btn{position:relative;justify-self:stretch;justify-content:space-between;gap:4px;height:22px;padding:0;border-radius:8px;color:var(--o-sobre)}
.fc-hero .fc-amount-btn::after{content:"";position:absolute;inset:-12px -8px}
.fc-hero .fc-amount-btn:focus-visible{outline-color:var(--o-sobre);outline-offset:4px}
.fc-lapis{flex-shrink:0;opacity:.85}
.fc-hero .fc-input-amount{grid-area:valor;width:100%;height:28px;margin:-3px 0;padding:0 10px;border-radius:14px;background:rgba(255,255,255,.16);color:var(--o-sobre);font-size:15px}
.fc-hero .fc-input-amount:focus-visible{box-shadow:0 0 0 2px var(--o-lima-base)}

/* ---------------- Resumo: orçamentos do mês ---------------- */
.fc-orc{min-width:0}
.fc-orc-topo{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 8px 8px}
.fc-orc-topo h2{margin:0;font-size:17px;font-weight:900;letter-spacing:-.01em}
.fc-orc-topo span{font-size:12px;font-weight:700;color:var(--o-faint);text-align:right}
.fc-orc-lista{padding:4px 16px;border-radius:26px;background:var(--o-sf)}
.fc-orc-cab{display:none}
.fc-env-card{display:flex;align-items:center;gap:11px;width:100%;min-height:62px;padding:0;border:none;border-top:1px solid var(--o-trilho);background:transparent;
  color:inherit;font-size:inherit;text-align:left;cursor:pointer}
.fc-orc-lista > button:first-of-type{border-top:none}
.fc-wrap .fc-env-icon{width:38px;height:38px}
.fc-env-corpo{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}
.fc-env-l1{display:flex;justify-content:space-between;align-items:center;gap:8px}
.fc-env-txt{min-width:0;display:flex;flex-direction:column}
.fc-env-name{font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fc-env-budget{display:none}
.fc-env-resta{display:flex;flex-shrink:0}
.fc-env-resta .o-etq{height:24px}
.fc-env-l2{display:flex;align-items:center;gap:10px}
.fc-env-gauge{flex:1;display:block;height:7px;border-radius:7px;background:var(--o-trilho);overflow:hidden}
.fc-env-gauge-fill{display:block;height:100%;border-radius:7px;transform-origin:left center;
  animation:fc-cresce .7s var(--o-chega) backwards;animation-delay:calc(var(--i, 0) * 50ms + 140ms)}
.fc-env-usou{font-size:11.5px;font-weight:800;color:var(--o-faint);white-space:nowrap}
.fc-env-empty{display:flex;align-items:center;gap:6px;width:100%;min-height:44px;padding:0;border:none;border-top:1px solid var(--o-trilho);background:transparent;
  color:var(--o-soft);font-size:13.5px;font-weight:800;text-align:left;cursor:pointer}
.fc-env-empty svg{color:var(--o-faint)}

/* ---------------- Lançamentos ---------------- */
.fc-cat-chips{display:flex;flex-wrap:wrap;gap:6px}
.fc-chip{position:relative;height:38px;padding:0 13px;border:none;border-radius:19px;background:var(--o-branco);color:var(--o-ink);font-size:13.5px;font-weight:800;white-space:nowrap;
  display:inline-flex;align-items:center;gap:7px;cursor:pointer;transition:background-color .25s ease,color .25s ease,transform .14s ease-out}
.fc-chip:active{transform:scale(.96)}
.fc-chip-active{background:var(--o-ink);color:var(--o-bg)}
.fc-wrap .fc-chip-icon{display:none}
.fc-chip-curto{display:none}
.fc-chip-tem-curto .fc-chip-longo{display:none}
.fc-chip-tem-curto .fc-chip-curto{display:inline}
.fc-chip-quickadd{border:1.5px dashed var(--o-faint);background:transparent;color:var(--o-soft)}
.fc-chip-quickadd b{font-weight:900;color:var(--o-ink)}
.fc-add-row{display:grid;grid-template-columns:minmax(0,1fr) 106px 50px;gap:8px;margin-top:12px}
.fc-add-row .fc-input{width:100%;height:50px;padding:0 18px;border-radius:25px}
.fc-add-row .fc-campo-valor .fc-input{padding:0 16px}
/* no Mac os rótulos somem e os campos ficam como sempre (o rótulo não vira caixa) */
.fc-campo{display:contents}
.fc-campo-rot{display:none}
.fc-add-row .fc-icon-btn-solid{width:50px;height:50px;padding:0;border-radius:50%}
.fc-quickadd{margin-top:10px}
.fc-quickadd-label{display:block;padding:0 4px 8px;font-size:12.5px;font-weight:800;color:var(--o-faint)}
.fc-quickadd .fc-cat-chips{gap:8px}
.fc-lanc-side{display:none}
.fc-lanc-lista{margin-top:12px;padding:14px 16px 12px;border-radius:26px;background:var(--o-sf)}
.fc-lanc-resumo{display:flex;align-items:center;gap:10px;padding-bottom:12px;border-bottom:1px solid var(--o-trilho)}
.fc-lanc-resumo .fc-env-icon{width:36px;height:36px}
.fc-lanc-resumo-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.fc-lanc-resumo-l1{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;font-weight:800;color:var(--o-faint)}
.fc-lanc-resumo-l1 > span:first-child{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fc-lanc-resumo .o-etq{height:24px;flex-shrink:0}
.fc-progress-track{display:block;height:7px;border-radius:7px;background:var(--o-trilho);overflow:hidden}
.fc-progress-fill{display:block;height:100%;border-radius:7px;transform-origin:left center;animation:fc-cresce .7s var(--o-chega) .12s backwards}

/* listas (Lançamentos e Fixas): nome e valor se editam no lugar, lixeira discreta, subtotal numa faixa */
.fc-ledger{display:flex;flex-direction:column}
.fc-ledger-row{display:flex;align-items:center;gap:8px;min-height:52px}
.fc-ledger-row + .fc-ledger-row{border-top:1px solid var(--o-trilho)}
.fc-wrap .fc-input-plain{flex:1;min-width:0;height:40px;margin-left:-8px;padding:0 8px;border-radius:12px;background:transparent;font-size:15px;font-weight:800;text-overflow:ellipsis}
.fc-wrap .fc-input-plain:focus-visible{background:var(--o-bg);box-shadow:none}
.fc-row-right{display:flex;align-items:center;gap:2px;flex-shrink:0}
.fc-ledger-row .fc-icon-btn-trash{margin-right:-10px}
.fc-ledger-total{display:flex;justify-content:space-between;align-items:center;min-height:48px;margin-top:6px;padding:0 14px;border-radius:16px;background:var(--o-bg)}
.fc-ledger-total > span:first-child{font-size:13px;font-weight:800;color:var(--o-faint)}
.fc-ledger-total > span:last-child{font-size:17px;font-weight:900}
.fc-empty{margin:0;padding:14px 0 4px;font-size:14px;font-weight:700;color:var(--o-faint)}

/* painel do orçamento da categoria (só no Mac; no celular ele é a linha de cima da lista) */
.fc-budget-panel{padding:18px;border-radius:26px;background:var(--o-sf)}
.fc-budget-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.fc-budget-head .fc-env-icon{width:40px;height:40px}
.fc-budget-head-txt{flex:1;min-width:0;display:flex;flex-direction:column}
.fc-budget-head-txt b{font-size:15px;font-weight:900;line-height:1.25}
.fc-budget-head-txt small{font-size:12px;font-weight:700;color:var(--o-faint)}
.fc-budget-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}
.fc-budget-item{display:flex;flex-direction:column;gap:3px;min-width:0;padding:10px;border-radius:16px;background:var(--o-bg);font-size:15.5px;font-weight:900}
.fc-budget-label{font-size:12px;font-weight:800;color:var(--o-faint)}
.fc-budget-panel .fc-progress-track{height:8px}

/* só pra ver (conta do Antonio): faixa do cadeado e linhas sem campo nem lixeira */
.fc-so-ver{display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:10px 14px;border-radius:20px;background:var(--o-sf);
  color:var(--o-soft);font-size:13px;font-weight:700;line-height:1.35}
.fc-so-ver b{color:var(--o-ink);font-weight:900}
.fc-so-ver-ico{width:30px;height:30px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--o-bg);color:var(--o-ink)}
.fc-ver-nome{flex:1;min-width:0;display:flex;align-items:center;gap:11px;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fc-ver-nome .fc-env-icon{width:36px;height:36px;flex-shrink:0}
.fc-ver-valor{font-size:15px;font-weight:900;padding-left:8px}

/* ---------------- Fixas & assinaturas ---------------- */
.fc-fixas-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.fc-fixas-card{padding:16px 16px 12px;border-radius:26px;background:var(--o-sf)}
.fc-section-title{display:flex;align-items:center;justify-content:space-between;gap:10px}
.fc-section-title h2{margin:0;font-size:17px;font-weight:900;letter-spacing:-.01em}
.fc-section-title h2 small{font-size:12.5px;font-weight:700;letter-spacing:0;color:var(--o-faint)}
.fc-section-fora{padding:16px 8px 8px}
.fc-hint{margin:4px 0 2px;font-size:12px;font-weight:700;line-height:1.4;color:var(--o-faint)}
.fc-fixas-card .fc-ledger-row{min-height:48px}
.fc-cat-name{flex:1;min-width:0;display:flex;align-items:center;gap:11px;font-size:15px;font-weight:800}
.fc-cat-name .fc-env-icon{width:36px;height:36px}
.fc-ocultas{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 0 4px;border-top:1px solid var(--o-trilho)}
.fc-ocultas > span{width:100%;font-size:12.5px;font-weight:800;color:var(--o-faint)}

/* ---------------- ano sem mês nenhum ---------------- */
.fc-anos{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding-top:18px;margin-bottom:12px}
.fc-anos .fc-slide-pill{display:none}
.fc-ano-pill{height:44px;padding:0 18px;border:none;border-radius:22px;background:var(--o-branco);color:var(--o-ink);font-size:14px;font-weight:800;
  display:inline-flex;align-items:center;gap:5px;cursor:pointer;transition:background-color .25s ease,color .25s ease,transform .14s ease-out}
.fc-ano-pill:active{transform:scale(.96)}
.fc-ano-pill-active{background:var(--o-ink);color:var(--o-bg)}
.fc-ano-pill-ghost{border:1.5px dashed var(--o-faint);background:transparent;color:var(--o-soft)}
.fc-empty-year{display:flex;flex-direction:column;align-items:flex-start;gap:14px;padding:24px 20px;border-radius:26px;background:var(--o-sf);color:var(--o-soft);font-weight:700}
.fc-empty-year p{margin:0}
.fc-empty-year .fc-input{background:var(--o-bg)}
.fc-month-pill-ghost{height:48px;padding:0 22px;border:none;border-radius:24px;background:var(--o-lima);color:var(--o-lima-ink);font-size:15px;font-weight:900;
  display:inline-flex;align-items:center;gap:7px;cursor:pointer;transition:transform .14s ease-out}
.fc-month-pill-ghost:active{transform:scale(.96)}

/* ---------------- fim da página: apagar tudo ---------------- */
/* exportar/importar em texto: saiu da tela faz tempo (o backup mora em Configurações) */
.fc-data-zone{display:none}
.fc-danger-zone{margin-top:20px;text-align:center}
.fc-danger-link{min-height:44px;padding:0 12px;border:none;background:none;color:var(--o-faint);font-size:12.5px;font-weight:700;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.fc-confirm-inline{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700}
.fc-confirm-inline-center{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:520px;margin:0 auto;padding:18px 16px 16px;border-radius:26px;background:var(--o-sf)}
.fc-confirm-text{color:var(--o-ink)}
.fc-confirm-inline-center .fc-confirm-text{flex:1 1 100%;margin-bottom:6px;font-size:14.5px;font-weight:800;line-height:1.4}
.fc-danger-btn{height:46px;padding:0 20px;border:none;border-radius:23px;background:var(--o-saiu);color:var(--o-bg);font-size:14px;font-weight:900;cursor:pointer;transition:transform .14s ease-out}
.fc-danger-btn:active{transform:scale(.96)}
.fc-danger-zone .fc-icon-btn{height:46px;padding:0 20px;border-radius:23px;background:var(--o-bg);font-size:14px}

/* ---------------- avisos ---------------- */
@keyframes fc-aviso-sobe{from{opacity:0;transform:translateY(22px)}}
@keyframes fc-aviso-desce{from{opacity:0;transform:translateY(-16px)}}
@keyframes fc-pulso{50%{opacity:.35}}
.fc-toast{position:fixed;left:14px;right:14px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:40;width:fit-content;max-width:min(520px, calc(100vw - 28px));margin:0 auto;
  display:flex;align-items:center;gap:12px;min-height:52px;padding:8px 8px 8px 18px;border-radius:26px;background:var(--o-ink);color:var(--o-bg);
  font-size:14px;font-weight:800;line-height:1.3;box-shadow:var(--o-sombra-flut);animation:fc-aviso-sobe .5s var(--o-chega)}
.fc-toast > span{padding:4px 0}
.fc-toast-undo{position:relative;height:36px;padding:0 14px;flex-shrink:0;border:none;border-radius:18px;background:var(--o-lima);color:var(--o-lima-ink);font-size:13.5px;font-weight:900;
  white-space:nowrap;cursor:pointer;transition:transform .14s ease-out}
.fc-toast-undo:active{transform:scale(.95)}
.fc-conflito{position:fixed;left:14px;right:14px;top:14px;z-index:60;max-width:640px;margin:0 auto;display:flex;align-items:center;gap:12px 14px;flex-wrap:wrap;
  padding:16px 18px;border-radius:26px;background:var(--o-branco);color:var(--o-ink);box-shadow:var(--o-sombra-flut);font-size:14px;font-weight:700;line-height:1.45;
  animation:fc-aviso-desce .45s var(--o-chega)}
.fc-conflito span{flex:1 1 260px}
.fc-conflito b{font-weight:900;color:var(--o-av-t)}
.fc-conflito button{height:46px;padding:0 22px;border:none;border-radius:23px;background:var(--o-lima);color:var(--o-lima-ink);font-size:14px;font-weight:900;cursor:pointer}
.fc-save-error{position:fixed;left:14px;right:14px;top:14px;z-index:50;width:fit-content;max-width:calc(100vw - 28px);margin:0 auto;display:flex;align-items:center;gap:10px;
  height:40px;padding:0 16px;border-radius:20px;background:var(--o-er-f);color:var(--o-er-t);font-size:13.5px;font-weight:900;white-space:nowrap;box-shadow:var(--o-sombra-flut);
  animation:fc-aviso-desce .45s var(--o-chega)}
.fc-save-error-dot{flex:none;width:8px;height:8px;border-radius:50%;background:currentColor;animation:fc-pulso 1.2s ease-in-out infinite}

/* ---------------- só no celular (proposta de dezembro) ---------------- */
@media (max-width:999px){
  /* topo numa faixa só: logo · mês · olho e configurações; as sub-abas embaixo */
  .fc-header{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"logo mes acoes" "tabs tabs tabs";align-items:center;column-gap:8px;row-gap:12px}
  .fc-topo, .fc-barra{display:contents}
  .fc-topo-porco{grid-area:logo}
  .fc-brand{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .fc-topo-acoes{grid-area:acoes}
  .fc-tabs{grid-area:tabs}
  .fc-period{grid-area:mes;position:static;min-width:0}
  .fc-period-pill{height:48px;padding:3px}
  .fc-period-arrow{width:40px;height:40px;background:transparent}
  .fc-period-label{padding:0 2px;font-size:15px}
  .fc-mes-longo{display:none}
  .fc-mes-curto{display:inline}
  /* criar o próximo mês continua no menu do mês ("Adicionar …") */
  .fc-period-add{display:none}
  .fc-mes-menu{top:60px}

  /* cartão verde mais baixo, Antonio e Joel numa linha */
  .fc-hero{padding:14px 16px 12px}
  /* Natal: as luzinhas correm na borda de cima do cartão; o título desce pra não ficar embaixo delas */
  html[data-epoca="natal"] .fc-hero{padding-top:26px}
  .fc-hero-eyebrow{margin-bottom:4px;font-size:13px}
  .fc-hero-number{font-size:36px}
  /* Carnaval e Páscoa têm enfeite em cima do cartão: ele desce pra dar lugar */
  .fc-hero-resumo:has(> .fx-enfeite){padding-top:46px}
  .fc-hero-resumo > .fx-enfeite{top:2px}
  .fc-hero-divide{margin:12px 0 8px}
  /* Antonio e Joel um embaixo do outro, na coluna do texto (o porquinho fica à direita) */
  .fc-pessoas{display:flex;flex-direction:column;gap:2px}
  .fc-pes{display:flex;align-items:center;gap:6px;min-height:26px;padding:0;background:transparent}
  .fc-hero-avatar{display:none}
  .fc-pes-nome{font-size:12.5px;flex-shrink:0}
  .fc-hero-chip-value{font-size:14px}
  .fc-hero .fc-amount-btn{min-height:44px;margin:-10px 0}

  /* lançar: categorias numa faixa que rola, com o ícone; campos com rótulo e um botão grande */
  .fc-tab-content > .fc-cat-chips{flex-wrap:nowrap;overflow-x:auto;margin:0 -16px;padding:2px 16px;scrollbar-width:none}
  .fc-tab-content > .fc-cat-chips::-webkit-scrollbar{display:none}
  .fc-tab-content > .fc-cat-chips .fc-chip{flex-shrink:0;height:44px;padding:0 14px 0 6px;border-radius:22px}
  .fc-tab-content > .fc-cat-chips .fc-chip-icon{display:inline-flex;width:32px;height:32px}
  .fc-add-row{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:8px;padding:10px;border-radius:24px;background:var(--o-sf)}
  .fc-campo{display:flex;flex-direction:column;justify-content:center;gap:1px;min-width:0;height:58px;padding:0 14px;border-radius:17px;background:var(--o-bg);cursor:text}
  .fc-campo-rot{display:block;font-size:11.5px;font-weight:800;color:var(--o-faint)}
  .fc-add-row .fc-campo .fc-input{width:100%;height:26px;padding:0;border-radius:0;background:transparent;box-shadow:none;font-size:16px;font-weight:900}
  .fc-campo:focus-within{box-shadow:0 0 0 2px var(--o-ink)}
  .fc-add-row .fc-campo .fc-input::placeholder{color:var(--o-faint);opacity:1;font-weight:800}
  .fc-add-row .fc-lancar-em{grid-column:1 / -1;width:100%;height:50px;padding:0 16px;border-radius:25px;font-size:15px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

  /* cada lançamento: ícone, nome inteiro, valor e os três pontinhos (Editar / Apagar) */
  .fc-linha-cel{position:relative;gap:10px;min-height:62px;padding:6px 0}
  .fc-linha-cel .fc-env-icon{width:40px;height:40px;flex-shrink:0}
  .fc-linha-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
  .fc-linha-txt b{font-size:15px;font-weight:900;line-height:1.2;overflow-wrap:anywhere}
  .fc-linha-txt small{font-size:12px;font-weight:700;color:var(--o-faint)}
  .fc-linha-valor{flex-shrink:0;font-size:15px;font-weight:900;white-space:nowrap}
  @media (max-width:374px){ .fc-pessoas .fc-so-cel{display:none} }
  /* no celular a bola e a sombra são desenhadas pelo próprio porquinho (acompanham o tamanho dele); as peças soltas ficam só no Mac */
  .fc-hero-bola, .fc-hero-sombra{display:none}
  .fc-porco-mac::before{content:"";position:absolute;z-index:-1;left:11%;top:14%;width:78%;height:78%;border-radius:50%;background:var(--o-heroi2)}
  .fc-porco-mac::after{content:"";position:absolute;z-index:-1;left:24%;bottom:1.5%;width:52%;height:8%;border-radius:50%;background:rgba(0,0,0,.26);filter:blur(5px)}
  .fc-linha-editando .fc-icon-btn-solid{width:40px;height:40px;padding:0;border-radius:50%;flex-shrink:0}
}

/* três pontinhos (Editar / Apagar): lista do celular e "Últimos lançamentos" do Mac */
.fc-linha-mais{position:relative;flex-shrink:0;width:44px;height:44px;margin-right:-8px;padding:0;border:none;border-radius:50%;background:transparent;color:var(--o-soft);
  display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.fc-linha-mais[aria-expanded="true"]{background:var(--o-bg);color:var(--o-ink)}
.fc-linha-menu{position:absolute;right:0;top:calc(100% - 8px);z-index:45;display:flex;flex-direction:column;min-width:172px;padding:6px;border-radius:20px;
  background:var(--o-branco);box-shadow:var(--o-sombra-flut);transform-origin:100% 0;animation:fc-menu .24s var(--o-chega)}
.fc-linha-menu button{display:flex;align-items:center;gap:10px;height:46px;padding:0 14px;border:none;border-radius:14px;background:transparent;color:var(--o-ink);font:inherit;font-size:15px;font-weight:800;text-align:left;cursor:pointer}
.fc-linha-menu button:active{background:var(--o-bg)}
.fc-linha-menu .fc-linha-apagar{color:var(--neg)}

/* ---------------- Mac (janela larga) ---------------- */
@media (min-width:1000px){
  .fc-wrap{padding:26px 32px 28px;font-size:14.5px}
  .fc-wrap .fc-so-mac{display:inline}
  .fc-wrap .fc-so-cel{display:none}
  /* proposta de dezembro (etapa 4): uma faixa só — título · mês · sub-abas · olho e Lançar */
  .fc-header{display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;gap:14px 14px;padding-top:0;margin-bottom:22px}
  .fc-topo, .fc-barra{display:contents}
  .fc-brand{order:1;flex-direction:row;align-items:baseline;gap:12px;flex:0 0 auto}
  .fc-period{order:2}
  .fc-tabs{order:3;flex:0 0 auto;width:auto;display:flex;height:46px}
  .fc-topo-acoes{order:4;margin-left:auto;gap:8px}
  @media (max-width:1359px){ .fc-tabs{order:5} }
  .fc-topo-porco, .fc-wrap .fc-cfg-btn, .fc-subtitle{display:none}
  .fc-brand-name{flex-shrink:0;font-size:30px;letter-spacing:-.025em;overflow:visible}
  .fc-wrap .fc-hide-btn{width:46px;height:46px}
  .fc-wrap .fc-lancar{display:inline-flex;height:46px}
  .fc-tab{flex:0 0 auto;height:38px;padding:0 20px}
  .fc-tab-long{display:inline}
  .fc-tab-short{display:none}
  .fc-tabs .fc-tab:last-of-type .fc-tab-long{display:none}
  .fc-tabs .fc-tab:last-of-type .fc-tab-short{display:inline}
  .fc-period{gap:8px}
  .fc-period-pill{flex:0 0 auto;height:46px;gap:2px;padding:0 3px}
  .fc-period-arrow{width:40px;height:40px}
  .fc-period-label{height:40px;font-size:15px}
  .fc-period-add{width:46px;height:46px}
  .fc-mes-menu{right:auto;width:340px}
  .fc-mes-item{min-height:44px}
  .fc-mes-abrir{height:44px;font-size:14.5px}
  .fc-mes-lixo{width:36px;height:36px}

  /* Resumo: em cima o cartão verde com o porquinho e as contas fixas; embaixo orçamentos e últimos (1,3 : 1) */
  .fc-hero-resumo{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);grid-template-areas:"hero fixas" "orc ult";gap:20px;align-items:start}
  .fc-hero-resumo:not(:has(.fc-hero)){grid-template-areas:"orc fixas" "orc ult"}
  html[data-epoca] .fc-hero-resumo:has(.fc-hero){margin-top:34px}
  .fc-hero{grid-area:hero;align-self:stretch;position:relative;min-width:0;min-height:256px;padding:22px 26px 14px;border-radius:32px;container-type:inline-size}
  .fc-hero > .fx-enfeite{top:-42px}
  html[data-epoca="natal"] .fc-hero{padding-top:34px}
  /* Mac: o cartão da Casa é mais alto que o da Minhas contas, então o porquinho é maior aqui (--pq é o lado da caixa dele) */
  .fc-hero > *{--pq:min(340px,54cqw)}
  .fc-hero-bola{bottom:30px;right:calc(4px + var(--pq) * .13);width:calc(var(--pq) * .74);height:calc(var(--pq) * .74)}
  .fc-hero-sombra{right:calc(4px + var(--pq) * .27);bottom:12px;width:calc(var(--pq) * .46);height:20px}
  .fc-porco-mac{bottom:4px;right:4px;width:var(--pq);height:var(--pq)}
  .fc-hero-topo, .fc-hero-divide, .fc-pessoas{max-width:calc(100% + 34px - var(--pq))}
  .fc-hero-eyebrow{margin-bottom:8px}
  .fc-hero-number{font-size:60px}
  .fc-hero-resumo > .fx-enfeite{display:none}
  .fc-hero-divide{margin:16px 0 8px}
  .fc-pessoas{display:flex;flex-direction:column;gap:0}
  .fc-pes{grid-template-columns:34px minmax(0,1fr) auto;grid-template-rows:auto auto;grid-template-areas:"av nome valor" "av nota valor";column-gap:11px;row-gap:0;
    min-height:46px;padding:0;border-radius:0;background:transparent}
  .fc-hero-avatar{width:34px;height:34px;font-size:15px}
  .fc-pes-nome{align-self:end;font-size:15px;font-weight:800;opacity:1}
  .fc-pes-nota{display:block;grid-area:nota;align-self:start;font-size:12px;font-weight:700;opacity:.75}
  /* cartão estreito (janela menor): some a notinha e o nome ocupa as duas linhas. Tem que vir DEPOIS das regras acima, senão elas ganham e o nome cai em cima da notinha */
  @container (max-width:520px){ .fc-hero > *{--pq:46cqw} .fc-hero-number{font-size:48px} .fc-pes-nota{display:none} .fc-pes-nome{align-self:center;grid-row:1 / span 2} }
  .fc-hero-chip-value{justify-self:end;padding-right:12px;font-size:15.5px}
  .fc-hero .fc-amount-btn{justify-self:end;flex-direction:row-reverse;justify-content:center;gap:7px;height:36px;padding:0 12px;border-radius:18px;background:rgba(255,255,255,.14)}
  .fc-hero .fc-amount-btn::after{inset:-4px}
  .fc-hero .fc-input-amount{width:132px;height:36px;margin:0;border-radius:18px;font-size:15.5px}

  /* Orçamentos do mês: duas colunas, cada categoria com ícone, nome, "resta", barra e "usou de orçamento" */
  .fc-orc{grid-area:orc;min-width:0;padding:20px 22px 12px;border-radius:30px;background:var(--o-sf)}
  .fc-orc-topo{padding:0;margin-bottom:8px}
  .fc-orc-topo span{font-size:12.5px}
  .fc-orc-lista{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:24px;padding:0;border-radius:0;background:transparent}
  @container (max-width:560px){ .fc-orc-lista{grid-template-columns:minmax(0,1fr)} .fc-orc-topo .fc-so-mac{display:none} }
  .fc-orc{container-type:inline-size}
  .fc-orc-cab{display:none}
  .fc-env-card{display:flex;align-items:center;gap:12px;min-height:76px;padding:8px 6px;margin:0 -6px;border-radius:18px;border:none}
  .fc-orc-lista > button:first-of-type{border-top:none}
  .fc-wrap .fc-env-card .fc-env-icon{width:42px;height:42px;flex-shrink:0}
  .fc-env-corpo{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
  .fc-env-l1{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
  .fc-env-l2{display:flex;flex-direction:column;align-items:stretch;gap:5px}
  .fc-env-txt{min-width:0}
  .fc-env-name{font-size:15px;font-weight:900}
  .fc-env-budget{display:none}
  .fc-env-gauge{display:block;flex:none;width:100%;height:8px;border-radius:8px}
  .fc-env-usou{text-align:left;font-size:12.5px;font-weight:700;color:var(--o-faint)}
  .fc-wrap .fc-env-usou .fc-so-mac{display:none}
  .fc-wrap .fc-env-usou .fc-so-cel{display:inline}
  .fc-env-resta{flex-shrink:0}
  .fc-env-resta .o-etq{height:auto;padding:0;background:transparent;font-size:13.5px;font-weight:900}
  .fc-env-empty{grid-column:1 / -1}

  /* cartões novos do Mac: Contas fixas e Últimos lançamentos */
  .fc-card-mac{min-width:0;padding:20px 22px 12px;border-radius:30px;background:var(--o-sf)}
  .fc-fixas-mac{grid-area:fixas;align-self:stretch}
  .fc-ultimos-mac{grid-area:ult}
  .fc-card-topo{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:6px}
  .fc-card-topo h2{margin:0;font-size:17px;font-weight:900;letter-spacing:-.01em}
  .fc-card-topo span{font-size:12.5px;font-weight:800;color:var(--o-faint)}
  .fc-card-link{height:32px;margin:-6px -10px -6px 0;padding:0 10px;border:none;border-radius:16px;background:transparent;color:var(--o-soft);font:800 12.5px 'Nunito',sans-serif;cursor:pointer}
  .fc-mac-linha{position:relative;display:flex;align-items:center;gap:10px;min-height:62px;border-top:1px solid var(--o-trilho)}
  .fc-card-topo + .fc-mac-linha{border-top:none}
  .fc-mac-linha-bt{flex:1;min-width:0;align-self:stretch;display:flex;align-items:center;gap:12px;padding:6px 0;border:none;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:14px}
  .fc-mac-linha-bt .fc-env-icon{width:42px;height:42px;flex-shrink:0}
  .fc-mac-linha .fc-linha-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
  .fc-mac-linha .fc-linha-txt b{font-size:14.5px;font-weight:900;line-height:1.22;overflow-wrap:anywhere}
  .fc-mac-linha .fc-linha-txt small{font-size:12px;font-weight:700;color:var(--o-faint)}
  .fc-mac-valor{flex-shrink:0;font-size:15px;font-weight:900;white-space:nowrap}
  .fc-fixas-mac .fc-mac-valor{display:inline-flex;align-items:center;height:38px;padding:0 12px;border-radius:13px;background:var(--o-bg)}
  .fc-fixa-ok, .fc-fixa-falta{flex-shrink:0;width:28px;height:28px;margin:0 2px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;padding:0}
  .fc-fixa-ok{background:var(--o-lima);color:var(--o-lima-ink)}
  .fc-fixa-falta{position:relative;border:2px dashed var(--o-faint);background:transparent}
  button.fc-fixa-falta{cursor:pointer}
  button.fc-fixa-falta::after{content:"";position:absolute;inset:-9px}
  .fc-mac-mais{position:relative;flex-shrink:0}
  .fc-card-mais{width:100%;height:44px;margin:6px 0 6px;border:none;border-radius:22px;background:var(--o-bg);color:var(--o-ink);font:800 13.5px 'Nunito',sans-serif;cursor:pointer}

  .fc-cat-chips{gap:8px}
  .fc-chip{height:40px;padding:0 15px 0 6px;border-radius:20px;font-size:14px}
  .fc-wrap .fc-chip-icon{display:inline-flex;width:28px;height:28px}
  .fc-chip-tem-curto .fc-chip-longo{display:inline}
  .fc-chip-tem-curto .fc-chip-curto{display:none}
  .fc-chip-quickadd{height:38px;padding:0 14px 0 11px;font-size:13.5px}
  .fc-lanc-layout{display:grid;grid-template-columns:360px minmax(0,1fr);gap:20px;align-items:start;margin-top:16px}
  .fc-lanc-side{display:block}
  .fc-lanc-resumo{display:none}
  .fc-lanc-main .fc-add-row{margin-top:0;grid-template-columns:minmax(0,1fr) 150px 48px}
  .fc-add-row .fc-input{height:48px;border-radius:24px}
  .fc-add-row .fc-icon-btn-solid{width:48px;height:48px}
  .fc-lanc-lista{padding:6px 20px 12px;border-radius:28px}
  .fc-fixas-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start}
  .fc-fixas-card{padding:18px 20px 12px;border-radius:28px}
  .fc-toast{left:256px;bottom:24px}
  .fc-conflito, .fc-save-error{left:256px;top:18px}
}

/* passar o mouse (Mac): só muda o tom, nada sobe */
@media (hover:hover){
  .fc-tab:not(.fc-tab-active):hover{color:var(--o-ink)}
  .fc-period-label:hover{background:var(--o-bg)}
  .fc-period-arrow:hover:not(:disabled), .fc-mes-ano button:hover:not(:disabled){background:color-mix(in srgb, var(--o-ink) 9%, var(--o-bg))}
  .fc-period-add:hover:not(:disabled){background:color-mix(in srgb, var(--o-ink) 6%, var(--o-branco))}
  .fc-mes-item:not(.on) .fc-mes-abrir:hover{background:var(--o-bg)}
  .fc-mes-lixo:hover, .fc-icon-btn-trash:hover{background:var(--o-er-f);color:var(--o-er-t)}
  .fc-mes-add:hover{background:color-mix(in srgb, var(--o-ink) 6%, var(--o-bg))}
  .fc-env-card:hover, .fc-env-empty:hover, .fc-mac-linha-bt:hover{background:color-mix(in srgb, var(--o-ink) 4%, transparent)}
  button.fc-fixa-falta:hover{border-style:solid;border-color:var(--o-ink)}
  .fc-card-link:hover, .fc-card-mais:hover{background:color-mix(in srgb, var(--o-ink) 7%, var(--o-bg));color:var(--o-ink)}
  .fc-chip:not(.fc-chip-active):not(.fc-chip-quickadd):hover{background:color-mix(in srgb, var(--o-ink) 7%, var(--o-branco))}
  .fc-chip-quickadd:hover{border-color:var(--o-ink);color:var(--o-ink)}
  .fc-amount-btn:hover{background:var(--o-bg)}
  .fc-hero .fc-amount-btn:hover{background:rgba(255,255,255,.2)}
  .fc-wrap .fc-input-plain:hover{background:var(--o-bg)}
  .fc-danger-link:hover{color:var(--o-saiu)}
}

@media (prefers-reduced-motion:reduce){
  .fc-wrap *, .fc-wrap *::before, .fc-wrap *::after{animation:none!important;transition:none!important}
}
`;
