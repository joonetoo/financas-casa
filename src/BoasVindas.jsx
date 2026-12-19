// Boas-vindas ao novo Oink (proposta de dezembro, aprovada pelo Joel em 18/12/2026; quadro, página "Boas-vindas"):
// um tutorialzinho de 5 telas (4 pro Antonio, que não lança na Casa) na primeira abertura depois de atualizar.
// Nesta versão ele é a "Novidades": entra no lugar do cartão (src/Novidades.jsx) e Configurações → Novidades abre ele de novo.
// Só guarda neste aparelho que já foi visto (localStorage "oink-boas-vindas-vista"). Não lê nem grava dado nenhum.
//
// Pra anunciar a próxima versão: troque VERSAO e ITENS em Novidades.jsx, como sempre. Como a VERSAO deixa de ser
// esta (VERSAO_BOAS), o tutorial não aparece mais sozinho e Configurações → Novidades volta a abrir o cartão.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Porquinho from "./visual/Porquinho.jsx";
import { Icone } from "./visual/Icone.jsx";
import { VERSAO, novidadesPendentes, marcarNovidadesVistas } from "./Novidades.jsx";

export const VERSAO_BOAS = "2026-12-19";
export const CHAVE_BOAS = "oink-boas-vindas-vista";
// o tutorial é a Novidades desta versão?
export const tutorialDaVersao = () => VERSAO === VERSAO_BOAS;

// Pendente = é a Novidades desta versão e este aparelho ainda não viu nem o tutorial nem o cartão desta versão.
// Só na prévia (nunca no app publicado): ?boas=1 mostra de novo, sem olhar a marca.
export function boasPendentes() {
  if (import.meta.env.DEV && typeof location !== "undefined" && new URLSearchParams(location.search).get("boas")) return true;
  if (!tutorialDaVersao() || !novidadesPendentes()) return false;
  try {
    return localStorage.getItem(CHAVE_BOAS) !== VERSAO_BOAS;
  } catch (e) {
    return false; // sem acesso ao armazenamento do aparelho: não insiste
  }
}

// fechar, pular ou terminar: não volta mais sozinho (e o cartão de Novidades desta versão também não)
export function marcarBoasVistas() {
  try { localStorage.setItem(CHAVE_BOAS, VERSAO_BOAS); } catch (e) { /* só neste aparelho */ }
  marcarNovidadesVistas();
}

const NOMES = { joel: "Joel", antonio: "Antonio" };
const EXTENSO = { 3: "três", 4: "quatro" };

// Textos aprovados no quadro (TXT_BOAS do gerador). Pro Antonio sai a tela da Casa.
const TELAS = [
  { id: "oi", titulo: "Bem-vindo ao novo Oink", botao: "Ver o que mudou",
    texto: (nome, n) => `Oi, ${nome}. O porquinho ganhou corpo, os ícones são novos e o que você mais faz ficou mais perto do dedo. Mostro o que mudou em ${EXTENSO[n]} telas.` },
  { id: "valor", titulo: "Trocar o valor com um toque", botao: "Próxima",
    texto: () => "Toque no valor da conta e digite o novo. Não precisa mais abrir a conta inteira para isso." },
  { id: "lancar", titulo: "Lançar começa pelo valor", botao: "Próxima", noCel: true,
    texto: () => "O teclado já abre nos números, e as categorias que você mais usa aparecem primeiro." },
  { id: "casa", titulo: "Na Casa, um botão só para lançar", botao: "Próxima", soJoel: true, noCel: true,
    texto: () => "O botão redondo abre o lançamento direto. Editar e apagar ficaram nos três pontinhos de cada linha." },
  { id: "porco", titulo: "O porquinho acompanha o seu mês", botao: "Começar a usar",
    texto: () => "Ele comemora quando sobra e se assusta quando passa do orçamento. No Natal, no Ano novo, no Carnaval e na Páscoa ele entra na festa." },
];

