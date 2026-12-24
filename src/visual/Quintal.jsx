// O quintal do Oink: o cenário que toma o lugar do cartão verde. Só aparência.
// O chão fica preso na base (a altura pode mudar à vontade) e cada camada sobe num ritmo quando a lista rola.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useEpocaAtual } from "../festas/Epoca.jsx";

const LARGURA = 1320; // a largura máxima do conteúdo no Mac (.mc-wrap e .fc-wrap)
const H = 300; // altura do desenho do chão, contada da base
const morro = (w, y, pts) => {
  const p = pts.map(([a, b]) => [a * w, y + b]);
  let d = `M0 ${H + 60}L${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length; i++) { const m = (p[i - 1][0] + p[i][0]) / 2; d += `C${m} ${p[i - 1][1]} ${m} ${p[i][1]} ${p[i][0]} ${p[i][1]}`; }
  return d + `L${w} ${H + 60}Z`;
};
const azar = (n) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };

const Tufo = ({ x, y, s = 1 }) => <path className="q-chao2" transform={`translate(${x} ${y}) scale(${s})`} d="M-7 0C-7 -6 -9 -9 -11 -11 -6 -10 -3 -7 -2 -3 -2 -9 0 -13 2 -15 3 -10 3 -6 2 -3 4 -7 7 -9 11 -10 8 -7 7 -4 7 0Z" />;
const Flor = ({ x, y, cor = "#FF9DB1", s = 1, i = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><g className="q-flor" style={{ animationDelay: `${i * 90}ms, ${i * -700}ms` }}>
    <path d="M0 0V-15M0 -4C-5 -4 -7 -7 -8 -9M0 -6C4 -6 6 -9 7 -10" stroke="#2C6B41" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <g transform="translate(0 -18)">{[[0, -4.6], [4.4, -1.4], [2.7, 3.7], [-2.7, 3.7], [-4.4, -1.4]].map(([a, b], k) => <circle key={k} cx={a} cy={b} r="3.6" fill={cor} />)}<circle r="2.8" fill="#FFD25E" /></g>
  </g></g>
);
const Arvore = ({ x, y, s = 1, moedas, cls = "q-copa" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-6 4C-4 -14 -5 -28 -4 -44H5C5 -28 5 -14 8 4Z" fill="#8A5A3C" />
    <g className="q-balanca"><path className={cls} d="M-6 -36C-34 -34 -46 -52 -36 -70 -40 -92 -18 -108 0 -102 20 -114 44 -96 38 -74 48 -54 32 -34 6 -37Z" />
      <path className="q-neve-em" d="M-37 -72C-38 -92 -18 -108 0 -102 20 -114 42 -98 38 -78 26 -88 16 -78 6 -84 -8 -90 -22 -76 -37 -72Z" fill="#F4FAF8" />
      {moedas && [[-20, -76], [16, -90], [23, -60], [-6, -55]].map(([a, b], k) => <g key={k}><circle cx={a} cy={b} r="8" fill="#FFC53A" stroke="#B2700C" strokeWidth="2.4" /><path d={`M${a - 2.6} ${b - 3}a4 4 0 0 1 4 -1`} stroke="#FFF1C2" strokeWidth="2" strokeLinecap="round" fill="none" /></g>)}</g>
  </g>
);
const Pinheiro = ({ x, y, s = 1 }) => (
  <g className="q-so-natal" transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-5 2V-14H5V2Z" fill="#7A4C31" />
    <path d="M0 -112 22 -74H12L32 -42H19L42 -8H-42L-19 -42H-32L-12 -74H-22Z" fill="#1F6B4C" strokeLinejoin="round" stroke="#1F6B4C" strokeWidth="6" />
    <path d="M-22 -74C-12 -68 10 -68 22 -74M-32 -42C-14 -34 14 -34 32 -42M-42 -8C-20 0 20 0 42 -8" stroke="#F4FAF8" strokeWidth="7" strokeLinecap="round" fill="none" />
    {[[-8, -84, "#FF8BA5"], [9, -60, "#CFE35A"], [-14, -54, "#FFD25E"], [16, -26, "#FF8BA5"], [-20, -22, "#CFE35A"], [0, -30, "#F0675B"]].map(([a, b, c], k) => <circle key={k} className="q-luz" style={{ animationDelay: `${k * -0.6}s` }} cx={a} cy={b} r="4.4" fill={c} />)}
    <path d="M0 -132 4 -121 15 -120 6.5 -113 9.5 -102 0 -108 -9.5 -102 -6.5 -113 -15 -120 -4 -121Z" fill="#FFD25E" />
  </g>
);
const Presente = ({ x, y, c, f, s = 1 }) => <g className="q-so-natal" transform={`translate(${x} ${y}) scale(${s})`}><rect x="-13" y="-20" width="26" height="20" rx="4" fill={c} /><path d="M0 -20V0M-13 -12H13" stroke={f} strokeWidth="4" /><path d="M0 -21C-4 -30 -13 -28 -10 -22ZM0 -21C4 -30 13 -28 10 -22Z" fill={f} /></g>;
const Ovo = ({ x, y, c, g = 0, s = 1 }) => <g className="q-so-pascoa" transform={`translate(${x} ${y}) rotate(${g}) scale(${s})`}><path d="M0 -13C6 -13 9 -4 9 1 9 7 5 10 0 10S-9 7 -9 1C-9 -4 -6 -13 0 -13Z" fill={c} /><path d="M-8.5 0l4.2 -4 4.3 4 4.3 -4 4.2 4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="0" cy="5.5" r="1.5" fill="#fff" /></g>;
const Coelho = ({ x, y, s = 1 }) => (
  <g className="q-so-pascoa" transform={`translate(${x} ${y}) scale(${s})`}><g className="q-espia">
    <path d="M-9 -20C-14 -40 -10 -52 -5 -51 0 -50 0 -34 -1 -22ZM7 -20C6 -38 12 -50 17 -47 21 -44 15 -28 12 -18Z" fill="#FBF6EA" /><path d="M-7 -25C-9 -38 -7 -46 -5 -45 -3 -44 -3 -33 -4 -25ZM9 -23C9 -35 13 -43 15 -41 16 -38 13 -28 11 -21Z" fill="#F7B0C6" />
    <ellipse cx="2" cy="-9" rx="17" ry="15" fill="#FBF6EA" /><circle cx="-4" cy="-11" r="2.3" fill="#3A2417" /><circle cx="9" cy="-11" r="2.3" fill="#3A2417" /><path d="M0 -6H5L2.5 -3.5Z" fill="#F2708F" /></g></g>
);
const cerca = (x0, x1, y) => { let o = `M${x0} ${y - 24}H${x1}v4.5H${x0}ZM${x0} ${y - 13}H${x1}v4.5H${x0}Z`; for (let x = x0 + 8; x < x1 - 4; x += 22) o += `M${x - 5} ${y}V${y - 28}L${x} ${y - 34}L${x + 5} ${y - 28}V${y}Z`; return o; };
const Casinha = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M34 -70V-112H50V-66Z" fill="#C2566F" />
    {[0, 1, 2].map((k) => <circle key={k} className="q-fumaca" style={{ animationDelay: `${k * -1.4}s` }} cx="42" cy="-118" r="6" />)}
    <path d="M-60 0V-62H60V0Z" className="q-parede" />
    <path d="M-74 -56 -6 -108C-2 -111 2 -111 6 -108L74 -56C78 -52 75 -48 70 -48H-70C-75 -48 -78 -52 -74 -56Z" fill="#E67C93" />
    <path className="q-neve-em" d="M-76 -53 -6 -108C-2 -111 2 -111 6 -108L76 -53C70 -46 62 -56 54 -52 46 -48 40 -60 30 -58 18 -56 14 -74 0 -74S-20 -56 -32 -58C-42 -60 -46 -48 -56 -52 -64 -56 -70 -46 -76 -53Z" fill="#F4FAF8" />
    <path d="M-14 0V-28C-14 -38 14 -38 14 -28V0Z" fill="#23694D" /><circle cx="8" cy="-14" r="2.2" fill="#FFD25E" />
    <g className="q-janela"><rect x="-46" y="-36" width="21" height="20" rx="5" /><rect x="26" y="-36" width="21" height="20" rx="5" /></g>
  </g>
);
const Lua = () => <g><circle r="1" className="q-lua-c" /><g className="q-lua-m"><circle cx="-.3" cy="-.24" r=".17" /><circle cx=".3" cy=".12" r=".24" /><circle cx="-.2" cy=".42" r=".12" /><circle cx=".36" cy="-.42" r=".1" /></g></g>;
const NUVEM = "M10 30C2 30 -2 25 -2 20 -2 14 3 10 9 11 11 3 19 -1 27 1 34 2 38 7 39 12 47 10 55 15 55 22 55 27 51 30 46 30Z";

/* varal no alto: lâmpadas no Natal, bandeirinhas no Carnaval */
function Varal({ w, tipo }) {
  const n = Math.max(4, Math.round(w / 92)), p = w / n, cs = tipo === "natal" ? ["#CFE35A", "#FF8BA5", "#FFF1CF", "#F0675B"] : ["#F4C430", "#E8478B", "#3DB6E3", "#7C4DDB", "#46C08A"];
  let d = "M0 2"; const o = []; let k = 0;
  for (let i = 0; i < n; i++) {
    d += `Q${(i + .5) * p} 17 ${(i + 1) * p} 2`;
    for (const t of tipo === "natal" ? [.2, .5, .8] : [.14, .38, .62, .86]) { const x = (i + t) * p, y = 2 + 30 * t * (1 - t), c = cs[k % cs.length];
      o.push(tipo === "natal" ? <g key={k}><circle cx={x} cy={y + 7} r="10" fill={c} opacity=".28" /><ellipse className="q-luz" style={{ animationDelay: `${k * -.47}s` }} cx={x} cy={y + 7} rx="3.7" ry="5.2" fill={c} /></g>
        : <path key={k} className="q-bandeira" style={{ animationDelay: `${k * -.31}s` }} d={`M${x - 7} ${y}H${x + 7}L${x} ${y + 15}Z`} fill={c} />); k++; }
  }
  return <svg className="q-varal" width={w} height="40" viewBox={`0 0 ${w} 40`}><path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" />{o}</svg>;
}
/* o que cai do céu: neve, confete, garoa */
function Caindo({ tipo, w }) {
  const n = Math.min(70, Math.round(w / (tipo === "chuva" ? 13 : 15)));
  return <div className={"q-caindo q-" + tipo}>{Array.from({ length: n }, (_, i) => {
    const a = azar(i + 1), b = azar(i + 57), c = azar(i + 113), t = tipo === "neve" ? 3 + c * 5 : 0;
    return <i key={i} style={{ left: `${a * 100}%`, animationDuration: `${tipo === "chuva" ? .7 + b * .5 : 6 + b * 7}s`, animationDelay: `${-c * 13}s`, "--dx": `${(b - .5) * 60}px`,
      ...(tipo === "neve" ? { width: t, height: t, opacity: .5 + b * .45 } : tipo === "confete" ? { background: ["#F4C430", "#E8478B", "#3DB6E3", "#7C4DDB", "#46C08A"][i % 5], borderRadius: i % 3 ? 2 : 9 } : {}) }} />; })}</div>;
}
function Fogos({ w, larga }) {
  const ps = larga ? [[.12, 128, 52, "#FFD98A"], [.4, 70, 40, "#FF9DB1"], [.66, 122, 58, "#9CD8F5"], [.9, 66, 46, "#D6E96A"], [.8, 170, 34, "#FFD98A"]] : [[.86, 106, 40, "#FFD98A"], [.62, 78, 26, "#FF9DB1"], [.7, 176, 34, "#9CD8F5"], [.1, 208, 24, "#D6E96A"]];
  return <svg className="q-fogos" width={w} height="300" viewBox={`0 0 ${w} 300`}>{ps.map(([x, y, r, c], i) => (
    <g key={i} transform={`translate(${x * w} ${y})`}><g className="q-fogo" style={{ animationDelay: `${i * .83 - 4}s` }}>{Array.from({ length: 14 }, (_, k) => { const a = k * Math.PI / 7, q = k % 2 ? .74 : 1, C = Math.cos(a), S = Math.sin(a);
      return <g key={k}><path d={`M${C * r * .34} ${S * r * .34}L${C * r * .82 * q} ${S * r * .82 * q}`} stroke={c} strokeWidth="2.6" strokeLinecap="round" /><circle cx={C * r * q} cy={S * r * q} r="2.3" fill={k % 2 ? "#FFF6DF" : c} /></g>; })}</g></g>))}</svg>;
}

/* tipo: minhas | casa | invest | faixa. ate = [topo, rodapé]: mede onde o cenário acaba (sem isso, quem manda é o CSS). */
export function Cenario({ tipo = "minhas", larga, falta, flores = 3, ate, dep }) {
  const epoca = useEpocaAtual(), ref = useRef(null), [w, setW] = useState(larga ? 1204 : 390), [alt, setAlt] = useState(null), [porco, setPorco] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const medir = () => {
      const pai = el.parentElement; if (!pai || !el.offsetWidth) return;
      setW(el.offsetWidth);
      const eu = el.getBoundingClientRect(), pq = pai.querySelector(".mc-heroi3 > .pq, .fc-hero > .pq") || (pai.matches(".mc-heroi3") ? pai.querySelector(":scope > .pq") : null);
      // o lugar dele parado (offsetLeft): na tela ele pode estar no meio da entrada, e a lua e a sombra ficariam para trás
      const lugar = (x) => { let n = 0; for (; x; x = x.offsetParent) n += x.offsetLeft; return n; };
      setPorco(pq && pq.offsetWidth ? { x: lugar(pq) - lugar(el) + pq.offsetWidth / 2, l: pq.offsetWidth } : null);
      if (ate) { const heroi = pai.querySelector(ate[0]), topo = pai.querySelector(ate[1]), base = (heroi || topo)?.getBoundingClientRect().bottom; if (base) setAlt(Math.round(base - eu.top + (heroi ? 0 : 54))); }
    };
    medir();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(medir) : null; ro?.observe(el.parentElement); ro?.observe(el);
    window.addEventListener("resize", medir);
    const ts = [80, 500, 1300].map((t) => setTimeout(medir, t));
    return () => { ro?.disconnect(); ts.forEach(clearTimeout); window.removeEventListener("resize", medir); };
  }, [larga, tipo, dep, ate?.[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  // celular: a barra de cima do aparelho fica da cor do céu (senão sobra uma tira do creme antigo em cima dele)
  useEffect(() => {
    const el = ref.current, html = document.documentElement, meta = document.querySelector('meta[name="theme-color"]');
    if (larga || tipo === "faixa" || !el || !meta) return undefined;
    const pinta = () => { const c = el.offsetWidth && getComputedStyle(el).getPropertyValue("--q-ceu").trim(); if (c) meta.setAttribute("content", c); };
    pinta();
    const mo = new MutationObserver(pinta); mo.observe(html, { attributes: true, attributeFilter: ["data-tema", "data-epoca"] });
    const aba = el.closest(".o-aba"); if (aba) mo.observe(aba, { attributes: true, attributeFilter: ["style"] });
    return () => mo.disconnect();
  }, [larga, tipo, falta]);
  const faixa = tipo === "faixa" || (ate && dep === false);
  const y = larga ? H - 104 : H - 90, e = larga ? Math.max(0, (w - LARGURA) / 2) : 0, wc = w - 2 * e;
  // X: lugar na largura do conteúdo. Em tela muito larga ele fica no meio e só o céu e os morros vão até as bordas
  const X = (a) => e + a * wc, f = wc / 1204, px = porco?.x ?? X(.77);
  const cabe = faixa ? 0 : flores;
  const chao = useMemo(() => larga
    ? { m1: [[0, 0], [.14, -26], [.34, 16], [.56, -20], [.8, 14], [1, -16]], m2: [[0, 10], [.2, 18], [.44, -10], [.7, 12], [.88, -8], [1, 4]], c: [[0, 6], [.36, -4], [.7, 3], [1, -3]] }
    : { m1: [[0, 8], [.22, -14], [.52, 20], [.82, -18], [1, 0]], m2: [[0, -4], [.3, 18], [.62, -8], [1, 14]], c: [[0, 6], [.36, -4], [.7, 3], [1, -3]] }, [larga]);
  const jardim = larga ? [[.33, 44], [.3, 58], [.62, 40], [.65, 54], [.93, 42], [.045, 50], [.89, 56], [.6, 58]] : [[.53, 42], [.965, 40], [.49, 53], [.035, 50], [.6, 54], [.92, 53], [.56, 56], [.99, 54]];
  const cores = ["#FF9DB1", "#FFF6DF", "#FFD25E", "#FF9DB1", "#FFF6DF", "#B9A6F2", "#FF9DB1", "#FFD25E"];
  return (
    <div ref={ref} aria-hidden="true" className={"q-cena q-" + tipo + (faixa ? " q-faixa" : "") + (larga ? " q-larga" : "") + (falta ? " q-falta" : "")} style={alt ? { height: alt } : undefined}>
      <div className="q-ceu" />
      <svg className="q-estrelas" width={w} height="230" viewBox={`0 0 ${w} 230`}>{Array.from({ length: Math.round(w / 26) }, (_, i) => <circle key={i} style={{ animationDelay: `${-azar(i) * 5}s` }} cx={azar(i + 3) * w} cy={8 + azar(i + 40) * 200} r={.9 + azar(i + 9) * 1.1} />)}</svg>
      {epoca === "ano" && <Fogos w={w} larga={larga} />}
      <div className="q-astro" style={{ left: px, "--r": `${Math.round((porco?.l ?? 190) * (larga ? .43 : .44))}px` }}>
        <i className="q-sol" /><svg className="q-lua" viewBox="-1 -1 2 2"><Lua /></svg>
      </div>
      <svg className="q-nuvens" width={w} height="230" viewBox={`0 0 ${w} 230`}>
        <g className="q-vai"><path d={NUVEM} transform={larga ? `translate(${X(.46)} 92) scale(1.1)` : `translate(${X(.64)} 76) scale(.8)`} /></g>
        <g className="q-vai q-vai2"><path d={NUVEM} transform={larga ? `translate(${X(.88)} 108)` : `translate(${X(.05)} 58) scale(.55)`} /></g>
        <g className="q-pesadas"><path d={NUVEM} transform={`translate(${px - 82} ${larga ? 78 : 84}) scale(${larga ? 2.3 : 1.7})`} /><path className="q-n2" d={NUVEM} transform={`translate(${px + 6} ${larga ? 116 : 112}) scale(${larga ? 1.9 : 1.35})`} /></g>
      </svg>
      <svg className="q-terra" width={w} height={H} viewBox={`0 0 ${w} ${H}`}>
        <g className="q-l1"><path className="q-m1" d={morro(w, y - 74, chao.m1)} /></g>
        <g className="q-l2"><path className="q-m2" d={morro(w, y - 36, chao.m2)} /></g>
        <g className="q-l3">
          {tipo === "minhas" && !larga && <path className="q-cerca" d={cerca(X(.45), X(.7), y + 2)} />}
          {larga && !faixa && <><Arvore x={e + 1092 * f} y={y - 14} s={1.05} cls="q-copa2" /><Arvore x={e + 1158 * f} y={y - 6} s={.8} cls="q-copa3" /><path className="q-cerca" d={cerca(X(.555), X(.7), y + 1) + cerca(X(.8), w + 6, y + 4)} /></>}
          {tipo === "casa" && !faixa && <Casinha x={larga ? X(.66) : px - 8} y={y + 6} s={larga ? 1.25 : .98} />}
          <path className="q-chao" d={morro(w, y, chao.c)} />
          {tipo === "invest" && !faixa && <Arvore x={larga ? X(.595) : Math.max(px - 106, X(.52))} y={y + 24} s={larga ? 1.5 : 1.02} moedas />}
          {!faixa && <Pinheiro x={X(larga ? (tipo === "minhas" ? .8 : tipo === "casa" ? .815 : .85) : .53)} y={y + (larga ? 26 : 22)} s={larga ? 1.15 : tipo === "minhas" ? .82 : 0} />}
          {!faixa && porco && <ellipse className="q-som" cx={px} cy={H - (larga ? 49 : 46)} rx={porco.l * .32} ry={larga ? 9 : 7} />}
          {(larga ? [[60, 40, 1], [300, 54, .9], [470, 44, 1], [1010, 44, 1], [1150, 56, .9]] : [[30, 46, .9], [196, 30, 1], [334, 56, .8]]).map(([a, b, s], i) => <Tufo key={i} x={larga ? e + a * f : a * w / 390} y={y + b} s={s} />)}
          <g className="q-flores">{jardim.slice(0, cabe).map(([a, b], i) => <Flor key={i} i={i} x={X(a)} y={y + b} cor={cores[i]} s={larga ? 1.1 : 1} />)}</g>
          {!faixa && <><Presente x={X(larga ? .8 : .605)} y={y + (larga ? 38 : 42)} c="#C7343D" f="#FFE08A" s={larga ? 1.1 : .8} /><Presente x={X(larga ? .735 : .47)} y={y + (larga ? 44 : 52)} c="#2B9476" f="#FFF1CF" s={larga ? .9 : .7} />
            <Coelho x={X(larga ? (tipo === "minhas" ? .775 : .84) : .53)} y={y + (larga ? 22 : 20)} s={larga ? 1.15 : .8} />
            {(larga ? [[.04, 52, 0], [.3, 48, 1], [.33, 58, 2], [.62, 44, 3], [.735, 50, 4], [.82, 46, 0], [.93, 54, 1]] : [[.035, 46, 0], [.49, 52, 1], [.6, 47, 2], [.965, 44, 3], [.07, 54, 4]]).map(([a, b, c], i) => <Ovo key={i} x={X(a)} y={y + b} g={(i % 2 ? 1 : -1) * (8 + i * 2)} c={["#7FB5EA", "#F58FB0", "#F2CF4B", "#6FCB93", "#B9A6F2"][c]} s={larga ? 1.15 : .95} />)}</>}
        </g>
      </svg>
      {(epoca === "natal" || epoca === "carnaval") && <Varal w={w} tipo={epoca} />}
      {epoca === "natal" && <Caindo tipo="neve" w={w} />}
      {epoca === "carnaval" && <Caindo tipo="confete" w={w} />}
      {falta && epoca !== "natal" && <Caindo tipo="chuva" w={w} />}
      {(ate || tipo === "faixa") && <i className="q-borda" />}
    </div>
  );
}

/* a placa de madeira do "A pagar" */
export const Placa = ({ rot, valor, nota, chave }) => (
  <div className="q-placa"><i /><i /><div><span>{rot}{nota ? <> · {nota}</> : null}</span><b className="mc-vl" key={chave}>{valor}</b></div></div>
);
const seta = (d) => <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
export const EntraSai = ({ itens, chave }) => (
  <div className="q-es mc-vl" key={chave}>{itens.map(([t, txt, dica]) => <span key={txt} title={dica}>{t === "entra" ? seta("M17 7 7 17M15 17H7V9") : t === "sai" ? seta("M7 17 17 7M9 7h8v8") : null}{txt}</span>)}</div>
);
