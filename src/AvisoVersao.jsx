// Aviso de "versão nova" (aprovado pelo Joel em 2026-12-14, quadro "Oink · Avisos de Natal e Ano novo", página
// "Aviso de versão nova").
// Cada publicação ganha um carimbo (dist/versao.json, gerado no build junto com __OINK_VERSAO__ no código).
// O app confere o carimbo ao abrir, ao voltar pra tela e a cada 5 minutos. Se mudou, sobe o cartãozinho.
// Nada acontece sozinho: "Atualizar" espera TUDO estar salvo (src/salvamento.js) e só então recarrega;
// com erro ao salvar, não recarrega. "Depois" some até a próxima vez que abrir o app.
// Não aparece sem internet, com a folha de lançar aberta, com um campo em uso, nem com algo sem salvar.
// Este arquivo não lê nem grava dado nenhum (só um sinal no sessionStorage pra dizer "Oink atualizado").
import React, { useCallback, useEffect, useRef, useState } from "react";
import { IconeOink } from "./tema.jsx";
import { estadoSalvamento } from "./salvamento.js";

/* global __OINK_VERSAO__ */
export const VERSAO_ATUAL = typeof __OINK_VERSAO__ !== "undefined" ? __OINK_VERSAO__ : "dev";
const SINAL = "oink-atualizou";
const CINCO_MIN = 5 * 60 * 1000;

