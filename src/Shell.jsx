import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import { Home, PiggyBank, TrendingUp, Settings, Mais, Nuvem, NuvemAviso } from "./visual/Icone.jsx";
import FinancasCasa, { STORAGE_KEY as CHAVE_CASA } from "./App.jsx";
import MinhasContas from "./pessoal/MinhasContas.jsx";
import Configuracoes, { AvisoDesfazerGeral } from "./Configuracoes.jsx";
import { TemaStyles, useTemaNoDocumento, usePilula, Protecao, Carregando } from "./tema.jsx";
import { CremeStyles } from "./visual/Creme.jsx";
import { chavePessoalDoAntonio } from "./perfil.js";
import Novidades, { novidadesPendentes } from "./Novidades.jsx";
import BoasVindas, { boasPendentes, tutorialDaVersao } from "./BoasVindas.jsx";
import AvisoFesta from "./festas/AvisoFesta.jsx";
import { useEpoca, EpocaProvider, EpocaStyles, FundoAno, LogoTexto } from "./festas/Epoca.jsx";
import AvisoVersao from "./AvisoVersao.jsx";
import { estadoSalvamento } from "./salvamento.js";
import { useVoltar } from "./voltar.js";
import { avisoPendente, marcarAvisoVisto } from "./festas.js";

// Investimentos + Calculadora vêm num pedaço à parte (só o Joel usa; o Antonio nem baixa).
// Pro Joel continuam montados desde o começo, com as mesmas proteções: o pedaço é pedido assim que o Shell
// aparece. Se não chegar, a Protecao da aba mostra o aviso e o "Tentar de novo" recarrega depois de tudo salvo.
const Investimentos = lazy(() => import("./invest/Investimentos.jsx"));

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
// A Minhas contas do Antonio: linha só dele (o banco só deixa ele mexer nas "financas-pessoal-antonio*")
export const CHAVE_PESSOAL_ANTONIO = chavePessoalDoAntonio({ dev: import.meta.env.DEV, beta: BETA });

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

// Rodapé da barra lateral do Mac: se tudo já foi pra nuvem e se o backup de hoje saiu neste aparelho.
// Só LÊ (o registro de salvamento e as marcas de backup que a Casa e a Minhas contas já guardam); confere a cada 1,5 s.
const hojeLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
function StatusSalvo({ chaves }) {
  const ler = () => {
    const e = estadoSalvamento();
    let backup = false;
    try { backup = chaves.some((k) => localStorage.getItem(k) === hojeLocal()); } catch (_) { /* sem memória do aparelho: só não diz */ }
    return (e.erro ? "erro" : e.ocupado ? "salvando" : "ok") + (backup ? "+b" : "");
  };
  const [st, setSt] = useState(ler);
  useEffect(() => { const t = setInterval(() => setSt(ler()), 1500); return () => clearInterval(t); }, []);
  const [base, b] = st.split("+");
  const txt = base === "erro" ? "Não salvou ainda: tentando de novo" : base === "salvando" ? "Salvando…" : b ? "Tudo salvo · backup de hoje feito" : "Tudo salvo";
  return (
    <div className={"sh-status " + base} role="status">
      {base === "erro" ? <NuvemAviso size={19} /> : <Nuvem size={19} />}<span>{txt}</span>
    </div>
  );
}

