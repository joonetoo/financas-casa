import React, { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, ShieldCheck, Download, Upload, History, Table2, ArrowUpDown, CalendarDays, Contrast, LayoutGrid, LogOut, Trash2, X, Undo2, Sparkles } from "./visual/Icone.jsx";
import { nuvem, registrar, ultimaFoto } from "./pessoal/nuvem.js";
import { usePrefs, usePilula, IconeOink } from "./tema.jsx";
import { VERSAO_ATUAL } from "./AvisoVersao.jsx";
import { Cenario } from "./visual/Quintal.jsx";

// "versão 5 · 19/12/2026": o número é o do visual (o 5 é o Oink novo de dezembro de 2026) e a data é a da
// publicação que este aparelho está usando (sai do carimbo do build), pra saber se o aparelho já atualizou
const VERSAO_TEXTO = "versão 5" + (/^\d{8}/.test(VERSAO_ATUAL) ? ` · ${VERSAO_ATUAL.slice(6, 8)}/${VERSAO_ATUAL.slice(4, 6)}/${VERSAO_ATUAL.slice(0, 4)}` : "");
import { supabase } from "./supa.js";
import { casaValida } from "./sinc.js";
import { docValido as pessoalValido } from "./pessoal/logica.js";
import { docValido as investValido } from "./invest/logica.js";
import { calcValido } from "./invest/calc.js";
import { PREFIXO_ANTONIO } from "./perfil.js";
import { esperarTudoSalvo } from "./salvamento.js";

// Configurações do app todo. Regras de segurança (skill zero-data-loss):
//  - restaurar e "começar do zero" SEMPRE guardam antes uma cópia do que existe
//    (linha "<chave>-antes-<ação>-<data>") e mostram "Desfazer" depois;
//  - restaurar mostra o que vai ser trocado e pede confirmação;
//  - começar do zero pede confirmação duas vezes.

const p2 = (n) => String(n).padStart(2, "0");
const agoraTxt = () => {
  const d = new Date();
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
};
const hojeTxt = () => agoraTxt().slice(0, 10);
const diaLocal = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
};
const dataCurta = (d) => (d === hojeTxt() ? "hoje" : d.split("-").reverse().join("/"));
const DESFAZER_KEY = "oink-desfazer";
const DESFAZER_EVENTO = "oink-desfazer-mudou"; // o aviso relê a anotação sem recarregar a página