export async function buscarVersao(buscar = fetch) {
  try {
    const r = await buscar(`./versao.json?t=${Date.now()}`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = await r.json();
    return j && typeof j.versao === "string" ? j.versao : null;
  } catch (e) {
    return null; // sem internet ou arquivo estranho: fica quieto
  }
}

export function ehVersaoNova(remota, atual = VERSAO_ATUAL) {
  return !!remota && !!atual && atual !== "dev" && remota !== atual;
}

// pode mostrar o aviso agora? (nada sendo digitado, nenhuma folha aberta, tudo salvo)
export function momentoLivre(doc = document) {
  if (doc.querySelector(".mc-folha, .mc-folha-fundo, [role='dialog']")) return false;
  const a = doc.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
  return estadoSalvamento().tudoSalvo;
}

const Subir = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 16V5M7 9l5-5 5 5M5 20h14" />
  </svg>
);
const Repetir = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 11a8 8 0 0 1 14-4l2 2M20 5v4h-4M20 13a8 8 0 0 1-14 4l-2-2M4 19v-4h4" />
  </svg>
);
const Check = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export default function AvisoVersao({ larga, buscar, recarregar = () => window.location.reload() }) {
  const [nova, setNova] = useState(false);
  const [dispensado, setDispensado] = useState(false);
  const [livre, setLivre] = useState(false);
  const [estado, setEstado] = useState("normal"); // normal | salvando | abrindo
  const [saindo, setSaindo] = useState(false);
  const [recarga, setRecarga] = useState(false);
  const [pronto, setPronto] = useState(() => {
    try { const s = sessionStorage.getItem(SINAL); if (s) sessionStorage.removeItem(SINAL); return !!s; } catch (e) { return false; }
  });

  // confere o carimbo (só no app publicado; no teste, quem passar `buscar` também liga)
  const conferir = useCallback(async () => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    if (VERSAO_ATUAL === "dev" && !buscar) return;
    const remota = await buscarVersao(buscar || fetch);
    if (ehVersaoNova(remota, buscar ? "teste" : VERSAO_ATUAL)) setNova(true);
  }, [buscar]);
  useEffect(() => {
    const t = setTimeout(conferir, 3000);
    const vis = () => { if (document.visibilityState === "visible") conferir(); };
    document.addEventListener("visibilitychange", vis);
    const iv = setInterval(() => { if (document.visibilityState === "visible") conferir(); }, CINCO_MIN);
    // na pré-visualização (npm run dev) dá pra ver o aviso chamando oinkVersaoNova() no console
    if (import.meta.env.DEV) window.oinkVersaoNova = () => setNova(true);
    return () => { clearTimeout(t); clearInterval(iv); document.removeEventListener("visibilitychange", vis); };
  }, [conferir]);

  // só sobe num momento tranquilo; confere de novo a cada 1,5 s enquanto houver versão nova
  useEffect(() => {
    if (!nova || dispensado) return;
    const ver = () => setLivre(momentoLivre());
    ver();
    const iv = setInterval(ver, 1500);
    return () => clearInterval(iv);
  }, [nova, dispensado]);

  // "Oink atualizado" depois de recarregar
  useEffect(() => {
    if (!pronto) return;
    const t = setTimeout(() => setPronto(false), 2600);
    return () => clearTimeout(t);
  }, [pronto]);

  // Atualizar: espera tudo salvo (duas conferidas seguidas), mostra "Tudo salvo" e só então recarrega
  const esperando = useRef(null);
  useEffect(() => {
    if (estado !== "salvando") return;
    let seguidas = 0;
    const inicio = Date.now();
    esperando.current = setInterval(() => {
      seguidas = estadoSalvamento().tudoSalvo ? seguidas + 1 : 0;
      if (seguidas >= 2 && Date.now() - inicio >= 700) {
        clearInterval(esperando.current);
        setEstado("abrindo");
      }
    }, 300);
    return () => clearInterval(esperando.current);
  }, [estado]);
  useEffect(() => {
    if (estado !== "abrindo") return;
    const t1 = setTimeout(() => setRecarga(true), 900);
    const t2 = setTimeout(() => {
      if (!estadoSalvamento().tudoSalvo) { setRecarga(false); setEstado("salvando"); return; } // mexeram no meio: espera de novo
      try { sessionStorage.setItem(SINAL, "1"); } catch (e) { /* só o recadinho */ }
      recarregar();
    }, 1250);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [estado, recarregar]);

  const depois = () => {
    setSaindo(true);
    setTimeout(() => { setDispensado(true); setSaindo(false); }, 300);
  };

  const mostrar = nova && !dispensado && (livre || estado !== "normal");

  return (
    <>
      <style>{`
        .av-toast{position:fixed;z-index:85;box-sizing:border-box;padding:14px 14px 12px 16px;border-radius:26px;background:var(--o-branco);
          box-shadow:0 18px 40px -12px rgba(16,40,28,.35),var(--o-sombra-flut);font-family:'Nunito',sans-serif;
          animation:av-entra .55s var(--o-chega) both}
        .av-cel{left:14px;right:14px;bottom:calc(92px + env(safe-area-inset-bottom));max-width:612px;margin:0 auto}
        .av-mac{right:28px;bottom:28px;width:392px}
        .av-toast.saindo{animation:av-sai .3s var(--o-sai) both}
        .av-linha{display:flex;flex-direction:column;gap:10px}
        .av-topo{display:flex;align-items:center;gap:12px}
        .av-selo{position:relative;flex-shrink:0;width:44px;height:44px}
        .av-selo span{position:absolute;right:-3px;bottom:-3px;width:20px;height:20px;border-radius:50%;background:var(--o-lima);color:var(--o-lima-ink);
          border:2.5px solid var(--o-branco);box-sizing:border-box;display:flex;align-items:center;justify-content:center}
        .av-tit{font-size:15.5px;font-weight:900;color:var(--o-ink);line-height:1.25}
        .av-sub{font-size:13px;font-weight:700;color:var(--o-soft);line-height:1.35;margin-top:2px}
        .av-bts{display:flex;justify-content:flex-end;align-items:center;gap:4px;min-height:40px}
        .av-bts button{height:40px;border:none;border-radius:20px;font:900 14px 'Nunito',sans-serif;cursor:pointer;display:flex;align-items:center;gap:7px;
          transition:transform .14s ease-out}
        .av-bts button:active{transform:scale(.96)}
        .av-dep{padding:0 14px;background:transparent;color:var(--o-soft)}
        .av-atu{padding:0 18px;background:var(--o-lima);color:var(--o-lima-ink)}
        .av-esp{height:40px;display:flex;align-items:center;gap:8px;padding:0 4px;color:var(--o-soft);font-size:13.5px;font-weight:800}
        .av-esp.ok{color:var(--o-verde)}
        html[data-tema="escuro"] .av-esp.ok{color:var(--o-lima-base)}
        .av-gira{width:18px;height:18px;border-radius:50%;border:2.5px solid var(--o-line);border-top-color:var(--o-verde);box-sizing:border-box;flex-shrink:0;
          animation:av-gira .9s linear infinite}
        .av-recarga{position:fixed;inset:0;z-index:120;background:var(--o-bg);display:flex;align-items:center;justify-content:center;animation:av-clareia .3s ease both}
        .av-recarga > *{animation:av-respira 1.4s var(--o-muda) infinite}
        .av-pronto{position:fixed;z-index:85;height:42px;padding:0 18px;border-radius:21px;background:var(--o-ink);color:var(--o-bg);font:900 14px 'Nunito',sans-serif;
          display:flex;align-items:center;gap:8px;white-space:nowrap;pointer-events:none;animation:av-pronto 2.4s var(--o-chega) both}
        .av-pronto svg{color:var(--o-lima-base)}
        .av-pronto.cel{left:50%;bottom:calc(96px + env(safe-area-inset-bottom));translate:-50% 0}
        .av-pronto.mac{right:28px;bottom:28px}
        @keyframes av-entra{from{opacity:0;transform:translateY(28px) scale(.98)}}
        @keyframes av-sai{to{opacity:0;transform:translateY(32px) scale(.98)}}
        @keyframes av-gira{to{transform:rotate(360deg)}}
        @keyframes av-clareia{from{opacity:0}}
        @keyframes av-respira{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
        @keyframes av-pronto{0%{opacity:0;transform:translateY(14px)}15%,80%{opacity:1;transform:none}100%{opacity:0;transform:translateY(8px)}}
        @media (prefers-reduced-motion: reduce){.av-toast,.av-recarga,.av-recarga > *,.av-pronto{animation:none}.av-gira{animation-duration:2s}}
      `}</style>

      {mostrar && (
        <div className={"av-toast " + (larga ? "av-mac" : "av-cel") + (saindo ? " saindo" : "")} role="status" aria-live="polite">
          <div className="av-linha">
            <div className="av-topo">
              <div className="av-selo"><IconeOink size={44} /><span><Subir /></span></div>
              <div style={{ minWidth: 0 }}>
                {estado === "normal" && (<>
                  <div className="av-tit">Tem uma versão nova do Oink</div>
                  <div className="av-sub">Leva 2 segundinhos. Nada do que você lançou se perde.</div>
                </>)}
                {estado === "salvando" && (<>
                  <div className="av-tit">Terminando de salvar…</div>
                  <div className="av-sub">Assim que o que você lançou chegar na nuvem, o Oink se atualiza.</div>
                </>)}
                {estado === "abrindo" && (<>
                  <div className="av-tit">Tudo salvo</div>
                  <div className="av-sub">Atualizando o Oink agora.</div>
                </>)}
              </div>
            </div>
            <div className="av-bts">
              {estado === "normal" && (<>
                <button className="av-dep" onClick={depois}>Depois</button>
                <button className="av-atu" onClick={() => setEstado("salvando")}><Repetir />Atualizar</button>
              </>)}
              {estado === "salvando" && <div className="av-esp"><span className="av-gira" />Só um instante</div>}
              {estado === "abrindo" && <div className="av-esp ok"><span className="av-gira" />Abrindo a versão nova</div>}
            </div>
          </div>
        </div>
      )}
      {recarga && <div className="av-recarga" aria-hidden="true"><IconeOink size={72} /></div>}
      {pronto && <div className={"av-pronto " + (larga ? "mac" : "cel")} role="status"><Check />Oink atualizado</div>}
    </>
  );
}
