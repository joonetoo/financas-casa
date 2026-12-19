// Oink 2.0 ("Creme"): visual desta área. Carregado DEPOIS do tema (ver Creme.jsx), então ganha das regras antigas.
// Tela de Configurações (classes cf-*). Só aparência e movimento: nada aqui lê nem grava dados.
// O aviso do topo (.cf-aviso) tem o estilo junto dele, em Configuracoes.jsx; a tela de entrar (oe-*) tem o dela em Entrar.jsx,
// porque as duas aparecem fora daqui.
export const CSS_CONFIG = `
/* ---------- a tela ---------- */
@keyframes cf-chega{from{opacity:0;transform:translateY(12px)}}
@keyframes cf-sobe{from{opacity:0;transform:translateY(28px)}}
@keyframes cf-veu{from{opacity:0}}
html[data-tema] .cf-tela{position:fixed;inset:0;z-index:55;background:var(--o-bg);overflow-y:auto;font-family:'Nunito',sans-serif;color:var(--o-ink);
  backdrop-filter:none;-webkit-backdrop-filter:none;animation:cf-chega .36s var(--o-chega)}
html[data-tema] .cf-tela.cf-larga{left:236px}
html[data-tema] .cf-tela ::selection{background:var(--o-lima);color:var(--o-lima-ink)}
html[data-tema] .cf-in{max-width:560px;margin:0 auto;padding:calc(18px + env(safe-area-inset-top)) 16px calc(36px + env(safe-area-inset-bottom))}
html[data-tema] .cf-larga .cf-in{max-width:620px;padding:26px 28px 44px}

/* topo: botão redondo de voltar + título */
html[data-tema] .cf-topo{display:flex;align-items:center;gap:10px;padding:0}
html[data-tema] .cf-topo h1{margin:0;font-size:23px;font-weight:900;letter-spacing:-.02em;line-height:1.15}
html[data-tema] .cf-larga .cf-topo h1{font-size:26px}
html[data-tema] .cf-ib{position:relative;width:40px;height:40px;border-radius:50%;border:none;background:var(--o-branco);color:var(--o-ink);
  display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;flex-shrink:0;transition:transform .14s ease-out}
html[data-tema] .cf-ib::after{content:"";position:absolute;inset:-4px}
html[data-tema] .cf-ib:active{transform:scale(.95)}

/* faixa do backup automático: card de cor suave */
html[data-tema] .cf-status{display:flex;align-items:center;gap:12px;margin-top:14px;padding:14px 16px;border-radius:24px;background:var(--o-ok-f);color:var(--o-ok-t)}
html[data-tema] .cf-status svg{flex-shrink:0}
html[data-tema] .cf-status b{display:block;font-size:14.5px;font-weight:900;color:inherit}
html[data-tema] .cf-status small{display:block;font-size:12px;font-weight:700;line-height:1.3;margin-top:1px;color:inherit}

/* seções: rótulo pequeno + um card com as linhas */
html[data-tema] .cf-grade{display:grid;grid-template-columns:minmax(0,1fr);gap:0 20px}
html[data-tema] .cf-sec{font-size:12.5px;font-weight:800;letter-spacing:0;text-transform:none;color:var(--o-faint);padding:14px 8px 8px}
html[data-tema] .cf-sec::first-letter{text-transform:none}
html[data-tema] .cf-caixa{background:var(--o-sf);border:none;border-radius:24px;padding:2px 0;overflow:hidden}
html[data-tema] .cf-item{position:relative;width:100%;display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 14px;border:none;background:transparent;
  color:var(--o-ink);text-align:left;font-family:inherit}
html[data-tema] .cf-item:not(:last-child)::after{content:"";position:absolute;left:14px;right:14px;bottom:0;height:1px;background:var(--o-trilho)}
html[data-tema] .cf-item-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
html[data-tema] .cf-item b{display:block;font-size:14.5px;font-weight:800;line-height:1.25}
html[data-tema] .cf-item small{display:block;font-size:12px;font-weight:700;line-height:1.3;color:var(--o-faint);margin:0;overflow-wrap:anywhere}
html[data-tema] .cf-item-bt{cursor:pointer;transition:background-color .16s ease-out}
html[data-tema] .cf-item-bt:active{background:color-mix(in srgb, var(--o-ink) 7%, transparent)}
@media (hover:hover){html[data-tema] .cf-item-bt:hover{background:color-mix(in srgb, var(--o-ink) 4%, transparent)}}
html[data-tema] .cf-seta{color:var(--o-faint);flex-shrink:0}

/* quadradinho de cor suave com o ícone (as mesmas tintas dos mockups: fundo + traço) */
html[data-tema] .cf-qd{width:38px;height:38px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
html[data-tema] .cf-qd.ceu{background:#D6E7F6;color:#22608F}
html[data-tema] .cf-qd.lilas{background:#E3DCF6;color:#4E3F9A}
html[data-tema] .cf-qd.pessego{background:#F9E1CE;color:#99501F}
html[data-tema] .cf-qd.manteiga{background:#F5ECBF;color:#735A0C}
html[data-tema] .cf-qd.salvia{background:#E2E7D2;color:#49592A}
html[data-tema] .cf-qd.rosa{background:#FADBE4;color:#A53560}
html[data-tema] .cf-qd.menta{background:#D7EDDC;color:#1D6B46}
html[data-tema] .cf-qd.coral{background:#F8D9D3;color:#9E3B2E}
html[data-tema="escuro"] .cf-qd.ceu{background:#1E3447;color:#A9D0F2}
html[data-tema="escuro"] .cf-qd.lilas{background:#2E2A4D;color:#CFC6F7}
html[data-tema="escuro"] .cf-qd.pessego{background:#40301F;color:#F5C39B}
html[data-tema="escuro"] .cf-qd.manteiga{background:#3B3414;color:#EBD877}
html[data-tema="escuro"] .cf-qd.salvia{background:#2B3422;color:#C6D5A0}
html[data-tema="escuro"] .cf-qd.rosa{background:#432531;color:#F7B0C6}
html[data-tema="escuro"] .cf-qd.menta{background:#1D3A2A;color:#9FE0B6}
html[data-tema="escuro"] .cf-qd.coral{background:#432723;color:#F5B0A6}

/* botão pequeno em pílula ("Baixar", "Sair", "Apagar"); armado = pede o segundo toque */
html[data-tema] .cf-bt-verde, html[data-tema] .cf-bt-perigo{position:relative;height:36px;padding:0 14px;border:none;border-radius:18px;background:var(--o-bg);color:var(--o-ink);
  font:900 13px 'Nunito',sans-serif;white-space:nowrap;flex-shrink:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-shadow:none;
  transition:background-color .2s ease-out,color .2s ease-out,transform .14s ease-out}
html[data-tema] .cf-bt-verde::after, html[data-tema] .cf-bt-perigo::after{content:"";position:absolute;inset:-4px 0}
html[data-tema] .cf-bt-verde:active, html[data-tema] .cf-bt-perigo:active{transform:scale(.96)}
html[data-tema] .cf-bt-verde:disabled, html[data-tema] .cf-bt-perigo:disabled{opacity:.5;cursor:default}
html[data-tema] .cf-bt-perigo.armado{background:var(--o-er-f);color:var(--o-er-t)}
/* celular: o texto comprido do segundo toque quebra em duas linhas, pra não espremer a explicação ao lado */
html[data-tema] .cf-tela:not(.cf-larga) .cf-bt-perigo.armado{white-space:normal;max-width:128px;height:auto;min-height:36px;padding:6px 14px;line-height:1.2;text-align:center}

/* mini pílula de opções: trilho creme, a ativa em pílula escura que desliza */
html[data-tema] .cf-seg{position:relative;display:flex;padding:3px;border-radius:17px;background:var(--o-bg);flex-shrink:0}
html[data-tema] .cf-seg-pil{position:absolute;top:0;left:0;border-radius:14px;background:var(--o-ink);pointer-events:none}
html[data-tema] .cf-seg button{position:relative;z-index:1;height:28px;padding:0 9px;border:none;border-radius:14px;background:transparent;color:var(--o-soft);
  font:800 12px 'Nunito',sans-serif;white-space:nowrap;cursor:pointer;transition:color .2s ease-out}
html[data-tema] .cf-seg button::after{content:"";position:absolute;inset:-8px 0}
html[data-tema] .cf-seg button.on{color:var(--o-bg);font-weight:900;background:transparent}
/* enquanto a pílula deslizante ainda não mediu o lugar dela, a própria opção fica escura (nunca some) */
html[data-tema] .cf-seg:not(.cf-seg-ok) button.on{background:var(--o-ink)}

html[data-tema] .cf-tela :is(.cf-ib,.cf-item-bt,.cf-bt-verde,.cf-bt-perigo,.cf-seg button,.cf-msg button,.cf-modal button):focus-visible{outline:2px solid var(--o-ink);outline-offset:2px}
html[data-tema] .cf-tela .cf-item-bt:focus-visible{outline-offset:-3px;border-radius:20px}

/* mensagem ("Backup baixado…"): fica à vista no pé da tela, sobe de baixo */
html[data-tema] .cf-msg{position:sticky;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2;margin:16px 0 0;padding:12px 10px 12px 18px;border-radius:26px;
  background:var(--o-ink);color:var(--o-bg);font-weight:800;font-size:14px;line-height:1.4;display:flex;gap:10px;align-items:center;justify-content:space-between;
  box-shadow:var(--o-sombra-flut);animation:cf-sobe .45s var(--o-chega)}
html[data-tema] .cf-msg button{width:34px;height:34px;border:none;border-radius:50%;background:color-mix(in srgb, var(--o-bg) 14%, transparent);color:var(--o-bg);
  display:flex;align-items:center;justify-content:center;padding:0;flex-shrink:0;cursor:pointer}
html[data-tema] .cf-tela .cf-msg button:focus-visible{outline-color:var(--o-bg)}

/* rodapé com o porquinho */
html[data-tema] .cf-fim{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;padding:32px 0 8px}
html[data-tema] .cf-fim .oink-logo{font-size:30px;margin-top:6px;color:var(--o-ink)}
html[data-tema] .cf-fim div{font-size:13px;color:var(--o-faint);font-weight:700}
html[data-tema] .cf-fim .cf-credito{font-size:12px;color:var(--o-faint);font-weight:700;margin-top:6px}

/* ---------- janelas ("Exportar uma aba", "Restaurar este backup?") ---------- */
html[data-tema] .cf-modal-fundo{position:fixed;inset:0;z-index:70;display:flex;align-items:flex-end;justify-content:center;padding:12px 12px calc(16px + env(safe-area-inset-bottom));
  background:rgba(21,35,28,.42);animation:cf-veu .28s ease-out}
html[data-tema="escuro"] .cf-modal-fundo{background:rgba(4,8,6,.66)}
html[data-tema] .cf-larga .cf-modal-fundo{align-items:center;padding:24px}
html[data-tema] .cf-modal{width:100%;max-width:440px;max-height:100%;overflow-y:auto;background:var(--o-sf);border:none;border-radius:28px;padding:22px 20px 20px;
  display:flex;flex-direction:column;gap:12px;box-shadow:var(--o-sombra-flut);animation:cf-sobe .5s var(--o-chega)}
html[data-tema] .cf-modal h2{margin:0;font-size:20px;font-weight:900;letter-spacing:-.02em}
html[data-tema] .cf-modal p{margin:0;color:var(--o-soft);font-size:14px;font-weight:700;line-height:1.45;overflow-wrap:anywhere}
html[data-tema] .cf-modal p b{color:var(--o-ink);font-weight:900}
html[data-tema] .cf-modal .cf-linha-bts{display:flex;gap:10px;margin-top:4px}
html[data-tema] .cf-modal .cf-linha-bts button{flex:1;height:50px;border:none;border-radius:25px;font:900 15px 'Nunito',sans-serif;cursor:pointer;transition:transform .14s ease-out}
html[data-tema] .cf-modal .cf-linha-bts button:active:not(:disabled), html[data-tema] .cf-opcoes button:active:not(:disabled){transform:scale(.97)}
html[data-tema] .cf-modal button:disabled{opacity:.5;cursor:default}
html[data-tema] .cf-b-sec{background:var(--o-bg);color:var(--o-ink)}
html[data-tema] .cf-b-pri{background:var(--o-lima);color:var(--o-lima-ink)}
html[data-tema] .cf-b-verm{background:var(--o-ink);color:var(--o-bg)}
html[data-tema] .cf-opcoes{display:flex;flex-direction:column;gap:8px}
html[data-tema] .cf-opcoes button{min-height:52px;border:none;border-radius:26px;background:var(--o-bg);color:var(--o-ink);font:800 14.5px 'Nunito',sans-serif;text-align:left;
  cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 18px;transition:transform .14s ease-out}
html[data-tema] .cf-opcoes button svg{flex-shrink:0;color:var(--o-soft)}

/* ---------- Mac (tela larga): controles um pouco mais baixos; duas colunas quando cabe ---------- */
html[data-tema] .cf-larga .cf-item{min-height:56px;padding:7px 16px}
html[data-tema] .cf-larga .cf-item:not(:last-child)::after{left:16px;right:16px}
html[data-tema] .cf-larga .cf-bt-verde, html[data-tema] .cf-larga .cf-bt-perigo{height:34px;border-radius:17px}
html[data-tema] .cf-larga .cf-modal .cf-linha-bts button{height:44px;border-radius:22px;font-size:14.5px}
html[data-tema] .cf-larga .cf-opcoes button{min-height:46px;border-radius:23px}
@media (min-width:1180px){
  html[data-tema] .cf-larga .cf-in{max-width:1000px}
  html[data-tema] .cf-larga .cf-grade{grid-template-columns:repeat(2,minmax(0,1fr))}
}

@media (prefers-reduced-motion:reduce){
  html[data-tema] .cf-tela, html[data-tema] .cf-modal-fundo, html[data-tema] .cf-modal, html[data-tema] .cf-msg{animation:none}
  html[data-tema] .cf-tela button{transition:none}
}
`;
