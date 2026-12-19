// Oink 2.0 ("Creme"): visual desta área. Carregado DEPOIS do tema (ver Creme.jsx), então ganha das regras antigas.
// Aqui fica só o que precisa vencer alguém:
//  1. o bloco "Refino 2026-11" do tema.jsx, que ainda força tamanhos e raios antigos em .iv-* e .cv-*;
//  2. as peças mc-* (da Minhas contas) quando aparecem dentro da aba Investimentos: janelas, campos, avisos.
// O resto do visual da aba está em src/invest/estilo.jsx e no fim de src/invest/Calculadora.jsx.
// Só aparência e movimento: nada aqui lê nem grava dados.
export const CSS_INVEST = `
/* ---------- a página ---------- */
html[data-tema] .mc-wrap.iv{max-width:1320px;padding:18px 16px 24px;font-weight:700}
html[data-tema] .mc-wrap.iv.mc-larga{padding:26px 32px 28px}
/* Natal (Mac): as luzinhas do cartão não encostam no "Minha carteira" */
html[data-tema][data-epoca="natal"] .mc-wrap.iv.mc-larga .iv-hero{padding-top:32px}

/* ---------- topo ---------- */
html[data-tema] .mc-wrap.iv .iv-topo{display:flex;align-items:center;gap:8px;margin:0 0 12px;min-height:44px}
html[data-tema] .mc-wrap.iv.mc-larga .iv-topo{flex-wrap:wrap;gap:10px 18px;min-height:52px;margin-bottom:18px}
html[data-tema] .mc-wrap.iv .iv-titulo{margin:0;font-size:30px;font-weight:900;letter-spacing:-.025em;line-height:1.1;white-space:nowrap}

/* pílulas de opções: abas de cima, pergunta da calculadora e período do gráfico */
html[data-tema] .mc-wrap.iv .cv-abas{padding:4px;border-radius:22px}
html[data-tema] .mc-wrap.iv .cv-abas button{height:36px;padding:0 4px;border-radius:18px;font:800 13px 'Nunito',sans-serif}
html[data-tema] .mc-wrap.iv .cv-abas .cv-pil,html[data-tema] .mc-wrap.iv .cv-perg .cv-pil{border-radius:999px}
html[data-tema] .mc-wrap.iv.mc-larga .cv-abas{border-radius:24px}
html[data-tema] .mc-wrap.iv.mc-larga .cv-abas button{height:40px;padding:0 14px;border-radius:20px;font-size:14px}
html[data-tema] .mc-wrap.iv .cv-perg{padding:4px;border-radius:23px}
html[data-tema] .mc-wrap.iv .cv-perg button{height:38px;padding:0 2px;border-radius:19px;font:800 12.5px 'Nunito',sans-serif;letter-spacing:-.01em}
html[data-tema] .mc-wrap.iv.mc-larga .cv-perg button{font-size:14px;letter-spacing:0}
html[data-tema] .mc-wrap.iv .cv-abas button.on,html[data-tema] .mc-wrap.iv .cv-perg button.on{font-weight:900}
html[data-tema] .mc-wrap.iv .iv-per{padding:3px;border-radius:17px;background:var(--o-bg)}
html[data-tema] .mc-wrap.iv .iv-per button{height:28px;padding:0 10px;border-radius:14px;font:800 12px 'Nunito',sans-serif}
html[data-tema] .mc-wrap.iv .iv-per button.on{font-weight:900}

/* ---------- carteira ---------- */
html[data-tema] .mc-wrap.iv .iv-card{border-radius:26px}
html[data-tema] .mc-wrap.iv.mc-larga .iv-card{border-radius:28px}
html[data-tema] .mc-wrap.iv.mc-larga .iv-mac{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:20px;align-items:start}
html[data-tema] .mc-wrap.iv.mc-larga .iv-mac-topo,html[data-tema] .mc-wrap.iv.mc-larga .iv-lado{gap:14px}
@media (max-width:1180px){html[data-tema] .mc-wrap.iv.mc-larga .iv-mac{grid-template-columns:minmax(0,1fr) 340px}}
html[data-tema] .mc-wrap.iv .iv-pill{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 12px;border-radius:17px;background:rgba(255,255,255,.1);color:inherit;
  font-size:13px;font-weight:700;white-space:nowrap}
html[data-tema] .mc-wrap.iv .iv-tres span{font-size:12px;font-weight:800;letter-spacing:0;text-transform:none}
html[data-tema] .iv-ic.iv-t-cdi{background:var(--o-ok-f);color:var(--o-ok-t)}
html[data-tema] .iv-ic.iv-t-selic{background:var(--o-av-f);color:var(--o-av-t)}
html[data-tema] .iv-ic.iv-t-ipca{background:var(--iv-rosa-f);color:var(--iv-rosa-t)}
html[data-tema] .mc-wrap.iv .iv-acoes-fim button{height:44px;padding:0 16px;border-radius:22px;font:800 13.5px 'Nunito',sans-serif}
html[data-tema] .mc-wrap.iv .iv-lado .iv-acoes-fim button{height:40px;border-radius:20px}

/* ---------- formulários (peças iv-* que o tema antigo ainda redimensiona no Mac) ---------- */
html[data-tema] .mc-wrap.iv .iv-tipo{padding:12px;border-radius:20px}
html[data-tema] .mc-wrap.iv .iv-modo button{padding:12px 14px;border-radius:20px}
html[data-tema] .mc-wrap.iv .iv-sinal{width:46px;height:46px;border-radius:50%}

/* ---------- calculadora ---------- */
html[data-tema] .mc-wrap.iv .cv-hero{border-radius:30px}
html[data-tema] .mc-wrap.iv.mc-larga .cv-mac{gap:20px}
html[data-tema] .mc-wrap.iv .cv-grupo h3{margin:0 0 2px;font-size:12.5px;font-weight:800;color:var(--o-faint);letter-spacing:0;text-transform:none}
html[data-tema] .mc-wrap.iv .cv-chip{height:40px;padding:0 16px;border-radius:20px;font:800 14px 'Nunito',sans-serif}
html[data-tema] .mc-wrap.iv .cv-chip-meu{padding:0}
html[data-tema] .mc-wrap.iv .cv-chip-nome{padding:0 16px}
html[data-tema] .mc-wrap.iv .cv-chip-meu.on .cv-chip-nome{padding-right:6px}
html[data-tema] .mc-wrap.iv .cv-bt{height:44px;padding:0 18px;border-radius:22px;font:900 14px 'Nunito',sans-serif}
html[data-tema] .mc-wrap.iv .cv-salvar input{min-height:0;height:50px;padding:0 18px;border-radius:25px;font:800 16px 'Nunito',sans-serif}
html[data-tema] .mc-wrap.iv.mc-larga .cv-salvar input{height:46px;border-radius:23px;font-size:15px}

/* ---------- janelas (mc-modal) dentro de Investimentos ---------- */
html[data-tema] .mc-wrap.iv .iv-fundo{background:var(--iv-veu);backdrop-filter:none;-webkit-backdrop-filter:none;animation:iv-veu .3s ease both}
html[data-tema] .mc-wrap.iv .iv-modal{max-width:480px;background:var(--o-sf);border:none;border-radius:34px 34px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));gap:14px;
  box-shadow:var(--o-sombra-flut);backdrop-filter:none;-webkit-backdrop-filter:none;animation:iv-folha .55s var(--o-chega) both}
html[data-tema] .mc-wrap.iv .iv-modal.largo{max-width:520px}
@media (min-width:700px){
  html[data-tema] .mc-wrap.iv .iv-modal{border-radius:30px;padding:22px;animation:iv-janela .45s var(--o-chega) both}
}
@keyframes iv-veu{from{opacity:0}}
@keyframes iv-folha{from{transform:translateY(100%)}}
@keyframes iv-janela{from{opacity:0;transform:translateY(26px)}}
html[data-tema] .mc-wrap.iv .iv-modal .mc-form{gap:14px;background:none;border:none;padding:0}
html[data-tema] .mc-wrap.iv .iv-modal .mc-form-topo{display:flex;align-items:center;justify-content:space-between;gap:10px}
html[data-tema] .mc-wrap.iv .iv-modal .mc-form-tit{font:900 20px/1.2 'Nunito',sans-serif;letter-spacing:-.02em;color:var(--o-ink)}
html[data-tema] .mc-wrap.iv .iv-modal .mc-form-tipo{font-size:12.5px;font-weight:800;color:var(--o-faint);letter-spacing:0;text-transform:none}
html[data-tema] .mc-wrap.iv .iv-modal .mc-campo{display:flex;flex-direction:column;gap:6px;min-width:0}
html[data-tema] .mc-wrap.iv .iv-modal .mc-rot{font-size:12.5px;font-weight:800;color:var(--o-faint);padding-left:4px;letter-spacing:0;text-transform:none}
html[data-tema] .mc-wrap.iv .iv-modal .mc-2col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
html[data-tema] .mc-wrap.iv .iv-modal .mc-inp{width:100%;height:50px;min-height:0;border:none;border-radius:25px;background-color:var(--o-bg);padding:0 18px;font-size:16px;font-weight:800;
  color:var(--o-ink);outline:none;box-shadow:none;transition:box-shadow .15s ease}
html[data-tema] .mc-wrap.iv .iv-modal .mc-inp:focus-visible{box-shadow:0 0 0 2px var(--o-ink)}
html[data-tema] .mc-wrap.iv .iv-modal .mc-inp::placeholder{color:var(--o-faint);font-weight:700}
html[data-tema] .mc-wrap.iv .iv-modal .mc-inp-valor{font-size:17px;font-weight:900}
html[data-tema] .mc-wrap.iv.mc-larga .iv-modal .mc-inp{height:46px;border-radius:23px;font-size:15px}
html[data-tema] .mc-wrap.iv .iv-modal .iv-linha-mov .mc-inp{padding:0 12px;font-size:15px;gap:4px}
html[data-tema] .mc-wrap.iv .iv-modal .iv-caixa .mc-inp{background-color:var(--o-sf)}
html[data-tema] .mc-wrap.iv .iv-modal .iv-caixa .iv-bt-s{background:var(--o-sf)}
html[data-tema] .mc-wrap.iv .iv-modal .mc-erro{background:var(--o-er-f);color:var(--o-er-t);border-radius:18px;padding:12px 16px;font-size:14px;font-weight:800}
html[data-tema] .mc-wrap.iv .iv-modal .mc-cal{background:var(--o-bg);border:none;border-radius:24px;box-shadow:none}
/* a chave "Já tenho esse investimento": caixa creme, trilho claro, ligada em lima */
html[data-tema] .mc-wrap.iv .iv-chave{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:10px 16px;margin:0;border-radius:22px;background:var(--o-bg);
  font-size:15px;font-weight:800;color:var(--o-ink)}
html[data-tema] .mc-wrap.iv .iv-chave small{display:block;font-size:12px;font-weight:700;color:var(--o-faint);margin-top:2px}
html[data-tema] .mc-wrap.iv .iv-chave .mc-chave-trilho{width:48px;height:28px;border-radius:14px;background:var(--o-trilho);flex-shrink:0;transition:background-color .25s ease}
html[data-tema] .mc-wrap.iv .iv-chave .mc-chave-trilho span{left:3px;top:3px;width:22px;height:22px;background:var(--o-branco);transition:transform .3s var(--o-muda),background-color .25s ease}
html[data-tema="escuro"] .mc-wrap.iv .iv-chave .mc-chave-trilho span{background:var(--o-faint)}
html[data-tema] .mc-wrap.iv .iv-chave input:checked + .mc-chave-trilho{background:var(--o-lima)}
html[data-tema] .mc-wrap.iv .iv-chave input:checked + .mc-chave-trilho span{transform:translateX(20px);background:var(--o-lima-ink)}
html[data-tema] .mc-wrap.iv .iv-chave input:focus-visible + .mc-chave-trilho{outline:2px solid var(--o-ink);outline-offset:2px}

/* ---------- a tela de um investimento no celular (mc-tela): chega de lado ---------- */
html[data-tema] .mc-wrap.iv .iv-tela{background:var(--o-bg);animation:iv-tela .45s var(--o-chega) both}
html[data-tema] .mc-wrap.iv .iv-tela .mc-tela-in{max-width:640px;margin:0 auto;padding:18px 16px 40px;gap:12px}
@keyframes iv-tela{from{opacity:0;transform:translateX(26px)}}

/* ---------- avisos que sobem de baixo (o da carteira e o da calculadora, iguais) ---------- */
html[data-tema] .mc-wrap.iv .mc-toast,html[data-tema] .mc-wrap.iv .cv-toast{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:70;
  display:flex;align-items:center;gap:14px;min-height:52px;padding:8px 20px;border:none;border-radius:26px;background:var(--o-ink);color:var(--o-bg);
  font-size:14px;font-weight:800;line-height:1.3;box-shadow:var(--o-sombra-flut);max-width:calc(100vw - 28px);animation:iv-toast .55s var(--o-chega) both}
html[data-tema] .mc-wrap.iv .mc-toast:has(button),html[data-tema] .mc-wrap.iv .cv-toast:has(button){padding-right:8px}
html[data-tema] .mc-wrap.iv .mc-toast button,html[data-tema] .mc-wrap.iv .cv-toast button{height:36px;padding:0 14px;border:none;border-radius:18px;background:var(--o-lima);color:var(--o-lima-ink);
  font:900 13.5px 'Nunito',sans-serif;cursor:pointer;flex-shrink:0}
html[data-tema] .mc-wrap.iv.mc-larga .mc-toast,html[data-tema] .mc-wrap.iv.mc-larga .cv-toast{bottom:28px;left:calc(50% + 118px)}
@keyframes iv-toast{from{opacity:0;transform:translate(-50%,22px)}}

/* ---------- cor do texto dos botões (a Minhas contas manda todo botão herdar a cor do texto; aqui cada um volta a ter a sua) ---------- */
html[data-tema] .mc-wrap.iv .o-cta,html[data-tema] .mc-wrap.iv .iv-bt-p,html[data-tema] .mc-wrap.iv .cv-bt{color:var(--o-lima-ink)}
html[data-tema] .mc-wrap.iv .cv-bt-2,html[data-tema] .mc-wrap.iv .cv-erro button{color:var(--o-bg)}
html[data-tema] .mc-wrap.iv .cv-bt-3,html[data-tema] .mc-wrap.iv .iv-bt-apagar,html[data-tema] .mc-wrap.iv .iv-link,html[data-tema] .mc-wrap.iv .cv-chip-salvar,html[data-tema] .mc-wrap.iv .cv-mais{color:var(--o-soft)}
html[data-tema] .mc-wrap.iv .iv-bt-apagar:hover,html[data-tema] .mc-wrap.iv .iv-bt-perigo{color:var(--o-saiu)}
html[data-tema] .mc-wrap.iv .iv-bt-verm{color:var(--o-er-f)}
html[data-tema] .mc-wrap.iv .iv-tirar,html[data-tema] .mc-wrap.iv .cv-tirar{color:var(--o-faint)}
html[data-tema] .mc-wrap.iv .iv-aviso-taxa .iv-link{color:inherit}
`;