// perfil: "joel" (tudo, como sempre) ou "antonio" (a Minhas contas dele + a Casa só pra ver).
// Vem do Porteiro (src/Entrar.jsx), a partir do e-mail de quem entrou.
export default function Shell({ perfil }) {
  useTemaNoDocumento();
  const ehAntonio = perfil === "antonio";
  // o Antonio vê a Casa só pra acompanhar (desde 2026-12-10) e a Minhas contas dele;
  // os Investimentos do Joel nem são montados pra ele
  const abas = ehAntonio ? ABAS.filter(([k]) => k !== "invest") : ABAS;
  const chavePessoal = ehAntonio ? CHAVE_PESSOAL_ANTONIO : CHAVE_PESSOAL;
  const larga = useLarga();
  const [config, setConfig] = useState(false);
  // Categorias e Atividades abrem a partir das Configurações: enquanto estão na frente, as Configurações
  // continuam "por baixo" na fila do voltar (voltar uma vez = Configurações, duas = tela inicial)
  const [configPorBaixo, setConfigPorBaixo] = useState(false);
  useVoltar(config || configPorBaixo, () => { setConfig(false); setConfigPorBaixo(false); });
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
      return abas.some(([k]) => k === a) ? a : "pessoal";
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
    const irPara = (e) => { if (abas.some(([k]) => k === e.detail)) setAba(e.detail); };
    const abrirConfig = () => { setConfig(true); setConfigPorBaixo(false); };
    const porBaixo = () => setConfigPorBaixo(true);
    window.addEventListener("oink-aba", irPara);
    window.addEventListener("oink-config", abrirConfig);
    window.addEventListener("oink-abrir", porBaixo);
    return () => {
      window.removeEventListener("oink-aba", irPara);
      window.removeEventListener("oink-config", abrirConfig);
      window.removeEventListener("oink-abrir", porBaixo);
    };
  }, []);

  // novidades da versão: aparece uma vez por aparelho; Configurações → Novidades abre de novo
  // nesta versão o tutorial de boas-vindas (src/BoasVindas.jsx) entra NO LUGAR do cartão: nunca os dois em seguida
  const [verBoas, setVerBoas] = useState(() => (perfil === "joel" || ehAntonio) && boasPendentes());
  const [verNovidades, setVerNovidades] = useState(() => (perfil === "joel" || ehAntonio) && !boasPendentes() && novidadesPendentes());
  // aviso de Natal (25 a 31/12) e de Ano novo (1 a 7/01): uma vez por aparelho por ano, pela data do aparelho.
  // Vem antes das Novidades. Se o app ficou aberto na virada do dia, confere de novo quando volta pra tela.
  const [festa, setFesta] = useState(() => avisoPendente());
  useEffect(() => {
    const conferir = () => { if (document.visibilityState === "visible") setFesta((f) => f || avisoPendente()); };
    document.addEventListener("visibilitychange", conferir);
    return () => document.removeEventListener("visibilitychange", conferir);
  }, []);
  const fecharFesta = () => { marcarAvisoVisto(festa); setFesta(null); };
  // aparência de Natal / Ano novo (cores, pisca, balões): src/festas/Epoca.jsx
  const epoca = useEpoca();
  useEffect(() => {
    const abrir = () => (tutorialDaVersao() ? setVerBoas(true) : setVerNovidades(true));
    window.addEventListener("oink-novidades", abrir);
    return () => window.removeEventListener("oink-novidades", abrir);
  }, []);

  const novo = () => window.dispatchEvent(new Event("oink-novo"));
  const [ladoRef, pilulaLado] = usePilula([aba, config, larga]);
  const [baixoRef, pilulaBaixo] = usePilula([aba, larga]);
  // de que lado a tela nova chega: da direita se a aba fica depois da anterior, da esquerda se fica antes
  const ordem = abas.map(([k]) => k);
  const abaAntes = useRef(aba);
  const dir = useRef("");
  if (abaAntes.current !== aba) {
    dir.current = ordem.indexOf(aba) > ordem.indexOf(abaAntes.current) ? "dir" : "esq";
    abaAntes.current = aba;
  }

  // só estes dois perfis existem; qualquer outra coisa não abre nada
  if (perfil !== "joel" && !ehAntonio) return null;

  // As abas ficam TODAS montadas (só escondidas): cada uma continua com suas
  // proteções de salvamento rodando, e trocar de aba nunca recarrega nem
  // perde uma edição que ainda estava indo pra nuvem.
  return (
    <EpocaProvider epoca={epoca}>
      <TemaStyles />
      <EpocaStyles />
      <style>{`
        .sh-beta{margin:8px auto 0;max-width:640px;text-align:center;font:900 11px 'Nunito',sans-serif;letter-spacing:.08em;color:#2A1C06;background:#F0C987;border-radius:8px;padding:3px 8px}
        /* a tela que chega da direita (troca de aba) passa 26px da borda por meio segundo:
           sem cortar, o celular afastava o zoom e a barra de baixo descia e voltava.
           "clip" (e não "hidden") pra não virar caixa de rolagem nem estragar o que gruda no topo */
        .sh-conteudo{min-height:100vh;overflow-x:clip}
        .sh-larga .sh-conteudo{margin-left:236px}
        /* Mac (proposta de dezembro): barra lateral colada na borda, de cima a baixo, no tom dos cartões */
        .sh-lado{position:fixed;left:0;top:0;bottom:0;width:236px;z-index:30;padding:28px 16px 20px;
          display:flex;flex-direction:column;gap:6px;background:var(--o-sf)}
        .sh-lado-marca{display:flex;align-items:center;padding:0 12px 26px}
        .sh-lado-marca .fx-logo-txt .oink-logo{font-size:34px}
        .sh-lado-marca .fx-logo-txt .fx-logo-gorro{left:-33px;top:-19px;width:64px;height:64px}
        .sh-lado button{position:relative;z-index:1;display:flex;align-items:center;gap:12px;height:46px;padding:0 14px;border:none;border-radius:23px;background:transparent;
          color:var(--o-soft);font:800 14.5px 'Nunito',sans-serif;cursor:pointer;text-align:left;transition:background .2s ease,color .3s ease}
        .sh-lado button:focus-visible{outline:2px solid var(--o-ink);outline-offset:2px}
        .sh-status{display:flex;align-items:center;gap:9px;margin-top:10px;padding:12px 14px 0;font:800 12.5px/1.35 'Nunito',sans-serif;color:var(--o-faint)}
        .sh-status svg{flex-shrink:0;color:var(--o-entrou)}
        .sh-status.salvando svg{color:var(--o-faint)}
        .sh-status.erro{color:var(--o-er-t)}
        .sh-status.erro svg{color:var(--o-er-t)}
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
      `}</style>

      <div className={(larga ? "sh-larga" : "") + (epoca === "ano" ? " fx-com-fundo" : "")}>
        {epoca === "ano" && <FundoAno larga={larga} />}
        {larga && (
          <nav className="sh-lado" aria-label="Abas" ref={ladoRef}>
            <div className="sh-pilula" data-pilula style={pilulaLado} />
            <div className="sh-lado-marca"><LogoTexto /></div>
            {abas.map(([k, nome, , Icone]) => (
              <button key={k} className={aba === k && !config ? "on" : ""} data-on={aba === k && !config ? "1" : undefined} aria-current={aba === k && !config ? "page" : undefined} onClick={() => { setConfig(false); setAba(k); }}>
                <Icone size={21} /> {nome}
              </button>
            ))}
            <button className={"sh-lado-fim" + (config ? " on" : "")} data-on={config ? "1" : undefined} onClick={() => setConfig(true)}><Settings size={21} /> Configurações</button>
            <StatusSalvo chaves={[`fc-backup:${chavePessoal}`, ...(ehAntonio ? [] : [`fc-last-backup-date:${CHAVE_CASA}`])]} />
          </nav>
        )}

        <div className="sh-conteudo">
          {BETA && <div className="sh-beta">VERSÃO DE TESTE · os dados daqui são uma cópia</div>}
          <div className="o-aba" data-dir={dir.current} style={{ display: aba === "casa" ? "block" : "none" }}><Protecao onde="Contas da casa"><FinancasCasa ativo={aba === "casa"} soLeitura={ehAntonio} larga={larga} /></Protecao></div>
          <div className="o-aba" data-dir={dir.current} style={{ display: aba === "pessoal" ? "block" : "none" }}>
            <Protecao onde="Minhas contas"><MinhasContas chave={chavePessoal} ativo={aba === "pessoal"} larga={larga} /></Protecao>
          </div>
          {!ehAntonio && (
            <div className="o-aba" data-dir={dir.current} style={{ display: aba === "invest" ? "block" : "none" }}>
              <Protecao onde="Investimentos"><Suspense fallback={<Carregando />}>
                <Investimentos chave={CHAVE_INVEST} chaveCalc={CHAVE_CALC} chavePessoal={CHAVE_PESSOAL} ativo={aba === "invest"} larga={larga} />
              </Suspense></Protecao>
            </div>
          )}
          {!larga && <div style={{ height: 104 }} />}
        </div>

        {!larga && (
          <div className="sh-baixo">
            <nav className="sh-baixo-abas" aria-label="Abas" ref={baixoRef} style={{ gridTemplateColumns: `repeat(${abas.length},minmax(0,1fr))` }}>
              <div className="sh-pilula" data-pilula style={pilulaBaixo} />
              {abas.map(([k, nome, curto, Icone]) => (
                <button key={k} className={aba === k ? "on" : ""} data-on={aba === k ? "1" : undefined} aria-current={aba === k ? "page" : undefined} onClick={() => setAba(k)}>
                  {/* com uma aba só (conta do Antonio) cabe o nome inteiro */}
                  <Icone size={18} strokeWidth={2.1} /> {abas.length === 1 ? nome : curto}
                </button>
              ))}
            </nav>
            {/* o botão redondo é sempre "+" (na casa abre Lançar, como no Mac); onde não há o que lançar (calculadora, Casa do Antonio) ele vira Configurações */}
            {(aba === "invest" && secaoInvest === "calc") || (aba === "casa" && ehAntonio) ? (
              <button className="sh-cfg" aria-label="Configurações" onClick={() => setConfig(true)}><Settings size={24} /></button>
            ) : (
              <button className="sh-mais" aria-label={aba === "invest" ? "Novo investimento" : aba === "casa" ? "Lançar na casa" : "Novo lançamento"} onClick={novo}><Mais size={28} /></button>
            )}
          </div>
        )}
      </div>

      {/* por último na página: o visual novo vale por cima dos estilos de cada aba */}
      <CremeStyles />
      <AvisoDesfazerGeral />
      {config && (
        <Protecao onde="Configurações" cobrir>
          <Configuracoes chaveCasa={ehAntonio ? null : CHAVE_CASA} chavePessoal={chavePessoal} chaveInvest={ehAntonio ? null : CHAVE_INVEST}
            chaveCalc={ehAntonio ? null : CHAVE_CALC}
            larga={larga} onFechar={() => setConfig(false)} />
        </Protecao>
      )}
      {festa && <AvisoFesta aviso={festa} onFechar={fecharFesta} />}
      {verBoas && !festa && <BoasVindas perfil={perfil} onFechar={(lista) => { setVerBoas(false); if (lista) setVerNovidades(true); }} />}
      {verNovidades && !festa && !verBoas && <Novidades perfil={perfil} onFechar={() => setVerNovidades(false)} />}
      <AvisoVersao larga={larga} />
    </EpocaProvider>
  );
}
