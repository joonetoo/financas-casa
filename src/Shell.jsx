import React, { useState, useEffect, useRef } from "react";
import { Home, PiggyBank, TrendingUp, Settings, Plus } from "lucide-react";
import FinancasCasa, { STORAGE_KEY as CHAVE_CASA } from "./App.jsx";
import MinhasContas from "./pessoal/MinhasContas.jsx";
import Investimentos from "./invest/Investimentos.jsx";
import Configuracoes, { AvisoDesfazerGeral } from "./Configuracoes.jsx";
import { TemaStyles, useTemaNoDocumento, IconeOink, usePilula } from "./tema.jsx";
import { CremeStyles } from "./visual/Creme.jsx";

// Qual linha de dados cada aba usa:
//  - servidor de teste (npm run dev): SEMPRE uma cópia de teste;
//  - app beta (build --mode beta): linhas "financas-beta-*", separadas das reais;
//  - app de verdade: as linhas reais.
const BETA = import.meta.env.MODE === "beta";
export const CHAVE_PESSOAL = import.meta.env.DEV
  ? import.meta.env.VITE_PESSOAL_KEY || "financas-pessoal-teste"
  : BETA ? "financas-beta-pessoal" : "financas-pessoal-v1";
export const CHAVE_INVEST = import.meta.env.DEV
  ? import.meta.env.VITE_INVEST_KEY || "financas-invest-teste"
  : BETA ? "financas-beta-invest" : "financas-invest-v1";
// Calculadora de investimentos: linha só dela (é simulação, nunca mexe nas outras)
export const CHAVE_CALC = import.meta.env.DEV
  ? import.meta.env.VITE_CALC_KEY || "financas-calc-teste"
  : BETA ? "financas-beta-calc" : "financas-calc-v1";
export { CHAVE_CASA };

const ABAS = [
  ["casa", "Contas da casa", "Casa", Home],
  ["pessoal", "Minhas contas", "Minhas", PiggyBank],
  ["invest", "Investimentos", "Invest.", TrendingUp],
];
const ABA_KEY = "fc-aba";

