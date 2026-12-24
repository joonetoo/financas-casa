// Cartão verde que encolhe ao rolar a lista (pedido de 19/12/2026, quadro "Oink: cartão verde que encolhe").
// O cartão fica preso no alto (position:sticky no CSS) e a borda de baixo dele acompanha a lista, no ritmo do dedo,
// até virar uma faixa. Aqui só se calcula o quanto ele já encolheu (p: 0 aberto, 1 faixa) e onde o porquinho vai;
// o desenho de cada passo está no CSS (.mc-encolhe em estilo.jsx). Nada aqui lê ou grava dados.
import { useEffect } from "react";

// h0: altura do cartão aberto; h1: altura da faixa; topo: onde ele fica preso;
// fundo: onde a borda de baixo estaria se ele rolasse junto com a lista (na tela).
export function quantoEncolheu({ h0, h1, topo, fundo, reduz = false }) {
  if (!(h0 > h1)) return 0;
  const visivel = Math.min(h0, Math.max(h1, fundo - topo));
  const p = (h0 - visivel) / (h0 - h1);
  // "reduzir movimento" ligado no aparelho: troca de uma vez, sem animar
  if (reduz) return h0 - visivel > 40 ? 1 : 0;
  return Math.round(p * 1000) / 1000;
}

// Porquinho na faixa: encolhe até `tam` px e sobe até ficar só a cabeça espiando na beirada direita.
// caixa = posição dele no cartão aberto (sem o encolhimento); a origem do transform dele é 50% 92% (o pé).
export function porcoNaFaixa({ caixa, largCartao, tam, topo, direita }) {
  const { esq, cima, larg, alt } = caixa;
  if (!(alt > 0)) return { s: 1, x: 0, y: 0 };
  const s = Math.min(1, tam / alt);
  const cimaDepois = cima + 0.92 * alt * (1 - s);
  const dirDepois = esq + larg / 2 + (larg * s) / 2;
  return { s, x: largCartao - direita - dirDepois, y: topo - cimaDepois };
}

export function useCartaoEncolhe(cartao, larga) {
  useEffect(() => {
    if (!cartao) return;
    const lista = cartao.parentElement;
    const reduz = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let ultimo = null;
    const conta = () => {
      raf = 0;
      const h0 = cartao.offsetHeight; // o recorte (clip-path) e os transforms não mudam essa medida
      if (!h0 || !lista) return;
      const cs = getComputedStyle(cartao);
      const h1 = parseFloat(cs.getPropertyValue("--enc-h1")) || 72;
      const topo = parseFloat(cs.top) || 0;
      const fundo = lista.getBoundingClientRect().top + (parseFloat(cs.marginTop) || 0) + h0;
      const p = quantoEncolheu({ h0, h1, topo, fundo, reduz: reduz.matches });
      const pq = cartao.querySelector(".mc-porco3d");
      const alvo = porcoNaFaixa({
        caixa: pq ? { esq: pq.offsetLeft, cima: pq.offsetTop, larg: pq.offsetWidth, alt: pq.offsetHeight } : {},
        largCartao: cartao.offsetWidth,
        tam: larga ? 128 : 134,
        topo: larga ? 2 : -2,
        direita: larga ? 40 : 6,
      });
      const chave = [p, h0, h1, alvo.s, alvo.x, alvo.y].join("|");
      if (chave === ultimo) return;
      ultimo = chave;
      const st = cartao.style;
      st.setProperty("--p", String(p));
      st.setProperty("--enc-corte", ((h0 - h1) * p).toFixed(1) + "px");
      st.setProperty("--pq-s", String(1 - (1 - alvo.s) * p));
      st.setProperty("--pq-x", (alvo.x * p).toFixed(1) + "px");
      st.setProperty("--pq-y", (alvo.y * p).toFixed(1) + "px");
      cartao.toggleAttribute("data-encolhendo", p > 0);
      cartao.toggleAttribute("data-faixa", p >= 0.3); // as linhas que somem já não respondem ao toque
    };
    const pede = () => { if (!raf) raf = requestAnimationFrame(conta); };
    window.addEventListener("scroll", pede, { passive: true });
    window.addEventListener("resize", pede);
    reduz.addEventListener?.("change", pede);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(pede) : null;
    ro?.observe(cartao);
    if (lista) ro?.observe(lista);
    pede();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", pede);
      window.removeEventListener("resize", pede);
      reduz.removeEventListener?.("change", pede);
      ro?.disconnect();
      for (const k of ["--p", "--enc-corte", "--pq-s", "--pq-x", "--pq-y"]) cartao.style.removeProperty(k);
      cartao.removeAttribute("data-encolhendo");
      cartao.removeAttribute("data-faixa");
    };
  }, [cartao, larga]);
}
