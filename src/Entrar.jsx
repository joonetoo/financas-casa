import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { Mail, Lock, Hourglass, Ban } from "./visual/Icone.jsx";
import { supabase, erroDoLinkNaChegada } from "./supa.js";
import { perfilDoEmail, emailPodeEntrar } from "./perfil.js";
import { TemaStyles, useTemaNoDocumento, lerPrefs } from "./tema.jsx";
import PORCO_PARADO from "./visual/img/porquinho-parado.webp";

// Tela de entrada (login) — mockup aprovado em 2026-10-06.
// Link no e-mail OU código de 6 números (o código é o caminho garantido no
// Android, quando o link abre num navegador diferente do app instalado).
// Só cuida de QUEM entra: não lê nem grava nenhum dado das contas.

const EMAIL_SALVO = "oink-email";
const lerEmail = () => { try { return localStorage.getItem(EMAIL_SALVO) || ""; } catch (e) { return ""; } };
const guardarEmail = (v) => { try { localStorage.setItem(EMAIL_SALVO, v); } catch (e) { /* ok */ } };
const norm = (v) => String(v || "").trim().toLowerCase();

// O link do e-mail volta com um erro no endereço quando venceu ou já foi usado
// (lido em supa.js antes do Supabase limpar o endereço); mostra só uma vez.
let erroLinkMostrado = false;

const textoErro = (e) => {
  const m = String(e?.message || e || "").toLowerCase();
  if (!navigator.onLine || m.includes("fetch") || m.includes("network")) return "Sem internet agora. Confira a conexão e tente de novo.";
  if (m.includes("security purposes") || m.includes("rate") || e?.status === 429) return "Muitos pedidos seguidos. Espere um minutinho e tente de novo.";
  return "Não deu certo agora. Tente de novo em instantes.";
};

export function Porteiro({ children }) {
  // undefined = conferindo · null = precisa entrar · objeto = entrou
  const [sessao, setSessao] = useState(undefined);
  const [boasVindas, setBoasVindas] = useState(false);

  useEffect(() => {
    let vivo = true;
    supabase.auth.getSession().then(({ data }) => { if (vivo) setSessao(data?.session || null); });
    const { data: sub } = supabase.auth.onAuthStateChange((evento, s) => {
      if (!vivo) return;
      if (evento === "SIGNED_IN" && s) setBoasVindas((b) => b || !sessaoAtual.current);
      setSessao(s || null);
    });
    return () => { vivo = false; sub?.subscription?.unsubscribe(); };
  }, []);
  const sessaoAtual = useRef(null);
  useEffect(() => { sessaoAtual.current = sessao; }, [sessao]);

  // "Tudo certo!" por um instante depois de entrar, e segue pro app
  useEffect(() => {
    if (!boasVindas) return;
    const t = setTimeout(() => setBoasVindas(false), 1100);
    return () => clearTimeout(t);
  }, [boasVindas]);

  if (sessao === undefined) return <TelaEntrada estadoFixo="conferindo" />;
  if (!sessao) return <TelaEntrada />;
  // quem entrou decide o que o app mostra; e-mail desconhecido não abre nada
  const perfil = perfilDoEmail(sessao.user?.email);
  if (!perfil) return <TelaEntrada estadoFixo="outro" />;
  if (boasVindas) return <TelaEntrada estadoFixo="pronto" />;
  return typeof children === "function" ? children(perfil) : children;
}