// as telas de cada um, já com o texto pronto (função pura, testada)
export function telasDe(perfil) {
  const lista = TELAS.filter((t) => !t.soJoel || perfil !== "antonio");
  const nome = NOMES[perfil] || "";
  return lista.map((t) => ({ ...t, texto: t.texto(nome, lista.length - 1) }));
}

const semMovimento = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const FOCAVEIS = 'button:not([disabled]),[href],[tabindex]:not([tabindex="-1"])';

/* ---------------- ilustrações: as peças do app (porquinho, ícones, quadradinho da categoria) em miniatura ---------------- */

const Tile = ({ nome, cor, tam = 42 }) => (
  <span className="o-tile" style={{ "--cat": cor, width: tam, height: tam }}><Icone nome={nome} size={Math.round(tam * 0.56)} /></span>
);
const Pago = ({ pago }) => (
  <svg className={"bv-selo" + (pago ? " pago" : "")} viewBox="0 0 28 28" width="28" height="28" fill="none" aria-hidden="true">
    {pago ? <><circle cx="14" cy="14" r="13" /><path d="M8.6 14.4l3.6 3.6 7.2-7.6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></>
      : <circle cx="14" cy="14" r="11.5" strokeWidth="1.6" strokeDasharray="3.2 3.6" strokeLinecap="round" />}
  </svg>
);
const Linha = ({ ic, cor, tit, meta, valor, pago, foco }) => (
  <span className="bv-lin">
    <Tile nome={ic} cor={cor} />
    <span className="bv-nm"><b>{tit}</b><small>{meta}</small></span>
    <span className={"bv-val" + (foco ? " foco" : "")}>{valor}</span>
    <Pago pago={pago} />
  </span>
);

function Ilustracao({ id }) {
  if (id === "oi") {
    return (
      <>
        <span className="bv-bola" style={{ left: 45, top: 78, width: 300, height: 300 }} />
        <span className="bv-chao" style={{ left: 112, bottom: 22 }} />
        <Porquinho tam={356} humor="feliz" className="bv-pq bv-pq-oi" />
      </>
    );
  }
  if (id === "valor") {
    return (
      <>
        <span className="bv-cartao" style={{ top: 112 }}>
          <Linha ic="square-academic-cap" cor="#3D4BB0" tit="Curso de inglês" meta="Educação · todo mês" valor="−265,00" />
          <Linha ic="tv" cor="#6E4FC8" tit="Internet" meta="Assinaturas · todo mês" valor="−130,00" pago foco />
          <Linha ic="cart-large-2" cor="#E0733F" tit="Mercado da semana" meta="Mercado" valor="−212,40" pago />
        </span>
        <span className="bv-toque" style={{ left: 262, top: 222 }} />
      </>
    );
  }
  if (id === "lancar") {
    const cats = [["chef-hat", "#D6457A", "Alimentação"], ["cart-large-2", "#E0733F", "Mercado"], ["wheel", "#C8413B", "Carro"], ["home-smile", "#3F86D6", "Casa"]];
    return (
      <span className="bv-cartao bv-lancar" style={{ top: 96 }}>
        <small className="bv-rot-c">Novo lançamento</small>
        <span className="bv-grande"><small>R$</small><b>48</b><span>,90</span></span>
        <small className="bv-rot">As que você mais usa</small>
        <span className="bv-cats">
          {cats.map(([ic, cor, nm]) => <span key={nm}><Tile nome={ic} cor={cor} tam={46} />{nm}</span>)}
        </span>
      </span>
    );
  }
  if (id === "casa") {
    return (
      <>
        <span className="bv-cartao" style={{ top: 96 }}>
          <span className="bv-orc">
            <Tile nome="cart-large-2" cor="#E0733F" />
            <span className="bv-nm">
              <span className="bv-orc-l"><b>Mercado</b><em>resta 357,90</em></span>
              <span className="bv-barra"><i style={{ width: "70%" }} /></span>
              <small>842,10 de 1.200,00</small>
            </span>
          </span>
          <span className="bv-lin">
            <Tile nome="cart-large-2" cor="#E0733F" />
            <span className="bv-nm"><b>Compra do mês</b><small>Mercado</small></span>
            <span className="bv-val sem">−184,30</span>
            <span className="bv-tres"><Icone nome="menu-dots" size={20} /></span>
          </span>
        </span>
        <span className="bv-mais"><Icone nome="mais" size={28} /></span>
      </>
    );
  }
  const um = (humor, rot, x, lado) => (
    <React.Fragment key={humor}>
      <span className="bv-bola" style={{ left: x + 22, top: 118, width: 150, height: 150 }} />
      <Porquinho tam={214} humor={humor} className={"bv-pq bv-pq-" + lado} />
      <span className="bv-rot-pq" style={{ left: x }}>{rot}</span>
    </React.Fragment>
  );
  return <>{um("feliz", "quando sobra", 4, "a")}{um("susto", "quando passa", 192, "b")}</>;
}

