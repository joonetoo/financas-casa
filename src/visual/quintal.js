// "Quintal": o visual do Oink (aprovado pelo Joel em 24/12/2026 na demonstração clicável). Entra por último, por cima do Creme.
// html:root no começo de cada regra é de propósito: dá o peso que ela precisa pra valer por cima das regras do Creme e das abas.
const N = "html:root";
export const CSS_QUINTAL = `

/* ---------------- cores: o tempo do quintal ---------------- */
${N}{
  --o-sf:#FFFFFF; --o-bg:#F1EDE0; --q-folha:#F9F6EC; --q-barra:#17402F; --q-barra-t:#D5E3D2; --q-mais:#FF9DB1; --q-mais-t:#3A0A1D; --q-pil:#FFFFFF;
  --q-ceu:#DCEBB4; --q-sol:#FBE184; --q-m1:#BBDA96; --q-m2:#8CC47C; --q-chao:#4E9A61; --q-chao2:#3F8653; --q-nuvem:#F6FAE6; --q-cerca:#F6F1DC;
  --q-num:#17402F; --q-tx:#2F4B34; --q-logo:#17402F; --q-falta:#A02F26; --q-parede:#FFF3DC; --q-janela:#BFE0E8; --q-copa2:#6BAF67; --q-copa3:#5BA25D; --q-copa:#2F7D4C; --q-dia:1;
}
${N}[data-tema="escuro"]{
  --o-sf:#1A2820; --o-bg:#0D1611; --q-folha:#111C16; --q-barra:#263A2F; --q-barra-t:#B9C4B6; --q-pil:#1C443A;
  --q-ceu:#10302A; --q-m1:#174338; --q-m2:#1C5643; --q-chao:#23694D; --q-chao2:#1B563F; --q-nuvem:#1C443A; --q-cerca:#4E7A66;
  --q-num:#D6E96A; --q-tx:#DCE8D3; --q-logo:#F1F5EA; --q-falta:#FFB0A6; --q-parede:#D9CDB4; --q-janela:#FFE08A; --q-copa2:#2B7A58; --q-copa3:#256B4D; --q-copa:#2F8F62; --q-dia:0;
}
${N}[data-epoca="natal"]{
  --q-ceu:#1D4A4C; --q-m1:#2C5F60; --q-m2:#A9CCC8; --q-chao:#EAF3F0; --q-chao2:#C3D8D2; --q-nuvem:#2A5A5B; --q-cerca:#8A5A3C;
  --q-num:#E4F08E; --q-tx:#EAF3EA; --q-logo:#F3F7EA; --q-falta:#FFB9B0; --q-janela:#FFE08A; --q-copa2:#2B7A58; --q-copa3:#256B4D; --q-copa:#2F7D4C; --q-dia:0; --q-mais:var(--o-lima); --q-mais-t:var(--o-lima-ink);
}
${N}[data-epoca="natal"][data-tema="escuro"]{--q-ceu:#0E2A2E;--q-m1:#17403F;--q-m2:#4F8482;--q-chao:#A9C7C2;--q-chao2:#86ABA5;--q-nuvem:#17403F;--q-pil:#1C4A4A}
${N}[data-epoca="ano"]{
  --q-ceu:#1D3257; --q-m1:#28486F; --q-m2:#2B6263; --q-chao:#3C8558; --q-chao2:#2F7049; --q-nuvem:#2A4570; --q-cerca:#D9E2E0;
  --q-num:#FFE3A3; --q-tx:#EDF1F4; --q-logo:#F3F7EA; --q-falta:#FFB9B0; --q-janela:#FFE08A; --q-copa2:#2F7A5C; --q-copa3:#286C55; --q-dia:0; --q-mais:var(--o-lima); --q-mais-t:var(--o-lima-ink);
}
${N}[data-epoca="ano"][data-tema="escuro"]{--q-ceu:#101D36;--q-m1:#192F4E;--q-m2:#1C4649;--q-chao:#235B45;--q-chao2:#1B4A38;--q-nuvem:#192F4E;--q-cerca:#5D7D84;--q-pil:#1F3A5C}
${N}[data-epoca="carnaval"]{
  --q-ceu:#C4E7F3; --q-sol:#FFD95A; --q-m1:#B2E0AF; --q-m2:#7FCB86; --q-chao:#45A463; --q-chao2:#368F54; --q-nuvem:#F3FBFF; --q-num:#3B2280; --q-tx:#2B4358; --q-logo:#17402F; --q-mais:var(--o-lima); --q-mais-t:var(--o-lima-ink);
}
${N}[data-epoca="carnaval"][data-tema="escuro"]{--q-ceu:#221B49;--q-m1:#2F2A66;--q-m2:#1F5B55;--q-chao:#23694D;--q-chao2:#1B563F;--q-nuvem:#2F2A66;--q-num:#FFD95A;--q-tx:#ECE8FA;--q-logo:#F3F7EA;--q-pil:#3A3275}
${N}[data-epoca="pascoa"]{
  --q-ceu:#D9EBFA; --q-sol:#FFE8A3; --q-m1:#CDE8B3; --q-m2:#A2D58C; --q-chao:#63B36A; --q-chao2:#4F9E58; --q-nuvem:#FFFFFF; --q-num:#1F4A3A; --q-tx:#36525F; --q-mais:var(--o-lima); --q-mais-t:var(--o-lima-ink);
}
${N}[data-epoca="pascoa"][data-tema="escuro"]{--q-ceu:#13304A;--q-m1:#1B4552;--q-m2:#205C4A;--q-chao:#287553;--q-chao2:#1F6146;--q-nuvem:#1B4552;--q-num:#CFE6FA;--q-tx:#DCE8F0;--q-pil:#1F4762}
/* mês no vermelho: o tempo fecha (as festas mantêm o céu delas) */
${N}:not([data-epoca]) :is(.mc-hero-falta,.q-falta){--q-ceu:#D3D9DF;--q-m1:#B4C6B2;--q-m2:#93B196;--q-chao:#6A9678;--q-chao2:#567F64;--q-nuvem:#F4F6F5;--q-sol:#EDE8CF}
${N}[data-tema="escuro"]:not([data-epoca]) :is(.mc-hero-falta,.q-falta){--q-ceu:#1B262B;--q-m1:#24363A;--q-m2:#274541;--q-chao:#2B5747;--q-chao2:#22483A;--q-nuvem:#33464B}

/* ---------------- o cenário ---------------- */
.q-cena{position:absolute;overflow:hidden;pointer-events:none;z-index:0;left:0;right:0;top:0;transition:height .6s var(--o-chega)}
.q-cena svg{position:absolute;left:0;display:block;overflow:visible}
.q-ceu{position:absolute;inset:0;background:var(--q-ceu);transition:background-color .9s ease}
.q-cena :is(path,circle,ellipse,rect){transition:fill .9s ease,opacity .6s ease}
.q-m1{fill:var(--q-m1)}.q-m2{fill:var(--q-m2)}.q-chao{fill:var(--q-chao)}.q-chao2{fill:var(--q-chao2)}.q-cerca{fill:var(--q-cerca)}.q-copa{fill:var(--q-copa)}.q-copa2{fill:var(--q-copa2)}.q-copa3{fill:var(--q-copa3)}
.q-parede{fill:var(--q-parede)}.q-janela rect{fill:var(--q-janela)}.q-som{fill:rgba(10,36,24,.32)}.q-fumaca{fill:var(--q-nuvem);opacity:0;animation:q-fumaca 4.2s linear infinite}
.q-nuvens{top:0}.q-nuvens path{fill:var(--q-nuvem)}.q-terra{bottom:0}.q-larga .q-nuvens{top:18px}
.q-estrelas{top:0;opacity:calc(1 - var(--q-dia));transition:opacity .9s ease}.q-estrelas circle{fill:#F6EFC9;animation:q-pisca 4s ease-in-out infinite}
.q-astro{position:absolute;bottom:158px;width:0;height:0;translate:0 calc(var(--enc-corte,0px) * -.42)}
.q-larga .q-astro{bottom:180px}
.q-sol,.q-cena .q-lua{position:absolute;left:calc(var(--r) * -1);top:calc(var(--r) * -1);width:calc(var(--r) * 2);height:calc(var(--r) * 2);border-radius:50%;transition:transform 1.1s var(--o-muda),background-color .9s ease}
.q-sol{background:var(--q-sol);transform:translateY(calc((1 - var(--q-dia)) * 330px))}
.q-cena .q-lua{transform:translateY(calc(var(--q-dia) * 330px)) scale(.9)}
.q-lua-c{fill:#F4ECC2}.q-lua-m{fill:#E3D8A6}
.q-faixa .q-astro{bottom:92px;--r:46px!important;left:82%!important}
/* camadas sobem em ritmos diferentes enquanto a lista rola */
.q-l1{translate:0 calc(var(--enc-corte,0px) * -.55)}.q-l2{translate:0 calc(var(--enc-corte,0px) * -.62)}.q-l3{translate:0 calc(var(--enc-corte,0px) * -.7)}
.q-faixa .q-terra{translate:0 34px}.q-faixa.q-larga .q-terra{translate:0 66px}
.q-som{opacity:calc(1 - var(--p,0) * 4)}
.q-vai{animation:q-vai 34s ease-in-out infinite alternate}.q-vai2{animation-duration:46s;animation-direction:alternate-reverse}
.q-pesadas{opacity:0;transform:translateX(90px);transition:transform 1.4s var(--o-chega),opacity .8s ease}.q-falta .q-pesadas{opacity:1;transform:none}
.q-n2{opacity:.82}
.q-flor{transform-box:fill-box;transform-origin:50% 100%;animation:q-nasce .7s var(--o-chega) both,q-balanca 4.6s ease-in-out infinite}
.q-balanca{transform-box:fill-box;transform-origin:50% 100%;animation:q-balanca 6.5s ease-in-out infinite}
.q-bandeira{transform-box:fill-box;transform-origin:50% 0;animation:q-bandeira 2.6s ease-in-out infinite}
.q-luz{animation:q-luz 2.8s ease-in-out infinite}
.q-espia{transform-box:fill-box;animation:q-espia 5.5s var(--o-muda) infinite}
.q-varal{top:0;color:rgba(255,255,255,.55)}html[data-epoca="carnaval"][data-tema="claro"] .q-varal{color:#5B7C8E}
.q-fogos{top:0}.q-fogo{animation:q-fogo 4.2s cubic-bezier(.16,1,.3,1) infinite both}
.q-so-natal,.q-so-pascoa,.q-neve-em{display:none}
html[data-epoca="natal"] :is(.q-so-natal,.q-neve-em){display:inline}html[data-epoca="pascoa"] .q-so-pascoa{display:inline}
html[data-epoca="natal"] .q-flores{display:none}
.q-caindo{position:absolute;inset:0}.q-caindo i{position:absolute;top:-16px;animation:q-cai linear infinite}
.q-neve i{border-radius:50%;background:#F6FAF9}.q-confete i{width:7px;height:7px;animation-name:q-cai-gira}
.q-chuva i{width:2px;height:13px;border-radius:2px;background:#7F95A2;opacity:.6;animation-name:q-chove}html[data-tema="escuro"] .q-chuva i{background:#A9C0C8;opacity:.3}
.q-borda{position:absolute;left:0;right:0;bottom:-1px;height:35px;border-radius:34px 34px 0 0;background:var(--q-folha);z-index:5;transition:background-color .5s ease}
@keyframes q-vai{to{transform:translateX(38px)}}
@keyframes q-pisca{50%{opacity:.25}}
@keyframes q-luz{50%{opacity:.42}}
@keyframes q-nasce{from{transform:scale(0)}}
@keyframes q-balanca{0%,100%{rotate:-2.4deg}50%{rotate:2.4deg}}
@keyframes q-bandeira{0%,100%{transform:skewX(-7deg)}50%{transform:skewX(7deg)}}
@keyframes q-fumaca{0%{opacity:0;transform:translate(0,8px)}20%{opacity:.8}100%{opacity:0;transform:translate(16px,-40px)}}
@keyframes q-espia{0%,34%,100%{transform:translateY(34px)}48%,86%{transform:none}}
@keyframes q-cai{to{transform:translate(var(--dx),440px)}}
@keyframes q-cai-gira{to{transform:translate(var(--dx),440px) rotate(680deg)}}
@keyframes q-chove{to{transform:translate(-30px,440px)}}
@keyframes q-fogo{0%{transform:scale(.05);opacity:0}8%{opacity:1}38%{transform:scale(1);opacity:1}62%,100%{transform:scale(1.08) translateY(9px);opacity:0}}
@keyframes q-chega{from{transform:translateX(110px)}}
@keyframes q-chega-esq{from{transform:translateX(-46px);opacity:0}}
@keyframes q-placa{from{transform:translateY(46px);opacity:0}}

/* ---------------- topo comum ---------------- */
/* tela muito larga: o conteúdo para em 1320 px, no meio (1556 = 1320 + a barra lateral); o quintal vai de ponta a ponta */
${N} .sh-larga{--q-fora:max(0px,(100vw - 1556px) / 2)}
${N} .sh-larga :is(.fc-wrap,.iv)>.q-cena{left:calc(var(--q-fora) * -1);right:calc(var(--q-fora) * -1)}
${N} :is(html,body),${N} body,${N}{background:var(--q-folha)!important}
${N} .sh-conteudo{position:relative;background:var(--q-folha)}
${N} :is(.mc-cab,.fc-header,.iv-cab) .oink-logo{color:var(--q-logo);transition:color .6s ease}
${N} :is(.mc-cab-tit,.fc-brand-name,.iv-cab h1){color:var(--q-num)}
${N} :is(.mc-cab .mc-periodo,.mc-cab>.mc-ib,.mc-cab .mc-fbusca,.fc-header .fc-period-pill,.fc-header .fc-period-add,.fc-header .o-red,.fc-header .fc-tabs,.iv-cab .o-red){background:var(--q-pil)}
${N} .fc-header .fc-period-pill .fc-period-arrow{background:transparent}
${N} .o-aba[data-dir]{animation:none}
${N} .o-aba[data-dir="dir"] :is(.mc-porco3d,.fc-porco-mac){animation:q-chega .75s var(--o-chega)}
${N} .o-aba[data-dir="esq"] :is(.mc-porco3d,.fc-porco-mac){animation:q-chega .75s var(--o-chega)}
${N} .o-aba[data-dir="dir"] :is(.mc-heroi3-txt,.fc-hero-topo,.fc-pessoas){animation:q-chega-esq .55s var(--o-chega)}
${N} .o-aba[data-dir="esq"] :is(.mc-heroi3-txt,.fc-hero-topo,.fc-pessoas){animation:q-chega-esq .55s var(--o-chega)}

/* ---------------- texto no céu ---------------- */
${N} :is(.mc-heroi3,.fc-hero.o-heroi){background:none;color:var(--q-tx);--o-sobre:var(--q-tx);overflow:visible;border-radius:0;transition:color .6s ease}
/* só o desenho recebe o toque; a caixa em volta não cobre os botões */
${N} .pq>svg :is(path,ellipse,circle){pointer-events:visiblePainted;cursor:pointer}
${N} .mc-heroi3.mc-heroi3 .mc-hero-num,${N} .fc-hero .fc-hero-number{color:var(--q-num);transition:color .6s ease}
${N} .mc-heroi3.mc-hero-falta .mc-hero-num{color:var(--q-falta)}
${N} :is(.mc-hero-rs,.mc-hero-cent,.fc-hero-rs,.fc-hero-cent){opacity:1}
${N} .mc-heroi3 .mc-olho{background:none;color:var(--q-tx)}
${N} :is(.mc-hero-topo2 .mc-hero-rot,.fc-hero-eyebrow){font-size:15px;opacity:1}
.q-es{display:flex;flex-direction:column;gap:3px;margin-top:10px;font-size:14px;font-weight:700;white-space:nowrap}
.q-es span{display:flex;align-items:center;gap:6px}.q-es span[title]{pointer-events:auto}
.q-placa{position:absolute;z-index:5;min-width:150px}
.q-placa div{position:relative;box-sizing:border-box;min-height:60px;padding:7px 14px 6px;border-radius:16px;border:3px solid #8A5A3C;background:#FFF6DF;color:#3A2417;display:flex;flex-direction:column;justify-content:center;white-space:nowrap}
.q-placa span{font-size:12.5px;font-weight:700;line-height:1.3}.q-placa b{font-size:18px;font-weight:900;line-height:1.2}
.q-placa>i{position:absolute;top:54px;width:8px;height:40px;border-radius:0 0 4px 4px;background:#8A5A3C}.q-placa>i:nth-child(1){left:22%}.q-placa>i:nth-child(2){right:22%}
${N} .q-placa{animation:q-placa .7s var(--o-chega) .1s backwards}
html[data-epoca="natal"] .q-placa div::before{content:"";position:absolute;left:-4px;right:-4px;top:-9px;height:12px;border-radius:12px 12px 7px 5px;background:#F6FAF9}
html[data-tema="escuro"] .q-placa div{background:#EBDDBE}

/* ---------------- Minhas contas ---------------- */
${N} .mc-pagina{--enc-t:8px;--enc-h1:136px;--enc-gap:-16px;--enc-rot-y:0px;--enc-num-y:2px;--q-lado:16px}
${N} .mc-pagina.mc-larga{--enc-t:94px;--enc-h1:128px;--enc-gap:-12px;--enc-rot-y:-10px;--enc-num-y:-14px;--q-lado:calc(32px + var(--q-fora))}
${N} .mc-pagina .mc-cab{position:relative;z-index:9}
${N} .mc-pagina.mc-larga>.mc-cab{position:sticky;background:none}
${N} .mc-pagina .mc-heroi3{margin-top:10px;padding:10px 4px 0;min-height:290px}
${N} .mc-pagina .q-minhas{left:calc(var(--q-lado) * -1);right:calc(var(--q-lado) * -1);top:-76px;bottom:0}
${N} .mc-pagina .q-borda{left:calc(var(--q-lado) * -1);right:calc(var(--q-lado) * -1)}
${N} .mc-pagina .q-varal{top:64px}
${N} .mc-encolhe[data-encolhendo]{clip-path:inset(-110px calc(var(--q-lado) * -1) var(--enc-corte,0px) calc(var(--q-lado) * -1))}
${N} .mc-encolhe .q-borda{translate:0 calc(var(--enc-corte,0px) * -1)}
${N} .mc-encolhe :is(.q-es,.q-placa){opacity:calc(1 - var(--p) * 3.2);translate:0 calc(var(--p) * -30px)}
${N} .mc-encolhe .q-placa{translate:0 calc(var(--enc-corte,0px) * -.7)}
${N} .mc-encolhe .mc-hero-num{scale:calc(1 - .38 * var(--p))}
${N} .mc-encolhe .mc-hero-rot{scale:calc(1 - .08 * var(--p))}
${N} .mc-pagina .mc-heroi3-txt{max-width:none;width:max-content;pointer-events:none}${N} .mc-heroi3-txt button{pointer-events:auto}
${N} .mc-pagina:not(.mc-larga) .mc-hero-num{margin-top:0}
${N} :is(.mc-pagina,.iv):not(.mc-larga) .mc-hero-int{font-size:56px}
${N} :is(.mc-pagina,.iv):not(.mc-larga) .mc-hero-cent{font-size:28px;margin-bottom:6px}
${N} :is(.mc-pagina,.iv):not(.mc-larga) .mc-hero-rs{font-size:22px;margin-bottom:7px}
${N} :is(.mc-pagina,.iv):not(.mc-larga) .mc-hero-num.longo .mc-hero-int{font-size:46px}
${N} :is(.mc-pagina,.iv):not(.mc-larga) .mc-hero-num.longo .mc-hero-cent{font-size:24px;margin-bottom:5px}
${N} .mc-wrap:not(.mc-larga) .mc-heroi3 .mc-porco3d{right:-14px;bottom:38px;height:198px;width:198px}
${N} .mc-wrap:not(.mc-larga) .q-placa{left:4px;bottom:62px}
/* folha com os filtros e a lista */
${N} .mc-pagina .mc-encolhe ~ .mc-fbar{z-index:8;margin-top:var(--enc-gap)}
${N} .mc-pagina .mc-encolhe ~ .mc-fbar::before{left:calc(var(--q-lado) * -1);right:calc(var(--q-lado) * -1);height:auto;top:calc(var(--enc-gap) * -1 - 1px);bottom:-8px;background:var(--q-folha)}
${N} .mc-pagina.mc-larga .mc-encolhe ~ .mc-fbar::before{right:-10px}
${N} :is(.mc-fpill,.mc-fred:not(.on)){background:var(--o-sf)}
${N} .mc-dia{padding:16px 2px 4px;font-size:13.5px;font-weight:700}${N} .mc-dia span:last-child{font-weight:700}
${N} .mc-dia-card{padding:0 2px;background:none;border-radius:0}
${N} .mc-linha{min-height:64px}
${N} .mc-larga .mc-linha + .mc-linha::before{display:none}
${N} .mc-linha .mc-val-bt{background:none;padding:0 6px}${N} .mc-val-bt .mc-val{font-size:16px;font-weight:800}
${N} .mc-wrap .mc-linha .mc-t{font-size:15.5px}${N} .mc-wrap .mc-linha .mc-s{font-size:13px;font-weight:600}
@media (hover:hover){${N} .mc-linha .mc-val-bt:hover{background:var(--o-bg)}}
/* Mac */
${N} .mc-pagina.mc-larga .mc-heroi-mac{margin-top:0;padding:10px 0 0;min-height:300px}
${N} .mc-pagina.mc-larga .q-minhas{top:-94px;right:auto;width:calc(100vw - 236px)}
${N} .mc-pagina.mc-larga .q-borda{right:auto;width:calc(100vw - 236px)}
${N} .mc-pagina.mc-larga .mc-encolhe[data-encolhendo]{clip-path:inset(-110px calc(-100vw) var(--enc-corte,0px) calc(var(--q-lado) * -1))}
${N} .mc-pagina.mc-larga .q-varal{top:82px}
${N} .mc-larga .mc-heroi3 .mc-hero-num{margin-top:4px}
${N} .mc-larga .mc-heroi3 .mc-hero-int{font-size:76px}${N} .mc-larga .mc-heroi3 .mc-hero-cent{font-size:38px;margin-bottom:9px}${N} .mc-larga .mc-heroi3 .mc-hero-rs{font-size:30px;margin-bottom:11px}
${N} .mc-larga .mc-heroi3 .mc-hero-num.longo .mc-hero-int{font-size:62px}${N} .mc-larga .mc-heroi3 .mc-hero-num.longo .mc-hero-cent{font-size:32px}
@container (max-width:520px){${N} .mc-larga .mc-heroi3 .mc-hero-int{font-size:56px!important}}
${N} .mc-larga .q-es{flex-direction:row;gap:18px;margin-top:14px;font-size:14.5px}
${N} .mc-larga .mc-heroi3 .mc-porco3d{right:0;bottom:40px;width:264px;height:264px}
${N} .mc-larga .q-placa{left:calc(100% + 46px);bottom:76px;min-width:176px}${N} .mc-larga .q-placa b{font-size:21px}${N} .mc-larga .q-placa div{min-height:66px}${N} .mc-larga .q-placa>i{top:60px;height:52px}
${N} .mc-larga .mc-lado{margin-top:290px;top:calc(var(--enc-t) + var(--enc-h1) - 2px);max-height:calc(100vh - var(--enc-t) - var(--enc-h1) - 10px);border-radius:0}
${N} .mc-larga .mc-lado:has(.mc-form-lanc){margin-top:4px;top:var(--enc-t);max-height:calc(100vh - var(--enc-t) - 16px);border-radius:28px}
${N} .mc-lado .mc-form-lanc{box-shadow:var(--o-sombra-flut)}
${N} .mc-onde{background:none;padding:4px 4px 14px 12px;border-radius:0}
${N} .mc-onde-topo h2{font-size:19px}
${N} .mc-onde-cat:not(.resto){grid-template-columns:36px 118px minmax(0,1fr) auto;min-height:48px}
${N} .mc-onde-cat:not(.resto) .mc-ic{grid-row:1}
${N} .mc-onde-cat:not(.resto) .mc-onde-nome{align-self:center;font-size:15px}
${N} .mc-onde-cat:not(.resto) .mc-onde-barra{grid-column:3;grid-row:1;align-self:center;height:16px;background:none;border-radius:8px}
${N} .mc-onde-cat:not(.resto) .mc-onde-barra i{border-radius:8px;background:color-mix(in srgb, var(--cat, #1E8A5E) 90%, #15231C)}
${N} .mc-onde-cat:not(.resto) .mc-onde-val{grid-column:4;align-self:center;font-size:15px;font-weight:800}

/* ---------------- ícones em cor cheia ---------------- */
${N} .o-tile,${N}[data-tema="escuro"] .o-tile{background:color-mix(in srgb, var(--cat) 84%, #15231C);color:#fff}
${N} .iv-tl{background:#1E7A55;color:#fff}${N} .iv-tn-man{background:#9A7415}${N} .iv-tn-ceu{background:#2F74B5}${N} .iv-tn-rosa{background:#B8406D}${N} .iv-tn-lil{background:#6B4FC4}${N} .iv-tn-pes{background:#B85A22}${N} .iv-tn-cinza{background:var(--o-trilho);color:var(--o-soft)}
${N} .cf-tela .cf-qd{color:#fff;background:#1E7A55}${N} .cf-tela .cf-qd.ceu{background:#2F74B5}${N} .cf-tela .cf-qd.lilas{background:#6B4FC4}${N} .cf-tela .cf-qd.pessego{background:#B85A22}${N} .cf-tela .cf-qd.manteiga{background:#9A7415}${N} .cf-tela .cf-qd.salvia{background:#5F7434}${N} .cf-tela .cf-qd.rosa{background:#B8406D}${N} .cf-tela .cf-qd.menta{background:#1E7A55}${N} .cf-tela .cf-qd.coral{background:#B4473A}

/* ---------------- barra de baixo e a lateral ---------------- */
${N} .sh-baixo-abas{background:var(--q-barra)}
${N} .sh-baixo-abas button{color:var(--q-barra-t)}${N} .sh-baixo-abas button.on{color:var(--o-lima-ink)}${N} .sh-baixo-abas .sh-pilula{background:var(--o-lima)}
${N} .sh-mais{background:var(--q-mais);color:var(--q-mais-t)}
${N} .sh-lado{background:var(--o-bg)}
${N} .sh-lado .sh-pilula{background:#17402F}${N}[data-tema="escuro"] .sh-lado .sh-pilula{background:#23694D}${N} .sh-lado button.on{color:#F3F7EA}
${N} .mc-cab .mc-btn-rosa,${N} .fc-header .fc-lancar,${N} .iv-cab .o-cta{background:var(--q-mais);color:var(--q-mais-t)}

/* ---------------- Contas da casa ---------------- */
${N} .fc-wrap{position:relative}
${N} .fc-wrap>:is(.fc-header,.fc-quadro,.fc-data-zone,.fc-danger-zone){position:relative}
${N} .fc-wrap .fc-header{z-index:9}
${N} .fc-hero-eyebrow{font-weight:800}
${N} .fc-hero .fc-div-a{background:#2F8F62}
/* quem paga quanto: também numa placa de madeira */
${N} .fc-hero .fc-pessoas{position:relative;width:max-content;box-sizing:border-box;padding:3px 13px 4px;border:3px solid #8A5A3C;border-radius:16px;background:#FFF6DF;color:#3A2417;--o-sobre:#3A2417;--o-ink:#3A2417}
${N}[data-tema="escuro"] .fc-hero .fc-pessoas{background:#EBDDBE}
${N} .fc-hero .fc-pessoas::before,${N} .fc-hero .fc-pessoas::after{content:"";position:absolute;top:calc(100% + 2px);width:8px;height:70px;background:#8A5A3C}
${N} .fc-hero .fc-pessoas::before{left:20%}${N} .fc-hero .fc-pessoas::after{right:20%}
${N} .fc-hero .fc-pessoas :is(button,b,span):not(.fc-hero-avatar){color:#3A2417}
${N} .fc-hero .fc-amount-btn{background:none}
${N} :is(.fc-orc,.fc-card-mac,.fc-orc-lista,.fc-lanc-lista){background:none;padding-left:2px;padding-right:2px}
${N} .fc-orc-topo h2,${N} .fc-card-topo h2{font-size:19px}
${N} .fc-env-card,${N} .fc-mac-linha,${N} .fc-env-empty{border-top-color:transparent}
${N} .fc-wrap .fc-env-card .fc-env-icon{width:44px;height:44px}
${N} .fc-env-card{min-height:70px}${N} .fc-env-name{font-size:15.5px}
${N} .fc-env-gauge{height:10px;border-radius:10px}
${N} .fc-env-resta .o-etq{height:auto;padding:0;background:none;font-size:14px;font-weight:800}
${N} .fc-fixas-mac .fc-mac-valor{background:none}
@media (max-width:999px){
  /* logo · mês · olho e ajustes na primeira linha; sub-abas e "criar mês" na segunda */
  ${N} .fc-header{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px 8px;align-items:center;padding-top:18px;margin-bottom:0}
  ${N} :is(.fc-topo,.fc-barra,.fc-period){display:contents}
  ${N} .fc-topo-porco{order:1;padding:0 2px}${N} .fc-brand{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  ${N} .fc-period-pill{order:2;height:46px;padding:3px;border-radius:23px;margin:0 2px}${N} .fc-period-pill .fc-period-arrow{width:36px;height:40px}${N} .fc-period-label{padding:0 2px;gap:4px;font-size:15px}
  ${N} .fc-mes-longo{display:none}${N} .fc-mes-curto{display:inline}
  ${N} .fc-topo-acoes{order:3;gap:6px}${N} .fc-wrap .fc-header .o-red{width:44px;height:44px}
  ${N} .fc-tabs{order:4;grid-column:1 / 3}${N} .fc-header .fc-period-add{order:5;justify-self:end;width:46px;height:46px}
  ${N} .fc-mes-menu{top:70px}
  ${N} .fc-hero.fc-hero{min-height:252px;padding:16px 4px 0;margin:0}
  ${N} .fc-hero-resumo.fc-hero-resumo{padding-top:0}
  ${N} .fc-hero .fc-hero-number{font-size:50px}
  ${N} .fc-hero :is(.fc-hero-divide){max-width:172px;height:10px;margin:14px 0 8px}
  ${N} .fc-hero .fc-pessoas{max-width:none;margin-top:10px}${N} .fc-hero .fc-pessoas .fc-amount-btn{height:26px;padding:0}${N} .fc-hero .fc-pes{min-height:26px}${N} .fc-hero-resumo .fc-hero{clip-path:inset(-200px -40px 24px -40px)}${N} .fc-hero .fc-pes-nome{font-size:14px;opacity:1}${N} .fc-hero .fc-hero-chip-value{font-size:15.5px}
  ${N} .fc-hero-topo{max-width:none}
  ${N} .fc-hero .fc-porco-mac{height:172px;width:172px;right:-14px;bottom:38px}
  ${N} .fc-orc-topo{padding-top:2px}
  ${N} .fc-quadro .fc-tab-content:not(.fc-hero-resumo){padding-top:38px}
}
@media (min-width:1000px){
  ${N} .fc-hero-resumo.fc-hero-resumo{margin-top:0!important;grid-template-areas:"hero hero" "orc fixas" "orc ult";column-gap:48px}
  ${N} .fc-hero.fc-hero{min-height:316px;padding:4px 0 0}
  ${N} .fc-hero .fc-hero-number{font-size:74px}
  ${N} .fc-hero > *{--pq:264px}
  ${N} .fc-hero .fc-porco-mac{width:264px;height:264px;right:auto;left:calc(56.5% - 270px);bottom:44px}
  ${N} .fc-hero .fc-hero-divide{max-width:330px}${N} .fc-hero .fc-pessoas{width:330px;max-width:330px;margin-top:14px;padding:4px 6px 4px 12px}${N} .fc-hero-resumo .fc-hero{clip-path:inset(-200px -100vw 33px -100vw)}${N} .fc-hero-resumo :is(.fc-orc,.fc-fixas-mac){margin-top:-26px}${N} .fc-hero-divide{height:12px}
  ${N} .fc-hero .fc-hero-topo{max-width:none}
  ${N} .fc-quadro .fc-tab-content:not(.fc-hero-resumo){padding-top:44px}
  ${N} .fc-hero .fc-hero-avatar{box-shadow:0 0 0 2px var(--q-ceu)}
}

/* ---------------- Investimentos ---------------- */
${N} .mc-wrap.iv{position:relative}
${N} .iv>:is(.iv-cab,.iv-pilha,.iv-cols){position:relative}
${N} .iv .iv-pilha>*{position:relative}
${N} .iv:not(.mc-larga) .mc-heroi3{margin-top:0;padding:8px 4px 0;min-height:282px}
${N} :is(.mc-wrap,.fc-wrap){background:none}
${N} .iv.mc-larga .iv-dir{z-index:6}
${N} .iv .mc-heroi3-txt{max-width:none}
${N} .iv:not(.mc-larga) .mc-heroi3 .mc-porco3d{width:178px;height:178px}
${N} .iv:not(.mc-larga) .mc-hero-num.longo .mc-hero-int{font-size:42px}${N} .iv:not(.mc-larga) .mc-hero-num.longo .mc-hero-cent{font-size:22px}
${N} .iv:not(.mc-larga) .iv-pilha>.iv-bl:not(.iv-pm){padding-top:2px}
${N} .iv.mc-larga .iv-heroi{min-height:306px;padding:10px 0 0;margin:0}
${N} .iv.mc-larga .q-placa{left:calc(100% + 134px)}
${N} .iv .iv-esq{gap:0}${N} .iv.mc-larga .iv-heroi + *{margin-top:-14px}${N} .iv .iv-cols{gap:48px}
${N} .iv .iv-dir:not(:has(.iv-painel,.iv-form,.mc-modal,form)){margin-top:294px}
${N} .iv :is(.iv-esq,.iv-dir,.iv-pilha)>.iv-bl:not(.iv-pm){background:none;padding-left:4px;padding-right:4px}
${N} .iv .iv-sec :is(h2,h3){font-size:19px}
${N} .iv .iv-barra{height:14px}${N} .iv .iv-ml{border-top:none}
${N} .iv .iv-ml:nth-child(2n) .iv-barra i{background:#F2708F}
${N} .iv .iv-seg-visao{background:var(--o-sf)}

/* ---------------- Configurações ---------------- */
${N} .cf-tela.cf-tela{background:var(--q-folha)}
${N} .cf-in{position:relative}
${N} .cf-in>.cf-topo{position:relative;z-index:2;min-height:58px;margin-bottom:50px}${N} .cf-topo h1{color:var(--q-num)}${N} .cf-topo .cf-ib{background:var(--q-pil)}
.cf-tela>.q-cena{height:134px}
${N} .iv-tela.iv-tela{background:var(--q-folha)}

/* ---------------- o que a demonstração não cobria: janela do Mac estreita, celular pequeno e a conta do Antonio ---------------- */
/* Mac: até ~1375 px o porquinho encolhe e sai pro lado, pra nunca ficar em cima do número; dali pra cima, igual ao aprovado */
@supports (width:1cqw){
  ${N} .mc-larga .mc-heroi3 .mc-porco3d{--falta:max(0px,600px - 100cqw);width:max(200px,264px - var(--falta) * .3);height:max(200px,264px - var(--falta) * .3);right:calc(var(--falta) * -.52)}
  ${N} .mc-larga .q-placa{margin-left:calc(max(0px,600px - 100cqw) * .28)}
}
@container (max-width:599px){${N} .mc-larga .mc-heroi3 .q-es{flex-wrap:wrap;gap:3px 18px;max-width:66cqw}}
@container (max-width:520px){${N} .mc-larga .mc-heroi3 .mc-hero-num.longo .mc-hero-int{font-size:46px!important}${N} .mc-larga .mc-heroi3 .mc-hero-num .mc-hero-cent{font-size:28px;margin-bottom:7px}}
@media (min-width:1000px) and (max-width:1375px){
  ${N} .fc-hero .fc-porco-mac{--pqm:max(204px,264px - (1375px - 100vw) * .16);width:var(--pqm);height:var(--pqm);left:max(56.5% - 270px,312px)}
  ${N} .fc-hero .fc-hero-number{font-size:clamp(58px,5.4vw,74px)}
}
@media (max-width:374px){
  ${N} .mc-wrap:not(.mc-larga) .mc-heroi3 .mc-porco3d{width:174px;height:174px}
  ${N} .fc-hero .fc-porco-mac{width:152px;height:152px}${N} .fc-hero .fc-hero-number{font-size:46px}
}
/* Antonio: a Casa é só pra ver e não tem o cartão do total; o recado começa abaixo da curva do quintal */
${N} .fc-quadro .fc-so-ver{margin-top:44px}
${N} .fc-quadro .fc-so-ver ~ .fc-tab-content:not(.fc-hero-resumo){padding-top:6px}

@media (prefers-reduced-motion:reduce){.q-cena *,.q-placa,.q-cena{animation:none!important;transition:none!important}}
`;