export default function TelaEntrada({ estadoFixo }) {
  // a entrada aparece ANTES do app: é ela que liga as cores (claro/escuro) do tema escolhido neste aparelho
  useTemaNoDocumento();
  // …e já no primeiro desenho, pra tela não piscar sem cor (o useTemaNoDocumento confirma logo depois)
  useLayoutEffect(() => {
    const h = document.documentElement;
    if (h.dataset.tema) return;
    const a = lerPrefs().aparencia;
    h.dataset.tema = a === "escuro" || (a === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "escuro" : "claro";
  }, []);
  const [estado, setEstado] = useState(() => (erroDoLinkNaChegada && !erroLinkMostrado ? "expirou" : "entrar"));
  useEffect(() => {
    if (!erroDoLinkNaChegada || erroLinkMostrado) return;
    erroLinkMostrado = true;
    try { window.history.replaceState(null, "", window.location.pathname); } catch (e) { /* ok */ }
  }, []);
  const [email, setEmail] = useState(lerEmail);
  const [codigo, setCodigo] = useState(["", "", "", "", "", ""]);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [espera, setEspera] = useState(0);
  const caixas = useRef([]);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const pedirLink = async () => {
    const e = norm(email);
    setAviso("");
    if (!e || !e.includes("@")) { setAviso("Digite seu e-mail."); return; }
    if (!emailPodeEntrar(e)) { setEstado("outro"); return; }
    setOcupado(true);
    try {
      const volta = window.location.origin + window.location.pathname;
      const { error } = await supabase.auth.signInWithOtp({ email: e, options: { emailRedirectTo: volta, shouldCreateUser: false } });
      if (error) throw error;
      guardarEmail(e);
      setCodigo(["", "", "", "", "", ""]);
      setEspera(60);
      setEstado("enviado");
    } catch (err) {
      const m = String(err?.message || "").toLowerCase();
      if (m.includes("signups not allowed") || m.includes("not found") || m.includes("otp_disabled")) setEstado("outro");
      else setAviso(textoErro(err));
    } finally {
      setOcupado(false);
    }
  };

  const entrarComCodigo = async () => {
    const token = codigo.join("");
    setAviso("");
    if (token.length < 6) { setAviso("Digite os 6 números do e-mail."); return; }
    setOcupado(true);
    setEstado("entrando");
    try {
      const { error } = await supabase.auth.verifyOtp({ email: norm(email), token, type: "email" });
      if (error) throw error;
      // o Porteiro percebe a entrada sozinho e mostra "Tudo certo!"
    } catch (err) {
      const m = String(err?.message || "").toLowerCase();
      setEstado("enviado");
      setAviso(m.includes("expired") || m.includes("invalid") || m.includes("token")
        ? "Código errado ou vencido. Confira os números ou peça um novo."
        : textoErro(err));
    } finally {
      setOcupado(false);
    }
  };

  const digitar = (i, v) => {
    const so = v.replace(/\D/g, "");
    if (so.length > 1) { // colou o código inteiro
      const n = so.slice(0, 6).split("");
      setCodigo([0, 1, 2, 3, 4, 5].map((k) => n[k] || ""));
      caixas.current[Math.min(5, n.length - 1)]?.focus();
      return;
    }
    setCodigo((c) => c.map((x, k) => (k === i ? so : x)));
    if (so && i < 5) caixas.current[i + 1]?.focus();
  };
  const apagar = (i, ev) => {
    if (ev.key === "Backspace" && !codigo[i] && i > 0) caixas.current[i - 1]?.focus();
    if (ev.key === "Enter") entrarComCodigo();
  };

  const est = estadoFixo || estado;

  let corpo;
  if (est === "conferindo" || est === "entrando") {
    corpo = (<>
      <div className="oe-focinho" aria-hidden="true"><i /><i /></div>
      <div className="oe-t">{est === "entrando" ? "Entrando…" : "Abrindo o Oink…"}</div>
      {est === "entrando" && <div className="oe-d">Só um instante, conferindo.</div>}
    </>);
  } else if (est === "pronto") {
    corpo = (<>
      <div className="oe-ok">
        <svg viewBox="0 0 28 28" width="46" height="46" fill="none" aria-label="✓" role="img">
          <path d="M7.5 14.6l4.3 4.3 8.7-9.2" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
        </svg>
      </div>
      <div className="oe-t">Tudo certo!</div>
      <div className="oe-d">Este aparelho ficou lembrado.<br />Abrindo suas contas…</div>
    </>);
  } else if (est === "enviado") {
    corpo = (<>
      <div className="oe-env" aria-hidden="true"><Mail size={34} strokeWidth={1.9} /></div>
      <div className="oe-t">Olha seu e-mail</div>
      <div className="oe-d">Mandamos um e-mail pra <b>{norm(email)}</b>.<br />Toque no link <b>ou</b> digite aqui o código de 6 números.</div>
      <div className="oe-cod">
        {codigo.map((c, i) => (
          <input key={i} ref={(el) => (caixas.current[i] = el)} value={c} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={i === 0 ? 6 : 1} aria-label={`Número ${i + 1} do código`}
            onChange={(e) => digitar(i, e.target.value)} onKeyDown={(e) => apagar(i, e)} />
        ))}
      </div>
      {aviso && <div className="oe-aviso">{aviso}</div>}
      <button className="oe-bt oe-p" disabled={ocupado} onClick={entrarComCodigo}>Entrar com o código</button>
      <div className="oe-2">
        <button className="oe-bt oe-g" onClick={() => { setAviso(""); setEstado("entrar"); }}>Usar outro e-mail</button>
        <button className="oe-bt oe-g" disabled={espera > 0 || ocupado} onClick={pedirLink}>
          {espera > 0 ? `Reenviar em 0:${String(espera).padStart(2, "0")}` : "Reenviar o e-mail"}
        </button>
      </div>
      <div className="oe-rodape">Não chegou? Olhe a pasta de spam.</div>
    </>);
  } else if (est === "expirou") {
    corpo = (<>
      <div className="oe-erro oe-venceu" aria-hidden="true"><Hourglass size={32} strokeWidth={1.9} /></div>
      <div className="oe-t">Esse link venceu</div>
      <div className="oe-d">Por segurança, o link vale por pouco tempo e só uma vez. Peça um novo.</div>
      <button className="oe-bt oe-p" onClick={() => setEstado("entrar")}>Mandar outro link</button>
    </>);
  } else if (est === "outro") {
    corpo = (<>
      <div className="oe-erro" aria-hidden="true"><Ban size={32} strokeWidth={1.9} /></div>
      <div className="oe-t">E-mail não autorizado</div>
      <div className="oe-d">O Oink é pessoal: só os e-mails cadastrados conseguem entrar. Confira se digitou certo.</div>
      {estadoFixo === "outro"
        // já entrou com um e-mail que não é daqui: o único caminho é sair e entrar com o certo
        ? <button className="oe-bt oe-p" onClick={() => supabase.auth.signOut({ scope: "local" })}>Sair e usar outro e-mail</button>
        : <button className="oe-bt oe-p" onClick={() => setEstado("entrar")}>Tentar de novo</button>}
    </>);
  } else {
    corpo = (<>
      <div className="oe-t">Entrar no Oink</div>
      <div className="oe-d">Digite seu e-mail que a gente manda um link de entrada. Sem senha.</div>
      <label className="oe-campo">
        <span>Seu e-mail</span>
        <input className="oe-inp" type="email" inputMode="email" autoComplete="email" placeholder="voce@email.com" value={email}
          onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && pedirLink()} />
      </label>
      {aviso && <div className="oe-aviso">{aviso}</div>}
      <button className="oe-bt oe-p" disabled={ocupado} onClick={pedirLink}>{ocupado ? "Mandando…" : <><Mail size={20} strokeWidth={2.4} aria-hidden="true" /> Me manda o link</>}</button>
      <div className="oe-nota"><Lock size={14} strokeWidth={2.2} aria-hidden="true" /> Você só precisa fazer isso uma vez em cada aparelho.</div>
    </>);
  }

  // Celular: a marca no alto e o cartão embaixo. Mac: a marca e o cartão (~460 px) no centro.
  // "Abrindo…/Entrando…" e "Tudo certo!" ficam soltos no meio da tela, sem cartão.
  return (
    <div className={"oe-fundo oe-" + est}>
      <TemaStyles />
      <style>{CSS}</style>
      <span className="oe-bola" aria-hidden="true" />
      <div className="oe-tela">
        {est === "entrar" && (
          <div className="oe-marca">
            <div className="oe-porco-caixa" aria-hidden="true">
              <img className="oe-porco" src={PORCO_PARADO} alt="" width="340" height="340" decoding="async" />
            </div>
            <div className="oe-logo oink-logo">oink<i>.</i></div>
            <div className="oe-frase">suas contas sem susto</div>
          </div>
        )}
        <div className="oe-cartao">{corpo}</div>
        {est === "entrar" && <div className="oe-rodape oe-fora">Oink · só pra você</div>}
      </div>
    </div>
  );
}