/* ---------------- o tutorial ---------------- */

export default function BoasVindas({ perfil, onFechar }) {
  const telas = telasDe(perfil);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState("");
  const [saindo, setSaindo] = useState(false);
  const caixa = useRef(null);
  const arte = useRef(null);
  const principal = useRef(null);
  const toque = useRef(null);
  const tela = telas[i];
  const ultima = i === telas.length - 1;

  const ir = (n) => {
    if (n < 0 || n >= telas.length || n === i) return;
    setDir(n > i ? "dir" : "esq");
    setI(n);
    if (n === 0) principal.current?.focus(); // o "Voltar" some na primeira tela: o foco não pode sumir junto
  };
  // pular, terminar, Esc ou "ver a lista": marca como visto na hora e sai
  const fechar = (verLista = false) => {
    if (saindo) return;
    marcarBoasVistas();
    if (semMovimento()) { onFechar(verLista); return; }
    setSaindo(true);
    setTimeout(() => onFechar(verLista), 220);
  };
  const fecharRef = useRef(fechar);
  fecharRef.current = fechar;
  const irRef = useRef(ir);
  irRef.current = ir;
  const iRef = useRef(i);
  iRef.current = i;

  // foco: entra no botão principal, fica preso aqui dentro e volta pra onde estava ao fechar
  useEffect(() => {
    const antes = document.activeElement;
    principal.current?.focus();
    const tecla = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fecharRef.current(false); return; }
      if (e.key === "ArrowRight") { e.stopPropagation(); irRef.current(iRef.current + 1); return; }
      if (e.key === "ArrowLeft") { e.stopPropagation(); irRef.current(iRef.current - 1); return; }
      if (e.key !== "Tab" || !caixa.current) return;
      const f = [...caixa.current.querySelectorAll(FOCAVEIS)];
      if (!f.length) return;
      const prim = f[0], ult = f[f.length - 1];
      if (!caixa.current.contains(document.activeElement)) { e.preventDefault(); prim.focus(); }
      else if (e.shiftKey && document.activeElement === prim) { e.preventDefault(); ult.focus(); }
      else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); prim.focus(); }
    };
    // na captura: Configurações (que pode estar aberta atrás) não recebe o Esc nem as setas
    window.addEventListener("keydown", tecla, true);
    return () => {
      window.removeEventListener("keydown", tecla, true);
      if (antes && antes.isConnected && antes.focus) antes.focus();
    };
  }, []);

  // a ilustração foi desenhada em 390×408: encolhe pra caber no espaço verde (celular pequeno, janela do Mac)
  useLayoutEffect(() => {
    const el = arte.current;
    if (!el) return undefined;
    const medir = () => {
      const w = el.clientWidth, h = el.clientHeight - (parseFloat(getComputedStyle(el).paddingTop) || 0);
      if (w && h) el.style.setProperty("--k", String(Math.min(1.05, w / 390, h / 408)));
    };
    medir();
    window.addEventListener("resize", medir);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(medir) : null;
    ro?.observe(el);
    return () => { window.removeEventListener("resize", medir); ro?.disconnect(); };
  }, []);

  // arrastar pro lado no celular troca de tela (só quando o gesto é claramente de lado: a rolagem continua normal)
  const inicioToque = (e) => { const t = e.touches[0]; toque.current = { x: t.clientX, y: t.clientY }; };
  const fimToque = (e) => {
    const a = toque.current;
    toque.current = null;
    const t = e.changedTouches[0];
    if (!a || !t) return;
    const dx = t.clientX - a.x, dy = t.clientY - a.y;
    if (Math.abs(dx) > 56 && Math.abs(dx) > 1.6 * Math.abs(dy)) ir(i + (dx < 0 ? 1 : -1));
  };

  return (
    <div className={"bv" + (saindo ? " sai" : "")} onTouchStart={inicioToque} onTouchEnd={fimToque}>
      <style>{CSS_BV}</style>
      <div className="bv-veu" aria-hidden="true" />
      <div className="bv-folha" ref={caixa} role="dialog" aria-modal="true" aria-labelledby="bv-tit" aria-describedby="bv-txt">
        <div className="bv-arte" ref={arte}>
          <div className="bv-palco" key={tela.id} data-dir={dir} aria-hidden="true"><Ilustracao id={tela.id} /></div>
          {i > 0 && (
            <button type="button" className="bv-voltar" aria-label="Voltar" onClick={() => ir(i - 1)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
          )}
        </div>
        <div className="bv-corpo">
          <div className="bv-passo" key={tela.id} data-dir={dir} aria-live="polite">
            <div className="bv-bolinhas">
              <span aria-hidden="true">{telas.map((t, n) => <i key={t.id} className={n === i ? "on" : ""} />)}</span>
              <small>{i + 1} de {telas.length}{tela.noCel && <span className="bv-nocel"> · no celular</span>}</small>
            </div>
            <h2 id="bv-tit">{tela.titulo}</h2>
            <p id="bv-txt">{tela.texto}</p>
          </div>
          <div className="bv-pe">
            <button type="button" ref={principal} className="o-cta bv-ok" onClick={() => (ultima ? fechar(false) : ir(i + 1))}>{tela.botao}</button>
            {ultima ? (
              <>
                <button type="button" className="bv-sec" onClick={() => fechar(true)}>Ver a lista do que mudou</button>
                <small className="bv-rever">Para rever depois: Configurações, Novidades.</small>
              </>
            ) : (
              <button type="button" className="bv-sec" onClick={() => fechar(false)}>Pular</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Celular: folha em tela cheia (área verde em cima, texto e botões embaixo), como no quadro.
// Mac (e telas largas): janela no centro, verde à esquerda, com o fundo escurecido (boas-mac do quadro).
const CSS_BV = `
.bv{position:fixed;inset:0;z-index:92;font-family:'Nunito',sans-serif;color:var(--o-ink);display:flex;align-items:center;justify-content:center;
  animation:bv-fade .3s ease;transition:opacity .22s var(--o-sai)}
.bv.sai{opacity:0}
.bv-veu{position:absolute;inset:0;background:rgba(21,35,28,.42)}
html[data-tema="escuro"] .bv-veu{background:rgba(4,8,6,.66)}
.bv-folha{position:relative;box-sizing:border-box;width:100%;height:100%;overflow-y:auto;overscroll-behavior:contain;background:var(--o-bg);
  display:flex;flex-direction:column;animation:bv-entra .5s var(--o-chega)}
.bv-arte{position:relative;flex-shrink:0;box-sizing:border-box;overflow:hidden;background:var(--o-heroi);color:var(--o-sobre);border-radius:0 0 44px 44px;
  padding-top:env(safe-area-inset-top);height:calc(max(220px, min(408px, 100dvh - 400px)) + env(safe-area-inset-top))}
.bv-palco{position:absolute;left:50%;bottom:0;width:390px;height:408px;margin-left:-195px;transform-origin:50% 100%;transform:scale(var(--k,1))}
.bv-palco[data-dir="dir"]{animation:bv-vem-dir .45s var(--o-chega)}
.bv-palco[data-dir="esq"]{animation:bv-vem-esq .45s var(--o-chega)}
.bv-palco > *{position:absolute}
.bv-bola{border-radius:50%;background:var(--o-heroi2)}
.bv-chao{width:170px;height:22px;border-radius:50%;background:rgba(0,0,0,.28);filter:blur(7px)}
.bv-pq{position:absolute}
.bv-pq-oi{left:20px;top:52px}
.bv-pq-a{left:-6px;top:66px}
.bv-pq-b{left:182px;top:66px}
.bv-rot-pq{top:306px;width:194px;text-align:center;font-size:13.5px;font-weight:900;color:var(--o-sobre)}
.bv-cartao{left:24px;right:24px;box-sizing:border-box;padding:8px 16px;border-radius:28px;background:var(--o-sf);color:var(--o-ink);display:flex;flex-direction:column}
.bv-lin{display:flex;align-items:center;gap:11px;min-height:62px;padding:8px 0;box-sizing:border-box;border-bottom:1px solid var(--o-trilho)}
.bv-lin:last-child{border-bottom:none}
.bv-nm{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.bv-nm b{font-size:14.5px;font-weight:800;line-height:1.22}
.bv-nm small{font-size:12px;font-weight:700;color:var(--o-faint)}
.bv-val{height:38px;padding:0 10px;border-radius:13px;background:var(--o-bg);font-size:14.5px;font-weight:900;white-space:nowrap;display:flex;align-items:center;
  font-variant-numeric:tabular-nums}
.bv-val.foco{box-shadow:0 0 0 2px var(--o-ink)}
.bv-val.sem{background:none;padding:0}
.bv-selo{flex-shrink:0}
.bv-selo circle{stroke:var(--o-faint)}
.bv-selo.pago circle{fill:var(--o-lima);stroke:none}
.bv-selo.pago path{stroke:var(--o-lima-ink)}
.bv-toque{width:46px;height:46px;border-radius:50%;box-sizing:border-box;border:2px solid var(--o-lima);background:color-mix(in srgb, var(--o-lima) 34%, transparent)}
.bv-toque::after{content:"";position:absolute;left:13px;top:13px;width:16px;height:16px;border-radius:50%;background:var(--o-lima)}
.bv-lancar{padding:8px 16px 12px}
.bv-rot-c{display:block;padding-top:8px;font-size:13px;font-weight:800;color:var(--o-soft);text-align:center}
.bv-grande{display:flex;justify-content:center;align-items:baseline;gap:4px;padding:6px 0 10px;border-bottom:3px solid var(--o-lima);font-variant-numeric:tabular-nums}
.bv-grande small{font-size:19px;font-weight:900;color:var(--o-soft)}
.bv-grande b{font-size:44px;font-weight:900;letter-spacing:-.03em;line-height:1}
.bv-grande span{font-size:22px;font-weight:900;color:var(--o-soft);margin-left:-3px}
.bv-rot{display:block;padding:10px 6px 6px;font-size:12px;font-weight:800;color:var(--o-faint)}
.bv-cats{display:flex;justify-content:space-between;padding:4px 6px 8px}
.bv-cats > span{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;font-weight:800}
.bv-orc{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--o-trilho)}
.bv-orc .bv-nm{gap:6px}
.bv-orc-l{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.bv-orc-l em{font-style:normal;font-size:13px;font-weight:900;color:var(--o-entrou)}
.bv-barra{display:block;height:8px;border-radius:4px;background:var(--o-trilho);overflow:hidden}
.bv-barra i{display:block;height:100%;border-radius:4px;background:var(--o-entrou)}
.bv-tres{width:36px;height:36px;border-radius:50%;background:var(--o-bg);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.bv-mais{right:34px;top:300px;width:68px;height:68px;border-radius:50%;background:var(--o-lima);color:var(--o-lima-ink);display:flex;align-items:center;justify-content:center}
.bv-voltar{position:absolute;left:14px;top:calc(14px + env(safe-area-inset-top));z-index:2;width:44px;height:44px;border-radius:50%;border:none;padding:0;cursor:pointer;
  background:color-mix(in srgb, var(--o-sobre) 16%, transparent);color:var(--o-sobre);display:flex;align-items:center;justify-content:center;transition:background .2s ease}
.bv-voltar:hover{background:color-mix(in srgb, var(--o-sobre) 26%, transparent)}
.bv-corpo{flex:1;display:flex;flex-direction:column;min-height:0}
.bv-passo{padding:26px 24px 0;display:flex;flex-direction:column;gap:12px}
.bv-passo[data-dir="dir"]{animation:bv-vem-dir .45s var(--o-chega)}
.bv-passo[data-dir="esq"]{animation:bv-vem-esq .45s var(--o-chega)}
.bv-bolinhas{display:flex;align-items:center;gap:12px}
.bv-bolinhas > span{display:flex;gap:6px}
.bv-bolinhas i{display:block;width:8px;height:8px;border-radius:4px;background:var(--o-trilho);transition:width .44s var(--o-muda),background .3s ease}
.bv-bolinhas i.on{width:24px;background:var(--o-ink)}
.bv-bolinhas small{font-size:12.5px;font-weight:800;color:var(--o-faint)}
.bv-passo h2{margin:4px 0 0;font-size:27px;font-weight:900;letter-spacing:-.02em;line-height:1.14;text-wrap:balance}
.bv-passo p{margin:0;font-size:16px;font-weight:700;line-height:1.45;color:var(--o-soft);max-width:34em}
.bv-pe{margin-top:auto;padding:20px 24px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:stretch;gap:4px}
.bv-ok{height:56px;width:100%}
.bv-ok:focus-visible,.bv-sec:focus-visible,.bv-voltar:focus-visible{outline:2px solid var(--o-ink);outline-offset:3px}
.bv-voltar:focus-visible{outline-color:var(--o-sobre)}
.bv-sec{height:44px;border:none;background:none;color:var(--o-soft);font:800 14.5px 'Nunito',sans-serif;cursor:pointer;border-radius:22px;padding:0 14px}
.bv-sec:hover{color:var(--o-ink)}
.bv-rever{font-size:12.5px;font-weight:700;color:var(--o-faint);text-align:center}
@media (min-width:760px) and (min-height:560px){
  .bv-folha{width:min(860px, calc(100vw - 48px));height:min(540px, calc(100dvh - 48px));border-radius:36px;overflow:hidden;flex-direction:row;background:var(--o-sf);
    box-shadow:0 30px 80px rgba(10,30,20,.28)}
  .bv-arte{width:46.5%;height:auto;border-radius:0;padding-top:0}
  .bv-palco{bottom:auto;top:50%;margin-top:-204px;transform-origin:50% 50%}
  .bv-voltar{left:18px;top:18px}
  .bv-corpo{overflow-y:auto}
  .bv-passo{padding:44px 44px 0;gap:14px}
  .bv-passo h2{margin-top:10px;font-size:34px;line-height:1.1}
  .bv-passo p{font-size:17px;line-height:1.5}
  .bv-pe{flex-direction:row;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:24px 44px 36px}
  .bv-ok{width:auto;height:54px;min-width:190px}
  .bv-rever{flex-basis:100%;text-align:left}
}
@keyframes bv-fade{from{opacity:0}}
@keyframes bv-entra{from{opacity:0;transform:translateY(18px)}}
@keyframes bv-vem-dir{from{opacity:0;translate:26px 0}}
@keyframes bv-vem-esq{from{opacity:0;translate:-26px 0}}
/* no Mac, as telas que mostram o jeito do celular dizem isso (lá o lançar continua no formulário de sempre e não há botão redondo) */
.bv-nocel{display:none}
@media (min-width:1000px){ .bv-nocel{display:inline} }
@media (prefers-reduced-motion:reduce){
  .bv,.bv-folha,.bv-palco,.bv-passo{animation:none!important}
  .bv,.bv-bolinhas i{transition:none}
}
`;