function useLarga() {
  const q = "(min-width: 1000px)";
  const [larga, setLarga] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setLarga(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return larga;
}

export default function Shell() {
  useTemaNoDocumento();
  const larga = useLarga();
  const [config, setConfig] = useState(false);
  // a aba Investimentos avisa qual das duas abas de cima está aberta (e lembra no aparelho)
  const [secaoInvest, setSecaoInvest] = useState(() => {
    try { return localStorage.getItem("oink-inv-secao") === "calc" ? "calc" : "inv"; } catch (e) { return "inv"; }
  });
  useEffect(() => {
    const f = (e) => setSecaoInvest(e.detail);
    window.addEventListener("oink-invest-secao", f);
    return () => window.removeEventListener("oink-invest-secao", f);
  }, []);
  const [aba, setAba] = useState(() => {
    try {
      const a = localStorage.getItem(ABA_KEY);
      return ABAS.some(([k]) => k === a) ? a : "pessoal";
    } catch (e) {
      return "pessoal";
    }
  });
  useEffect(() => {
    try { localStorage.setItem(ABA_KEY, aba); } catch (e) { /* só lembra neste aparelho */ }
    window.scrollTo(0, 0);
    // a aba da casa mede as "pílulas" deslizantes na tela; se ela nasceu
    // escondida, mede de novo quando aparece (ela já escuta o "resize")
    if (aba === "casa") requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
  }, [aba]);
  // outras partes do app pedem pra trocar de aba / abrir configurações
  useEffect(() => {
    const irPara = (e) => setAba(e.detail);
    const abrirConfig = () => setConfig(true);
    window.addEventListener("oink-aba", irPara);
    window.addEventListener("oink-config", abrirConfig);
    return () => {
      window.removeEventListener("oink-aba", irPara);
      window.removeEventListener("oink-config", abrirConfig);
    };
  }, []);

  const novo = () => window.dispatchEvent(new Event("oink-novo"));
  const [ladoRef, pilulaLado] = usePilula([aba, config, larga]);
  const [baixoRef, pilulaBaixo] = usePilula([aba, larga]);
  // de que lado a tela nova chega: da direita se a aba fica depois da anterior, da esquerda se fica antes
  const ordem = ABAS.map(([k]) => k);
  const abaAntes = useRef(aba);
  const dir = useRef("");
  if (abaAntes.current !== aba) {
    dir.current = ordem.indexOf(aba) > ordem.indexOf(abaAntes.current) ? "dir" : "esq";
    abaAntes.current = aba;
  }

  // As abas ficam TODAS montadas (só escondidas): cada uma continua com suas
  // proteções de salvamento rodando, e trocar de aba nunca recarrega nem
  // perde uma edição que ainda estava indo pra nuvem.
  return (
    <>
      <TemaStyles />
      <style>{`
        .sh-beta{margin:8px auto 0;max-width:640px;text-align:center;font:900 11px 'Nunito',sans-serif;letter-spacing:.08em;color:#2A1C06;background:#F0C987;border-radius:8px;padding:3px 8px}
        .sh-conteudo{min-height:100vh}
        .sh-larga .sh-conteudo{margin-left:242px}
        /* Mac: barra lateral num card flutuante, sólido */
        .sh-lado{position:fixed;left:14px;top:14px;bottom:14px;width:212px;z-index:30;border-radius:30px;padding:20px 12px 14px;
          display:flex;flex-direction:column;gap:6px;background:var(--o-sf)}
        .sh-lado-marca{display:flex;align-items:center;gap:10px;padding:0 8px 22px}
        .sh-lado-marca .oink-logo{font-size:28px;color:var(--o-ink)}
        .sh-lado button{position:relative;z-index:1;display:flex;align-items:center;gap:11px;height:44px;padding:0 14px;border:none;border-radius:22px;background:transparent;
          color:var(--o-soft);font:800 14px 'Nunito',sans-serif;cursor:pointer;text-align:left;transition:background .2s ease,color .3s ease}
        .sh-lado button:hover{background:color-mix(in srgb, var(--o-ink) 6%, transparent)}
        .sh-lado button.on{color:var(--o-bg);font-weight:900}
        .sh-lado button.on:hover{background:transparent}
        .sh-pilula{position:absolute;top:0;left:0;z-index:0;border-radius:999px;background:var(--o-ink);pointer-events:none;will-change:transform,width}
        .sh-lado-fim{margin-top:auto}
        /* celular: três abas numa pílula flutuante e o botão redondo ao lado */
        .sh-baixo{position:fixed;left:14px;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:30;display:flex;gap:10px;align-items:center;
          max-width:640px;margin:0 auto}
        .sh-baixo-abas{position:relative;flex-grow:1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));background:var(--o-branco);border-radius:31px;padding:6px;
          box-shadow:var(--o-sombra-flut)}
        .sh-baixo-abas button{position:relative;z-index:1;height:50px;border:none;border-radius:25px;background:transparent;color:var(--o-soft);font:800 13.5px 'Nunito',sans-serif;
          display:flex;align-items:center;justify-content:center;gap:7px;cursor:pointer;padding:0;transition:color .3s ease}
        .sh-baixo-abas button.on{color:var(--o-bg);font-weight:900}
        .sh-mais,.sh-cfg{width:62px;height:62px;border-radius:50%;border:none;flex-shrink:0;cursor:pointer;box-shadow:var(--o-sombra-flut);
          display:flex;align-items:center;justify-content:center;transition:transform .14s ease-out}
        .sh-mais{background:var(--o-lima);color:var(--o-lima-ink)}
        .sh-cfg{background:var(--o-branco);color:var(--o-ink)}
        .sh-mais:active,.sh-cfg:active{transform:scale(.94)}
        .sh-vazio{max-width:520px;margin:60px auto;padding:28px 22px;text-align:center;color:var(--o-soft);font-family:'Nunito',sans-serif;
          border:1px dashed var(--o-line);border-radius:24px;line-height:1.6}
        .sh-vazio b{display:block;font-size:22px;color:var(--o-ink);margin-bottom:6px}
      `}</style>

      <div className={larga ? "sh-larga" : ""}>
        {larga && (
          <nav className="sh-lado" aria-label="Abas" ref={ladoRef}>
            <div className="sh-pilula" data-pilula style={pilulaLado} />
            <div className="sh-lado-marca"><IconeOink size={40} /><span className="oink-logo">oink<i>.</i></span></div>
            {ABAS.map(([k, nome, , Icone]) => (
              <button key={k} className={aba === k && !config ? "on" : ""} data-on={aba === k && !config ? "1" : undefined} onClick={() => { setConfig(false); setAba(k); }}>
                <Icone size={17} /> {nome}
              </button>
            ))}
            <button className={"sh-lado-fim" + (config ? " on" : "")} data-on={config ? "1" : undefined} onClick={() => setConfig(true)}><Settings size={17} /> Configurações</button>
          </nav>
        )}

        <div className="sh-conteudo">
          {BETA && <div className="sh-beta">VERSÃO DE TESTE · os dados daqui são uma cópia</div>}
          <div className="o-aba" data-dir={dir.current} style={{ display: aba === "casa" ? "block" : "none" }}><FinancasCasa ativo={aba === "casa"} /></div>
          <div className="o-aba" data-dir={dir.current} style={{ display: aba === "pessoal" ? "block" : "none" }}>
            <MinhasContas chave={CHAVE_PESSOAL} ativo={aba === "pessoal"} larga={larga} />
          </div>
          <div className="o-aba" data-dir={dir.current} style={{ display: aba === "invest" ? "block" : "none" }}>
            <Investimentos chave={CHAVE_INVEST} chaveCalc={CHAVE_CALC} chavePessoal={CHAVE_PESSOAL} ativo={aba === "invest"} larga={larga} />
          </div>
          {!larga && <div style={{ height: 104 }} />}
        </div>

        {!larga && (
          <div className="sh-baixo">
            <nav className="sh-baixo-abas" aria-label="Abas" ref={baixoRef}>
              <div className="sh-pilula" data-pilula style={pilulaBaixo} />
              {ABAS.map(([k, , curto, Icone]) => (
                <button key={k} className={aba === k ? "on" : ""} data-on={aba === k ? "1" : undefined} aria-current={aba === k ? "page" : undefined} onClick={() => setAba(k)}>
                  <Icone size={18} strokeWidth={2.1} /> {curto}
                </button>
              ))}
            </nav>
            {/* o botão redondo é sempre "+" (na casa abre Lançar, como no Mac); só na calculadora, que não tem o que lançar, ele vira Configurações */}
            {aba === "invest" && secaoInvest === "calc" ? (
              <button className="sh-cfg" aria-label="Configurações" onClick={() => setConfig(true)}><Settings size={24} /></button>
            ) : (
              <button className="sh-mais" aria-label={aba === "invest" ? "Novo investimento" : aba === "casa" ? "Lançar na casa" : "Novo lançamento"} onClick={novo}><Plus size={28} strokeWidth={2.6} /></button>
            )}
          </div>
        )}
      </div>

      {/* por último na página: o visual novo vale por cima dos estilos de cada aba */}
      <CremeStyles />
      <AvisoDesfazerGeral />
      {config && <Configuracoes chaveCasa={CHAVE_CASA} chavePessoal={CHAVE_PESSOAL} chaveInvest={CHAVE_INVEST} larga={larga} onFechar={() => setConfig(false)} />}
    </>
  );
}