const CSS = `
.oe-fundo{position:fixed;inset:0;overflow-x:hidden;overflow-y:auto;background:var(--o-bg);color:var(--o-ink);font-family:'Nunito',system-ui,sans-serif;
  -webkit-tap-highlight-color:transparent;display:flex;justify-content:center}
.oe-fundo *{box-sizing:border-box}
.oe-fundo ::selection{background:var(--o-lima);color:var(--o-lima-ink)}
/* a única forma ao fundo: uma bola grande, um tom acima do creme */
.oe-bola{position:absolute;left:-120px;top:-150px;width:520px;height:520px;border-radius:50%;background:var(--o-trilho);pointer-events:none}
.oe-tela{position:relative;width:100%;max-width:492px;min-height:100%;display:flex;flex-direction:column;align-items:stretch;
  padding:calc(24px + env(safe-area-inset-top)) 16px calc(14px + env(safe-area-inset-bottom))}
.oe-marca{flex:1;min-height:300px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px 0 36px;animation:oe-chega .5s var(--o-chega)}
/* o porquinho 3D: no celular numa faixa verde que ocupa o alto da tela (como o quadro); no Mac, solto acima do logo */
.oe-porco-caixa{position:relative;display:flex;align-items:flex-end;justify-content:center}
.oe-porco{display:block;width:220px;height:220px;pointer-events:none;user-select:none;-webkit-user-drag:none}
.oe-logo{font-size:60px;margin-top:20px;color:var(--o-ink)}
@media (max-width:767px){
  .oe-entrar .oe-bola{display:none}
  .oe-entrar .oe-tela{padding-top:0}
  .oe-entrar .oe-marca{flex:0 0 auto;min-height:0;align-items:flex-start;justify-content:flex-start;padding:0 8px 22px}
  .oe-porco-caixa{align-self:stretch;margin:0 -24px;height:clamp(240px,42vh,452px);padding-top:env(safe-area-inset-top);border-radius:0 0 44px 44px;
    background:var(--o-heroi);overflow:hidden}
  .oe-porco-caixa::before{content:"";position:absolute;left:50%;top:54%;width:82%;max-width:320px;aspect-ratio:1;border-radius:50%;background:var(--o-heroi2);transform:translate(-50%,-50%)}
  .oe-porco-caixa::after{content:"";position:absolute;left:50%;bottom:6%;width:34%;height:16px;border-radius:50%;background:rgba(0,0,0,.26);filter:blur(6px);transform:translateX(-50%)}
  .oe-porco{position:relative;z-index:1;width:auto;height:96%;aspect-ratio:1;margin-bottom:-4%}
  .oe-entrar .oe-logo{font-size:50px;margin-top:26px;line-height:1}
  .oe-entrar .oe-frase{font-size:17px;margin-top:6px;color:var(--o-soft);font-weight:800}
}
.oe-frase{color:var(--o-soft);font-weight:700;font-size:16px;margin-top:8px}
.oe-cartao{display:flex;flex-direction:column;align-items:stretch;background:var(--o-sf);border-radius:32px;padding:22px 20px 20px;animation:oe-sobe .55s var(--o-chega)}
@keyframes oe-chega{from{opacity:0;transform:translateY(10px)}}
@keyframes oe-sobe{from{opacity:0;transform:translateY(26px)}}
/* sem a marca em cima, o cartão fica no meio da tela */
.oe-fundo:not(.oe-entrar) .oe-cartao{margin:auto 0;align-items:center}
/* "Abrindo…", "Entrando…" e "Tudo certo!": soltos no meio, sem cartão */
.oe-conferindo .oe-cartao,.oe-entrando .oe-cartao,.oe-pronto .oe-cartao{background:transparent;animation:none}

.oe-t{font-size:22px;font-weight:900;letter-spacing:-.02em;line-height:1.2;margin:0 0 6px}
.oe-d{font-size:14px;color:var(--o-soft);font-weight:700;line-height:1.45;margin:0 0 16px;overflow-wrap:anywhere}
.oe-d b{color:var(--o-ink);font-weight:900}
.oe-fundo:not(.oe-entrar) .oe-t,.oe-fundo:not(.oe-entrar) .oe-d{text-align:center}
.oe-fundo:not(.oe-entrar) .oe-d{text-wrap:balance}
.oe-campo{width:100%;display:flex;flex-direction:column;gap:6px;margin-bottom:12px}
.oe-campo span{font-size:12.5px;font-weight:800;color:var(--o-faint);padding-left:6px}
.oe-inp{width:100%;height:52px;border-radius:26px;background:var(--o-bg);border:none;color:var(--o-ink);font:inherit;font-size:16px;font-weight:800;padding:0 20px;outline:none;
  caret-color:var(--o-ink);transition:box-shadow .16s ease-out}
.oe-inp::placeholder{color:var(--o-faint);opacity:1}
.oe-inp:focus{box-shadow:0 0 0 2px var(--o-ink)}
.oe-bt{width:100%;height:54px;border:none;border-radius:27px;font:inherit;font-size:16px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px;
  white-space:nowrap;font-variant-numeric:tabular-nums;transition:transform .14s ease-out}
.oe-bt:active:not(:disabled){transform:scale(.97)}
.oe-bt:disabled{opacity:.5;cursor:default}
.oe-bt:focus-visible{outline:2px solid var(--o-ink);outline-offset:2px}
.oe-p{background:var(--o-lima);color:var(--o-lima-ink)}
.oe-g{background:var(--o-bg);color:var(--o-ink);height:46px;border-radius:23px;font-size:14px;font-weight:800;padding:0 10px}
.oe-2{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
.oe-nota{font-size:12.5px;color:var(--o-faint);font-weight:700;line-height:1.4;margin-top:12px;text-align:center;text-wrap:balance}
.oe-nota svg{display:inline-block;vertical-align:-2px;margin-right:3px}
.oe-aviso{width:100%;font-size:13.5px;font-weight:800;line-height:1.35;color:var(--o-er-t);background:var(--o-er-f);border-radius:18px;padding:10px 14px;margin:0 0 12px;text-align:center}
.oe-env,.oe-erro,.oe-ok{width:76px;height:76px;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:2px 0 16px;flex-shrink:0}
.oe-env{background:var(--o-ok-f);color:var(--o-ok-t);animation:oe-resp 2.6s ease-in-out infinite}
.oe-erro{background:var(--o-er-f);color:var(--o-er-t)}
.oe-venceu{background:var(--o-av-f);color:var(--o-av-t)}
/* "Tudo certo!": a bolinha lima cresce e o visto se desenha */
.oe-ok{background:var(--o-lima);color:var(--o-lima-ink);animation:oe-cresce .4s var(--o-chega)}
.oe-ok path{stroke-dasharray:1;animation:oe-visto .4s var(--o-muda) .12s both}
@keyframes oe-cresce{from{opacity:0;transform:scale(.6)}}
@keyframes oe-visto{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.oe-cod{display:flex;gap:8px;justify-content:center;width:100%;margin:0 0 14px}
.oe-cod input{flex:1 1 0;min-width:0;max-width:52px;height:58px;border-radius:16px;background:var(--o-bg);border:none;color:var(--o-ink);font:inherit;font-size:26px;font-weight:900;
  text-align:center;outline:none;font-variant-numeric:tabular-nums;padding:0;caret-color:var(--o-ink);transition:box-shadow .16s ease-out}
.oe-cod input:focus{box-shadow:0 0 0 2px var(--o-ink)}
.oe-focinho{width:96px;height:66px;border-radius:36px;background:var(--o-rosa);display:flex;align-items:center;justify-content:center;gap:14px;margin:0 0 22px;animation:oe-resp 1.6s ease-in-out infinite}
.oe-focinho i{width:15px;height:21px;border-radius:50%;background:#8C2A45}
@keyframes oe-resp{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
.oe-rodape{padding-top:14px;font-size:12px;color:var(--o-faint);font-weight:700;text-align:center}
.oe-fora{padding:14px 0 0}
@media (min-width:768px){
  .oe-bola{left:-200px;top:-280px;width:780px;height:780px}
  .oe-tela{width:492px;justify-content:center;padding:40px 16px}
  .oe-marca{flex:0 0 auto;min-height:0;padding:0 0 30px}
  .oe-cartao{padding:28px 28px 26px}
  .oe-fundo:not(.oe-entrar) .oe-cartao{margin:0}
}
@media (prefers-reduced-motion:reduce){.oe-env,.oe-focinho,.oe-marca,.oe-cartao,.oe-ok,.oe-ok path{animation:none}}
`;