function baixar(nome, conteudo, tipo = "application/json") {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// chaveCasa/chaveInvest/chaveCalc vazias (conta do Antonio): essas abas nem são lidas
async function lerAbas(chaveCasa, chavePessoal, chaveInvest, chaveCalc) {
  const nada = { value: null };
  const [casa, pessoal, invest, calc] = await Promise.all([chaveCasa ? nuvem.get(chaveCasa) : nada, nuvem.get(chavePessoal),
    chaveInvest ? nuvem.get(chaveInvest) : nada, chaveCalc ? nuvem.get(chaveCalc) : nada]);
  if (casa.failed || pessoal.failed || invest.failed || calc.failed) throw new Error("sem conexão");
  return { casa: casa.value, pessoal: pessoal.value, invest: invest.value, calc: calc.value };
}

// De quem é a linha: só pelo começo do nome (as cópias de teste e beta seguem a mesma regra)
const donoDaChave = (chave) => (String(chave || "").startsWith(PREFIXO_ANTONIO) ? "antonio" : "joel");
const VALIDA = { casa: casaValida, pessoal: pessoalValido, invest: investValido, calc: calcValido };

// O backup pode entrar nesta conta? Devolve o motivo da recusa, ou "" se pode.
export function motivoParaRecusar(arquivo, chavePessoal) {
  const abas = arquivo.abas;
  const minhaConta = donoDaChave(chavePessoal);
  const doArquivo = abas.pessoal?.chave ? donoDaChave(abas.pessoal.chave)
    : (abas.casa?.dados || abas.invest?.dados || abas.calc?.dados) ? "joel" : null; // Casa/Investimentos só existem na conta do Joel
  if (doArquivo && doArquivo !== minhaConta) {
    return `Esse backup é da conta ${doArquivo === "antonio" ? "do Antonio" : "do Joel"} e não pode entrar nesta. Nada foi mudado.`;
  }
  const estranha = Object.keys(VALIDA).find((k) => abas[k]?.dados != null && !VALIDA[k](abas[k].dados));
  if (estranha) {
    const nomes = { casa: "Contas da casa", pessoal: "Minhas contas", invest: "Investimentos", calc: "Calculadora" };
    return `A parte “${nomes[estranha]}” desse arquivo está num formato que o app não reconhece (arquivo estragado ou mexido?). Nada foi mudado.`;
  }
  return "";
}

function csvMinhasContas(doc) {
  const cat = Object.fromEntries((doc.categorias || []).map((c) => [c.id, c.nome]));
  const q = (t) => `"${String(t ?? "").replace(/"/g, '""')}"`;
  const linhas = [["Data", "Descrição", "Categoria", "Tipo", "Valor", "Pago", "Parcela", "Observação"].map(q).join(";")];
  for (const l of [...(doc.lancamentos || [])].sort((a, b) => (a.data < b.data ? -1 : 1))) {
    linhas.push([
      l.data.split("-").reverse().join("/"), l.desc, cat[l.catId] || "", l.tipo === "receita" ? "Receita" : "Despesa",
      (l.tipo === "receita" ? "" : "-") + Number(l.valor).toFixed(2).replace(".", ","), l.pago ? "Sim" : "Não",
      l.serie?.tipo === "parcela" ? `${l.serie.n}/${l.serie.total}` : l.serie?.tipo === "fixo" ? "Todo mês" : "", l.obs || "",
    ].map(q).join(";"));
  }
  return "﻿" + linhas.join("\r\n");
}

const guardarDesfazer = (info) => {
  try {
    sessionStorage.setItem(DESFAZER_KEY, JSON.stringify(info));
  } catch (e) { /* sem desfazer automático, mas a cópia existe */ }
};

// guarda o que existe hoje numa linha à parte e troca pelo novo; depois recarrega.
// Ordem que importa:
//  1. grava TODAS as cópias "-antes-" (falhou aqui → nada foi mudado);
//  2. já deixa o "Desfazer" anotado, ANTES de trocar qualquer coisa;
//  3. troca uma linha por vez. Se cair no meio, o erro sai com `.parcial`
//     dizendo o que foi trocado, o que ficou sem confirmação e o que nem
//     começou — e o aviso com "Desfazer" aparece na hora;
//  4. só no fim, com tudo trocado, roda `aoConcluir` e recarrega.
// "Tentar de novo" depois de uma troca que parou no meio: as linhas já estão
// meio trocadas, então copiar de novo guardaria o estado ERRADO como "antes".
// Por isso, se existe uma anotação parcial do mesmo tipo (ainda no prazo do
// aviso), as cópias originais dela são reaproveitadas — o Desfazer continua
// voltando pro estado de ANTES DE TUDO.
async function trocarComCopia(trocas, motivo, aoConcluir) {
  const carimbo = agoraTxt();
  const anterior = lerDesfazer();
  const jaCopiadas = anterior && anterior.parcial && anterior.motivo === motivo && Array.isArray(anterior.copias)
    ? anterior.copias.filter((c) => c && c.chave && c.idCopia) : [];
  const jaTem = (chave) => jaCopiadas.some((c) => c.chave === chave);
  const copias = [...jaCopiadas];
  try {
    for (const { chave } of trocas) {
      if (jaTem(chave)) continue; // a cópia de antes de tudo já existe: não copia o estado meio trocado
      const atual = await nuvem.get(chave);
      if (atual.failed) throw new Error("sem conexão");
      const idCopia = `${chave}-antes-${motivo}-${carimbo}`;
      if (atual.value) {
        await nuvem.set(idCopia, atual.value);
        copias.push({ chave, idCopia });
      }
    }
  } catch (e) {
    // nada foi trocado NESTA tentativa; se havia uma troca pela metade, ela continua (e o Desfazer dela também)
    if (jaCopiadas.length) e.aindaParcial = true;
    throw e;
  }
  const quando = Date.now();
  guardarDesfazer({ motivo, quando, copias, parcial: true });
  const nome = (t) => t.nome || t.chave;
  for (let i = 0; i < trocas.length; i++) {
    try {
      await nuvem.set(trocas[i].chave, trocas[i].novo);
    } catch (e) {
      // a troca que falhou pode ter chegado mesmo assim (resposta perdida):
      // o Desfazer cobre ela, as anteriores e o que já vinha de uma tentativa
      // anterior; as que nem começaram ficam fora.
      const tentadas = trocas.slice(0, i + 1).map((t) => t.chave);
      guardarDesfazer({ motivo, quando, parcial: true, copias: copias.filter((c) => tentadas.includes(c.chave) || jaTem(c.chave)) });
      window.dispatchEvent(new Event(DESFAZER_EVENTO));
      const erro = new Error("troca pela metade");
      erro.parcial = { feitas: trocas.slice(0, i).map(nome), incerta: nome(trocas[i]), faltaram: trocas.slice(i + 1).map(nome) };
      throw erro;
    }
  }
  guardarDesfazer({ motivo, quando, copias });
  try {
    if (aoConcluir) aoConcluir();
  } catch (e) { /* o registro é um extra: a troca já foi feita */ }
  window.location.reload();
}

// Aviso que aparece depois de restaurar / começar do zero, com "Desfazer"
const lerDesfazer = () => {
  try {
    const i = JSON.parse(sessionStorage.getItem(DESFAZER_KEY) || "null");
    return i && Date.now() - i.quando < 10 * 60 * 1000 ? i : null;
  } catch (e) {
    return null;
  }
};

export function AvisoDesfazerGeral() {
  const [info, setInfo] = useState(lerDesfazer);
  const [trabalhando, setTrabalhando] = useState(false);
  // troca que parou no meio: a página não recarrega, então o aviso é chamado por aqui
  useEffect(() => {
    const reler = () => setInfo(lerDesfazer());
    window.addEventListener(DESFAZER_EVENTO, reler);
    return () => window.removeEventListener(DESFAZER_EVENTO, reler);
  }, []);
  if (!info) return null;
  const fechar = () => {
    try { sessionStorage.removeItem(DESFAZER_KEY); } catch (e) { /* nada */ }
    setInfo(null);
  };
  const desfazer = async () => {
    setTrabalhando(true);
    try {
      for (const c of info.copias) {
        const r = await nuvem.get(c.idCopia);
        if (r.failed || !r.value) throw new Error("cópia não encontrada");
        await nuvem.set(c.chave, r.value);
      }
      sessionStorage.removeItem(DESFAZER_KEY);
      window.location.reload();
    } catch (e) {
      setTrabalhando(false);
      alert("Não consegui desfazer agora (sem internet?). Tente de novo — a cópia continua guardada.");
    }
  };
  const txt = info.parcial
    ? (info.motivo === "restaurar" ? "A restauração parou no meio." : "Não deu pra confirmar se apagou.")
    : info.motivo === "restaurar" ? "Backup restaurado." : "Lançamentos apagados.";
  // o estilo mora aqui, junto do aviso: ele aparece em qualquer aba, não só
  // com as Configurações abertas (antes o CSS só existia lá dentro)
  return (
    <>
      <style>{`
        .cf-aviso{position:fixed;left:0;right:0;top:calc(12px + env(safe-area-inset-top));z-index:90;width:fit-content;max-width:min(560px,calc(100vw - 24px));margin:0 auto;
          display:flex;align-items:center;gap:8px;background:var(--o-ink);color:var(--o-bg);border-radius:28px;padding:8px 8px 8px 18px;
          font:800 14px/1.35 'Nunito',sans-serif;box-shadow:var(--o-sombra-flut);animation:cf-aviso-chega .4s var(--o-chega)}
        @keyframes cf-aviso-chega{from{opacity:0;transform:translateY(-14px)}}
        .cf-aviso > span{flex:1;min-width:0;padding:4px 0}
        .cf-aviso button{flex-shrink:0;height:36px;border:none;border-radius:18px;background:var(--o-lima);color:var(--o-lima-ink);font:900 13px 'Nunito',sans-serif;
          padding:0 14px;cursor:pointer;display:inline-flex;gap:6px;align-items:center;white-space:nowrap}
        .cf-aviso button:disabled{opacity:.6;cursor:default}
        .cf-aviso .cf-aviso-x{width:36px;padding:0;justify-content:center;border-radius:50%;background:transparent;color:var(--o-bg)}
        .cf-aviso button:focus-visible{outline:2px solid var(--o-bg);outline-offset:2px}
        @media (prefers-reduced-motion:reduce){.cf-aviso{animation:none}}
      `}</style>
      <div className="cf-aviso" role="status">
        <span>{txt} O que tinha antes ficou guardado.</span>
        <button onClick={desfazer} disabled={trabalhando}><Undo2 size={16} /> {trabalhando ? "Desfazendo…" : "Desfazer"}</button>
        <button className="cf-aviso-x" aria-label="Fechar aviso" onClick={fechar}><X size={16} /></button>
      </div>
    </>
  );
}

// Uma linha de um card: quadradinho de cor suave com o ícone, título, subtítulo e o controle à direita.
function Item({ titulo, sub, children, onClick, icone: Icone, tinta }) {
  const quadro = Icone ? <span className={"cf-qd " + tinta} aria-hidden="true"><Icone size={19} strokeWidth={2} /></span> : null;
  const texto = <div className="cf-item-txt"><b>{titulo}</b>{sub && <small>{sub}</small>}</div>;
  return onClick
    ? <button className="cf-item cf-item-bt" onClick={onClick}>{quadro}{texto}{children || <ChevronRight size={16} strokeWidth={2.4} className="cf-seta" aria-hidden="true" />}</button>
    : <div className="cf-item">{quadro}{texto}{children}</div>;
}

// Mini pílula de opções. A pílula escura desliza até a opção escolhida (só visual: quem guarda a escolha é o onChange).
function Seg({ opcoes, valor, onChange, rotulo }) {
  const [caixaRef, pilula] = usePilula([valor]);
  return (
    <div className={"cf-seg" + (pilula.opacity === 1 ? " cf-seg-ok" : "")} role="radiogroup" aria-label={rotulo} ref={caixaRef}>
      <span className="cf-seg-pil" data-pilula aria-hidden="true" style={pilula} />
      {opcoes.map(([k, t]) => (
        <button key={k} role="radio" aria-checked={valor === k} className={valor === k ? "on" : ""} data-on={valor === k ? "1" : undefined} onClick={() => onChange(k)}>{t}</button>
      ))}
    </div>
  );
}

export default function Configuracoes({ chaveCasa, chavePessoal, chaveInvest, chaveCalc, larga, onFechar }) {
  // conta só com a Minhas contas (a do Antonio): sem Casa e sem Investimentos em lugar nenhum desta tela
  const soPessoal = !chaveCasa && !chaveInvest;
  // sair deste aparelho: toca 2x pra confirmar (o primeiro toque só "arma" por 4s)
  const [sairArmado, setSairArmado] = useState(false);
  const [emailEntrada, setEmailEntrada] = useState("");
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEmailEntrada(data?.session?.user?.email || ""));
  }, []);
  useEffect(() => {
    if (!sairArmado) return;
    const t = setTimeout(() => setSairArmado(false), 4000);
    return () => clearTimeout(t);
  }, [sairArmado]);
  // antes de sair, espera tudo que foi editado chegar na nuvem: sair com algo sem salvar
  // perderia essa edição (sem a entrada, o app não consegue mais gravar)
  const [saindo, setSaindo] = useState(false);
  const tocarSair = async () => {
    if (saindo) return;
    if (!sairArmado) { setSairArmado(true); return; }
    setSaindo(true);
    const salvo = await esperarTudoSalvo(6000);
    if (!salvo) {
      setSaindo(false);
      setSairArmado(false);
      setMsg("Ainda tem alteração que não chegou na nuvem (sem internet?). Não saí, pra ela não se perder: espere o “Erro ao salvar” sumir e tente de novo.");
      return;
    }
    await supabase.auth.signOut({ scope: "local" });
  };
  const [prefs, setPref] = usePrefs();
  const [msg, setMsg] = useState("");
  const [exportando, setExportando] = useState(false);
  const [restaurar, setRestaurar] = useState(null); // { nome, dados }
  const [zeroArmado, setZeroArmado] = useState(0); // 0, 1 (1º toque), 2 (confirmação final)
  const [ocupado, setOcupado] = useState(false);
  const arquivoRef = useRef(null);
  const zeroTimer = useRef(null);

  useEffect(() => () => clearTimeout(zeroTimer.current), []);
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onFechar]);

  // "Último backup" (2026-12-18): pergunta ao cofre quando chegou a última foto do dia
  // (vale pra todos os aparelhos). Enquanto pergunta, ou se não der, usa a marca deste aparelho.
  const [backupNoCofre, setBackupNoCofre] = useState(null);
  useEffect(() => {
    let vivo = true;
    const chaves = [chavePessoal, chaveCasa].filter(Boolean);
    Promise.all(chaves.map(ultimaFoto)).then((rs) => {
      if (!vivo || rs.some((r) => r.failed)) return;
      const d = rs.filter((r) => r.quando).map((r) => diaLocal(r.quando)).sort().pop();
      setBackupNoCofre(d ? dataCurta(d) : "ainda não feito");
    });
    return () => { vivo = false; };
  }, [chavePessoal, chaveCasa]);
  const ultimoBackup = backupNoCofre || (() => {
    try {
      const a = localStorage.getItem(`fc-backup:${chavePessoal}`);
      const b = chaveCasa ? localStorage.getItem(`fc-last-backup-date:${chaveCasa}`) : null;
      const d = [a, b].filter(Boolean).sort().pop();
      if (!d) return "ainda não feito neste aparelho";
      return `${dataCurta(d)} (neste aparelho)`;
    } catch (e) {
      return "—";
    }
  })();

  const falhou = (e) => {
    setOcupado(false);
    if (e && e.parcial) {
      // caiu DEPOIS de começar a trocar: dizer exatamente o que aconteceu
      const { feitas, incerta, faltaram } = e.parcial;
      setRestaurar(null);
      setZeroArmado(0);
      setMsg([
        "Parou no meio — a internet caiu?",
        feitas.length ? `Já trocado: ${feitas.join(", ")}.` : "",
        `Sem confirmação (pode ter trocado ou não): ${incerta}.`,
        faltaram.length ? `Não trocado: ${faltaram.join(", ")}.` : "",
        "O que tinha antes ficou guardado: toque em “Desfazer” no aviso do topo pra voltar como estava, ou tente de novo.",
      ].filter(Boolean).join(" "));
      return;
    }
    if (e && e.aindaParcial) {
      setMsg("Não consegui agora — confira a internet e tente de novo. A troca anterior continua pela metade; o “Desfazer” do aviso do topo ainda vale.");
      return;
    }
    setMsg("Não consegui agora — confira a internet e tente de novo. Nada foi mudado.");
  };

  const backupTudo = async () => {
    setOcupado(true);
    try {
      const abas = await lerAbas(chaveCasa, chavePessoal, chaveInvest, chaveCalc);
      const arquivo = { app: "oink", versao: 1, criadoEm: new Date().toISOString(), abas: {
        ...(chaveCasa ? { casa: { chave: chaveCasa, dados: abas.casa } } : {}), pessoal: { chave: chavePessoal, dados: abas.pessoal },
        ...(abas.invest ? { invest: { chave: chaveInvest, dados: abas.invest } } : {}),
        ...(abas.calc ? { calc: { chave: chaveCalc, dados: abas.calc } } : {}) } };
      baixar(`oink-backup-${hojeTxt()}.json`, JSON.stringify(arquivo, null, 2));
      setMsg("Backup baixado. Guarde o arquivo num lugar seguro (Drive, e-mail…).");
    } catch (e) { falhou(e); }
    setOcupado(false);
  };

  const exportar = async (qual, formato) => {
    setOcupado(true);
    try {
      const abas = await lerAbas(chaveCasa, chavePessoal, chaveInvest, null);
      if (qual === "pessoal" && formato === "csv") {
        baixar(`oink-minhas-contas-${hojeTxt()}.csv`, csvMinhasContas(abas.pessoal || {}), "text/csv;charset=utf-8");
      } else {
        const dados = abas[qual];
        const nomes = { casa: "contas-da-casa", pessoal: "minhas-contas", invest: "investimentos" };
        baixar(`oink-${nomes[qual]}-${hojeTxt()}.json`, JSON.stringify(dados, null, 2));
      }
      setExportando(false);
      setMsg("Arquivo baixado.");
    } catch (e) { falhou(e); }
    setOcupado(false);
  };

  const escolherArquivo = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (j?.app !== "oink" || !j.abas || typeof j.abas !== "object" || (!j.abas.casa?.dados && !j.abas.pessoal?.dados && !j.abas.invest?.dados && !j.abas.calc?.dados)) {
        setMsg("Esse arquivo não é um backup do Oink (use o arquivo de “Baixar backup de tudo”).");
        return;
      }
      const recusa = motivoParaRecusar(j, chavePessoal);
      if (recusa) {
        setMsg(recusa);
        return;
      }
      if (soPessoal && !j.abas.pessoal?.dados) {
        setMsg("Esse backup não tem a Minhas contas, então não tem nada pra restaurar aqui.");
        return;
      }
      setRestaurar({ nome: f.name, dados: j });
    } catch (err) {
      setMsg("Não consegui ler esse arquivo.");
    }
  };

  const confirmarRestaurar = async () => {
    setOcupado(true);
    try {
      const a = restaurar.dados.abas;
      const trocas = [];
      if (a.casa?.dados && chaveCasa) trocas.push({ chave: chaveCasa, novo: a.casa.dados, nome: "Contas da casa" });
      if (a.pessoal?.dados) trocas.push({ chave: chavePessoal, novo: a.pessoal.dados, nome: "Minhas contas" });
      // backups antigos não têm investimentos: aí a aba Investimentos fica como está
      if (a.invest?.dados && chaveInvest) trocas.push({ chave: chaveInvest, novo: a.invest.dados, nome: "Investimentos" });
      // a Calculadora entrou no backup em 2026-12-18: backups de antes não têm, e ela fica como está
      if (a.calc?.dados && chaveCalc) trocas.push({ chave: chaveCalc, novo: a.calc.dados, nome: "Calculadora" });
      const nomeArquivo = restaurar.nome;
      // só entra no registro de atividades depois que TUDO foi trocado
      await trocarComCopia(trocas, "restaurar", () =>
        registrar(chavePessoal, { acao: "geral:restaurou", resumo: `Você restaurou o backup ${nomeArquivo}` }));
    } catch (e) { falhou(e); }
  };

  const tocarZero = async () => {
    clearTimeout(zeroTimer.current);
    if (zeroArmado < 2) {
      setZeroArmado(zeroArmado + 1);
      zeroTimer.current = setTimeout(() => setZeroArmado(0), 5000);
      return;
    }
    setOcupado(true);
    try {
      const r = await nuvem.get(chavePessoal);
      if (r.failed) throw new Error("sem conexão");
      const atual = r.value || { v: 1, categorias: [], lancamentos: [] };
      const quantos = atual.lancamentos?.length || 0;
      const { takeone, ...resto } = atual; // sem lançamentos, o que o app lembrava do TakeOne também sai (senão a conta renasceria)
      // só entra no registro de atividades depois que a troca deu certo
      await trocarComCopia([{ chave: chavePessoal, novo: { ...resto, lancamentos: [] }, nome: "Minhas contas" }], "zerar", () =>
        registrar(chavePessoal, { acao: "geral:zerou", resumo: `Você apagou todos os ${quantos} lançamentos de Minhas contas (as categorias ficaram)` }));
    } catch (e) { falhou(e); }
  };

  const abrirNaAba = (tela) => {
    window.dispatchEvent(new CustomEvent("oink-aba", { detail: "pessoal" }));
    window.dispatchEvent(new CustomEvent("oink-abrir", { detail: tela }));
    onFechar();
  };

  const zeroTxt = ["Apagar", "Tem certeza?", "Toque de novo pra apagar"][zeroArmado];

  return (
    <div className={"cf-tela" + (larga ? " cf-larga" : "")}>
      <Cenario tipo="faixa" larga={larga} />
      {/* o visual desta tela mora em src/visual/config.js e em src/visual/quintal.js */}
      <div className="cf-in">
        <div className="cf-topo">
          <button className="cf-ib" aria-label="Voltar" onClick={onFechar}><ChevronLeft size={19} strokeWidth={2.2} /></button>
          <h1>Configurações</h1>
        </div>

        <div className="cf-status"><ShieldCheck size={24} strokeWidth={2} aria-hidden="true" /><div><b>Backup automático ligado</b><small>Último: {ultimoBackup} · uma cópia por dia, guardada no cofre</small></div></div>

        <div className="cf-grade">
          <div>
            <div className="cf-sec">Seus dados</div>
            <div className="cf-caixa">
              <Item icone={Download} tinta="ceu" titulo="Baixar backup de tudo" sub={soPessoal ? "Suas Minhas contas num arquivo só" : "Contas da casa, Minhas contas, Investimentos e Calculadora num arquivo só"}>
                <button className="cf-bt-verde" disabled={ocupado} onClick={backupTudo}>Baixar</button>
              </Item>
              <Item icone={Table2} tinta="lilas" titulo="Exportar uma aba" sub="Escolha a aba e o formato (pra levar pra outro app ou planilha)" onClick={() => setExportando(true)} />
              <Item icone={Upload} tinta="pessego" titulo="Restaurar de um arquivo" sub="Usa um arquivo de “Baixar backup de tudo” · pede confirmação e dá pra desfazer" onClick={() => arquivoRef.current?.click()} />
              <Item icone={History} tinta="manteiga" titulo="Registro de atividades" sub="Tudo que foi lançado, mudado ou apagado" onClick={() => abrirNaAba("atividades")} />
            </div>
            <input ref={arquivoRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={escolherArquivo} />
          </div>

          <div>
            <div className="cf-sec">Preferências (neste aparelho)</div>
            <div className="cf-caixa">
              <Item icone={ArrowUpDown} tinta="salvia" titulo="Ordem dos lançamentos" sub="Pela data">
                <Seg rotulo="Ordem" valor={prefs.ordem} onChange={(v) => setPref("ordem", v)} opcoes={[["crescente", "Crescente"], ["decrescente", "Decrescente"]]} />
              </Item>
              <Item icone={CalendarDays} tinta="ceu" titulo="Período padrão" sub="O que aparece ao abrir o app">
                <Seg rotulo="Período padrão" valor={prefs.periodo} onChange={(v) => setPref("periodo", v)} opcoes={[["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"]]} />
              </Item>
              <Item icone={Contrast} tinta="lilas" titulo="Aparência">
                <Seg rotulo="Aparência" valor={prefs.aparencia} onChange={(v) => setPref("aparencia", v)} opcoes={[["escuro", "Escuro"], ["claro", "Claro"], ["auto", "Auto"]]} />
              </Item>
              <Item icone={LayoutGrid} tinta="rosa" titulo="Categorias" sub="Criar, editar, arquivar" onClick={() => abrirNaAba("categorias")} />
            </div>

            <div className="cf-sec">Este aparelho</div>
            <div className="cf-caixa">
              <Item icone={Sparkles} tinta="manteiga" titulo="Novidades" sub="O que mudou na última versão" onClick={() => window.dispatchEvent(new Event("oink-novidades"))} />
              <Item icone={LogOut} tinta="menta" titulo="Sair deste aparelho" sub={emailEntrada ? `Entrou como ${emailEntrada} · pra voltar, é só pedir o link de novo` : "Pra voltar, é só pedir o link de novo"}>
                <button className={"cf-bt-perigo" + (sairArmado ? " armado" : "")} disabled={saindo} onClick={tocarSair}>{saindo ? "Salvando…" : sairArmado ? "Toque de novo pra sair" : "Sair"}</button>
              </Item>
            </div>

            <div className="cf-sec">Começar do zero</div>
            <div className="cf-caixa">
              <Item icone={Trash2} tinta="coral" titulo="Apagar os lançamentos de Minhas contas" sub={soPessoal ? "As categorias ficam. Guarda uma cópia antes e dá pra desfazer." : "As categorias ficam. Guarda uma cópia antes e dá pra desfazer. (Pra aba da casa, use o botão no fim dela.)"}>
                <button className={"cf-bt-perigo" + (zeroArmado ? " armado" : "")} disabled={ocupado} onClick={tocarZero}>{zeroTxt}</button>
              </Item>
            </div>
          </div>
        </div>

        {msg && <div className="cf-msg" role="status"><span>{msg}</span><button aria-label="Fechar" onClick={() => setMsg("")}><X size={16} /></button></div>}

        <div className="cf-fim"><IconeOink size={56} /><div className="oink-logo">oink<i>.</i></div><div>suas contas sem susto</div><div className="cf-versao">{VERSAO_TEXTO}</div><small className="cf-credito">Ícones Solar, de 480 Design (CC BY 4.0)</small></div>
      </div>

      {exportando && (
        <div className="cf-modal-fundo" onClick={() => setExportando(false)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Exportar uma aba">
            <h2>Exportar uma aba</h2>
            <div className="cf-opcoes">
              <button disabled={ocupado} onClick={() => exportar("pessoal", "csv")}>Minhas contas · planilha (Excel) <Download size={16} /></button>
              <button disabled={ocupado} onClick={() => exportar("pessoal", "json")}>Minhas contas · arquivo de dados <Download size={16} /></button>
              {chaveCasa && <button disabled={ocupado} onClick={() => exportar("casa", "json")}>Contas da casa · arquivo de dados <Download size={16} /></button>}
              {chaveInvest && <button disabled={ocupado} onClick={() => exportar("invest", "json")}>Investimentos · arquivo de dados <Download size={16} /></button>}
            </div>
            <div className="cf-linha-bts"><button className="cf-b-sec" onClick={() => setExportando(false)}>Fechar</button></div>
          </div>
        </div>
      )}

      {restaurar && (
        <div className="cf-modal-fundo" onClick={() => !ocupado && setRestaurar(null)}>
          <div className="cf-modal" onClick={(e) => e.stopPropagation()} role="alertdialog" aria-label="Restaurar backup">
            <h2>Restaurar este backup?</h2>
            <p>O arquivo <b>{restaurar.nome}</b> foi feito em <b>{new Date(restaurar.dados.criadoEm).toLocaleString("pt-BR")}</b>.
              Ele vai <b>trocar</b> {[chaveCasa && restaurar.dados.abas.casa?.dados && "Contas da casa", restaurar.dados.abas.pessoal?.dados && "Minhas contas", chaveInvest && restaurar.dados.abas.invest?.dados && "Investimentos", chaveCalc && restaurar.dados.abas.calc?.dados && "Calculadora"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " e $1")} pelo que está no arquivo.</p>
            <p>O que existe hoje fica guardado numa cópia, e aparece um botão “Desfazer” logo depois.</p>
            <div className="cf-linha-bts">
              <button className="cf-b-sec" disabled={ocupado} onClick={() => setRestaurar(null)}>Cancelar</button>
              <button className="cf-b-verm" disabled={ocupado} onClick={confirmarRestaurar}>{ocupado ? "Restaurando…" : "Restaurar"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
