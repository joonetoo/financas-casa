import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from "react";
import { Carregando, SemInternet } from "./tema.jsx";
import { registrarSalvamento } from "./salvamento.js";
import { Pisca, Enfeite, LogoPorco, LogoTexto } from "./festas/Epoca.jsx";
import Porquinho, { humorDoMes } from "./visual/Porquinho.jsx";
import { NumeroRola } from "./visual/NumeroRola.jsx";
import { registrar, enviarFila } from "./pessoal/nuvem.js";
import { lerValor } from "./pessoal/logica.js";
import { mudancasCasa } from "./casaMudancas.js";
import { contasFixasDoMes, ultimosLancamentos } from "./casaResumo.js";
import {
  comLimiteOuErro, comSinal, erroDeGravacao, podeTerChegado, acharMinhaGravacao, lembrarTentativa,
  idDaCopiaDeConflito, decidirLinhaLida, casaValida, legadoValido, valorDoCampoEditavel,
} from "./sinc.js";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Home as HomeIcon,
  X,
  Check,
  Eye,
  EyeOff,
  CalendarPlus,
  Pencil,
  Settings,
  TresPontos,
  Lock,
  Icone,
  nomeCatCasa,
} from "./visual/Icone.jsx";
import { supabase } from "./supa.js";

/* ------------------------------------------------------------------ */
/* Persistência na nuvem (Supabase) — sincroniza entre notebook/celular */
/* ------------------------------------------------------------------ */

// o cliente Supabase (com a entrada/login) mora em supa.js, compartilhado com as outras abas

// Sem internet de verdade (avião, sem sinal), o pedido pro Supabase pode
// demorar bem mais que uma falha normal pra desistir sozinho (às vezes
// minutos) — trava a tela de "carregando" sem nunca chegar no aviso. Isso
// poe um limite de tempo: se não respondeu em 6s, trata como falha (nunca
// como "vazio" — só entra no tri-state por cima de um resultado já pronto).
const comLimite = (prom, ms = 6000) => Promise.race([prom, new Promise((r) => setTimeout(() => r({ limite: true }), ms))]);

const storage = {
  // Importante: distingue "linha realmente não existe" (data null, sem error)
  // de "falha ao buscar" (error, ou exceção de rede) — os dois casos NÃO podem
  // ser tratados igual, senão uma instabilidade de rede vira "banco vazio" e
  // acaba sobrescrevendo dados reais com a semente/vazio (já aconteceu).
  async get(key) {
    try {
      const res = await comLimite(
        supabase.from("app_data").select("data, updated_at").eq("id", key).maybeSingle()
      );
      if (res.limite) return { failed: true };
      const { data, error } = res;
      if (error) return { failed: true };
      if (!data) return { value: null };
      return { value: JSON.stringify(data.data), updatedAt: data.updated_at };
    } catch (e) {
      console.error("Falha ao carregar do Supabase", e);
      return { failed: true };
    }
  },
  // Lança erro se a gravação falhar — quem chama precisa saber, senão uma
  // edição fica só na memória enquanto o app finge que salvou.
  // Gravações têm limite de tempo: estourou, o pedido é cancelado de verdade
  // e vira falha comum (não trava nem se empilha com a próxima tentativa).
  async set(key, value) {
    const parsed = JSON.parse(value);
    const { error, status } = await comLimiteOuErro((sinal) => comSinal(supabase
      .from("app_data")
      .upsert({ id: key, data: parsed, updated_at: new Date().toISOString() }), sinal));
    if (error) throw erroDeGravacao(error, status);
  },
  // só a "hora da última gravação" da linha (leve) — pra saber se outro
  // aparelho salvou algo desde a última vez que este leu
  async getStamp(key) {
    try {
      const res = await comLimite(supabase.from("app_data").select("updated_at").eq("id", key).maybeSingle());
      if (res.limite) return { failed: true };
      const { data, error } = res;
      if (error) return { failed: true };
      return { updatedAt: data ? data.updated_at : null };
    } catch (e) {
      return { failed: true };
    }
  },
  // Grava SÓ se ninguém gravou desde `esperado` (a hora da versão que este
  // aparelho tem). Sem isso, um aparelho com dados velhos (app aberto há
  // horas no Mac) apagava o que o outro lançou (celular). Devolve
  // {conflict:true} se a linha mudou; lança erro se a rede falhar.
  async setIfUnchanged(key, value, esperado, novoCarimbo) {
    const parsed = JSON.parse(value);
    if (!esperado) {
      const { error, status } = await comLimiteOuErro((sinal) => comSinal(supabase
        .from("app_data")
        .insert({ id: key, data: parsed, updated_at: novoCarimbo }), sinal));
      if (error) {
        if (error.code === "23505") return { conflict: true };
        throw erroDeGravacao(error, status);
      }
      return { ok: true };
    }
    const { data, error, status } = await comLimiteOuErro((sinal) => comSinal(supabase
      .from("app_data")
      .update({ data: parsed, updated_at: novoCarimbo })
      .eq("id", key)
      .eq("updated_at", esperado)
      .select("updated_at"), sinal));
    if (error) throw erroDeGravacao(error, status);
    if (!data || data.length === 0) return { conflict: true };
    return { ok: true };
  },
};

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

const uid = () => Math.random().toString(36).slice(2, 10);

const fmt = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    Number(v) || 0
  );

const sumBy = (arr, key) =>
  (arr || []).reduce((acc, item) => acc + (Number(item[key]) || 0), 0);

/* ------------------------------------------------------------------ */
/* Categorias fixas do sistema (mantidas da planilha original)         */
/* ------------------------------------------------------------------ */

// Uma família só, derivada do verde do app: quatro verdes do escuro ao claro
// para as categorias que mais pesam, depois areia, terracota e verde-azulado.
// Estas cores pintam os chips E as séries do gráfico — a ordem é a mesma, então
// na barra empilhada o bloco escuro embaixo é sempre a maior despesa.
const CATS = [
  { key: "contasCasa", label: "Contas da casa", color: "#3F86D6", icon: "contas", fixed: false, catalog: "contasCasaItems" },
  { key: "servicos", label: "Serviços & assinaturas", color: "#8B5CF6", icon: "servicos", fixed: false, catalog: "servicosItems" },
  { key: "mercado", label: "Mercado", color: "#1FA36A", icon: "mercado", fixed: false },
  { key: "feira", label: "Feira da semana", color: "#E8804F", icon: "feira", fixed: false },
  { key: "combustivel", label: "Combustível / estacionamento", color: "#D6457A", icon: "combustivel", fixed: false },
  { key: "meusGastos", label: "Meu crédito", color: "#D9A55D", icon: "meusgastos", fixed: false },
  { key: "comprasCasa", label: "Compras da casa", color: "#B0417F", icon: "compras", fixed: false },
  { key: "investimentos", label: "Investimentos", color: "#2FA886", icon: "investimentos", fixed: false },
];
const CAT_CONTAS = CATS.find((c) => c.key === "contasCasa");

const VAR_CATS = CATS.filter((c) => !c.fixed);
const ROTULOS_CATS = Object.fromEntries(CATS.map((c) => [c.key, c.label]));

// Estado de uma categoria no mês, em três faixas: folga, apertado (>=85%) e
// acima. Arredonda pra centavos antes de comparar — 1200 - 1200 dá
// -0,0000000001 em ponto flutuante, e era isso que fazia uma categoria
// exatamente no limite aparecer como "-R$ 0,00" em vermelho enquanto outra,
// na mesma situação, aparecia como "+R$ 0,00" em verde.
function budgetState(orcamento, gasto) {
  const resta = Math.round((orcamento - gasto) * 100) / 100;
  const pct = orcamento > 0 ? (gasto / orcamento) * 100 : 0;
  if (resta < 0) return { resta, over: true, word: null, barPct: 100, color: "var(--neg)" };
  if (orcamento > 0 && resta === 0)
    return { resta, over: false, word: "no limite", barPct: 100, color: "var(--warn)" };
  return {
    resta,
    over: false,
    word: null,
    barPct: Math.min(100, pct),
    color: pct >= 85 ? "var(--warn)" : "var(--pos)",
  };
}

// Só aparência (Oink 2.0): a classe da etiqueta colorida sai do MESMO estado de
// cima (verde folga, amarela no limite/>=85%, vermelha acima) e o "R$" some onde
// o espaço é curto. Nada aqui calcula nem grava valor.
const etqDe = (est) => (est.over ? "er" : est.word || est.color === "var(--warn)" ? "av" : "ok");
const semRS = (texto) => String(texto).replace(/^(-?)R\$\s?/, "$1");
// nome curto das categorias nos chips do celular (o nome inteiro continua no Mac e nas listas)
const CAT_CURTO = { servicos: "Serviços", feira: "Feira", combustivel: "Combustível", comprasCasa: "Compras" };

const PERSON_COLORS = { joel: "#4CC38A", antonio: "#7FB0B8" };

/* ------------------------------------------------------------------ */
/* Ícones das categorias (SVG inline, sem dependência externa)         */
/* ------------------------------------------------------------------ */

function CatIcon({ name, size = 15 }) {
  return <Icone nome={nomeCatCasa(name)} size={size} />;
}

/* ------------------------------------------------------------------ */
/* Indicador deslizante (abas, meses, ano, categorias)                 */
/* ------------------------------------------------------------------ */

const SLIDE_TRANSITION =
  "transform .44s cubic-bezier(.66,.01,.24,1.02), width .44s cubic-bezier(.66,.01,.24,1.02), height .44s cubic-bezier(.66,.01,.24,1.02), opacity .2s ease";

function useSlider() {
  const itemRefs = useRef({});
  const firstRef = useRef(true);
  const [style, setStyle] = useState({ opacity: 0 });

  const registerItem = useCallback(
    (key) => (el) => {
      if (el) itemRefs.current[key] = el;
      else delete itemRefs.current[key];
    },
    []
  );

  const update = useCallback((activeKey, animate = true) => {
    const el = itemRefs.current[activeKey];
    if (!el) {
      setStyle((s) => ({ ...s, opacity: 0 }));
      return;
    }
    setStyle({
      opacity: 1,
      width: el.offsetWidth,
      height: el.offsetHeight,
      transform: `translate(${el.offsetLeft}px, ${el.offsetTop}px)`,
      transition: animate ? SLIDE_TRANSITION : "none",
    });
  }, []);

  const sync = useCallback(
    (activeKey) => {
      update(activeKey, !firstRef.current);
      firstRef.current = false;
    },
    [update]
  );

  return { registerItem, style, update, sync };
}

/* Primeiro uso de verdade (nenhuma linha existe): começa com um ano vazio,
   sem meses. A antiga semente com valores reais da planilha saiu (repo público). */

// lançamentos vazios de um mês (uma lista por categoria): usado ao criar mês novo
const emptyLanc = () =>
  VAR_CATS.reduce((acc, c) => {
    acc[c.key] = [];
    return acc;
  }, {});
// VITE_STORAGE_KEY so vale no servidor de teste local (aponta pra uma COPIA
// dos dados, "financas-casa-teste"); no app publicado e sempre a linha real.
// No app BETA (build --mode beta) usa uma cópia própria, "financas-beta-casa".
// No servidor de teste SEM a variável, cai na cópia de teste (nunca na linha
// real) — igual às outras abas (ver Shell.jsx).
export const STORAGE_KEY = import.meta.env.DEV
  ? import.meta.env.VITE_STORAGE_KEY || "financas-casa-teste"
  : import.meta.env.MODE === "beta" ? "financas-beta-casa" : "financas-casa-data-v3";
const STORAGE_KEY_LEGACY = "financas-casa-data-v2";

// Backup diário rotativo: 1x por dia (por dia da semana, guarda até 7
// "fotos" recentes num id separado), sempre a partir de uma leitura que já
// deu certo (nunca de dado que caiu no fallback por falha de rede) — assim,
// se o salvamento principal algum dia sobrescrever algo errado, ainda dá
// pra puxar manualmente um desses backups no Supabase.
// a marca é por linha: o app beta mora no mesmo endereço (joonetoo.github.io)
// e divide esta memória do navegador — sem isso, o backup de um "comia" o do outro.
const BACKUP_DATE_FLAG = `fc-last-backup-date:${STORAGE_KEY}`;
async function backupIfNeeded(goodData) {
  try {
    // data LOCAL (toISOString é UTC: depois das 21h no Brasil já seria amanhã)
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    // foto do dia que ainda não chegou no cofre (sem internet, cofre ocupado) vai agora
    enviarFila(STORAGE_KEY);
    if (localStorage.getItem(BACKUP_DATE_FLAG) === today) return;
    const weekday = new Date().getDay();
    await storage.set(`${STORAGE_KEY}-backup-${weekday}`, JSON.stringify(goodData));
    localStorage.setItem(BACKUP_DATE_FLAG, today);
    // e uma "foto" no cofre app_historico (só ler/acrescentar), igual à Minhas contas:
    // essa ninguém consegue apagar nem sobrescrever pelo app
    registrar(STORAGE_KEY, { acao: "foto", resumo: "Backup do dia", depois: goodData });
  } catch (e) {
    console.error("Falha ao gravar backup diário", e);
  }
}

const yearNow = () => String(new Date().getFullYear());
// texto da nuvem → documento da Casa, ou null se não for JSON ou não tiver o formato da Casa
const lerCasa = (texto) => {
  try {
    const d = JSON.parse(texto);
    return casaValida(d) ? d : null;
  } catch (e) {
    return null;
  }
};
// data e hora LOCAIS pro nome das cópias de segurança: 2026-12-18-213005
const carimboDeArquivo = (d = new Date()) => {
  const p2 = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
};

const blankAno = (label) => ({ id: uid(), label: label || yearNow(), months: [] });

// Nomes dos meses: o "+" cria o mês seguinte sozinho, já com letra maiúscula.
const MESES_NOMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const normMes = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
// "Novembro", "novembro", "Nov" → 10 (ou -1 se não reconhecer)
function indiceMes(label) {
  const n = normMes(label);
  if (!n) return -1;
  const exato = MESES_NOMES.findIndex((m) => normMes(m) === n);
  if (exato >= 0) return exato;
  return n.length >= 3 ? MESES_NOMES.findIndex((m) => normMes(m).startsWith(n.slice(0, 3))) : -1;
}
const mesCurto = (label) => {
  const i = indiceMes(label);
  return i >= 0 ? MESES_NOMES[i].slice(0, 3) : String(label || "");
};

/* ------------------------------------------------------------------ */
/* Pequenos componentes de UI                                          */
/* ------------------------------------------------------------------ */

function EditableAmount({ value, onCommit, align = "right", className = "", mask = false, lapis = false }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value ?? 0));

  useEffect(() => setDraft(String(value ?? 0)), [value]);

  if (editing) {
    return (
      <input
        autoFocus
        type="number"
        step="0.01"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={(e) => {
          // texto que não é número NÃO grava nada (antes virava 0 por cima do
          // valor): o campo só volta pro valor de antes. Vazio/zero continua valendo 0.
          const r = valorDoCampoEditavel(draft, !!(e.target.validity && e.target.validity.badInput));
          if (r.gravar) onCommit(r.valor);
          else setDraft(String(value ?? 0));
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.target.blur();
          if (e.key === "Escape") {
            setDraft(String(value ?? 0));
            setEditing(false);
          }
        }}
        className="fc-input fc-input-amount"
        style={{ textAlign: align }}
      />
    );
  }
  return (
    <button className={"fc-amount-btn fc-tabular " + className} onClick={() => setEditing(true)}>
      {mask ? "••••••" : fmt(value)}
      {lapis && <Pencil size={13} strokeWidth={2.4} aria-hidden="true" className="fc-lapis" />}
    </button>
  );
}

// O balão padrão do recharts é branco com texto preto — no tema escuro ele
// aparece como um retângulo de luz no meio do gráfico. Este usa a superfície
// elevada do app e lista só as categorias com valor no mês (das oito, quase
// sempre a metade está zerada).
function ChartTooltip({ active, payload, label, money }) {
  if (!active || !payload || payload.length === 0) return null;
  const itens = payload.filter((p) => Number(p.value) > 0);
  if (itens.length === 0) return null;
  return (
    <div className="fc-chart-tip">
      <div className="fc-chart-tip-title">{label}</div>
      {itens.map((p) => (
        <div className="fc-chart-tip-row" key={p.dataKey}>
          <span className="fc-chart-tip-dot" style={{ background: p.color }} />
          <span className="fc-chart-tip-name">{p.dataKey}</span>
          <span className="fc-chart-tip-val fc-tabular">{money(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

function TabButton({ active, children, onClick, innerRef }) {
  return (
    <button ref={innerRef} className={"fc-tab" + (active ? " fc-tab-active" : "")} onClick={onClick}>
      {children}
    </button>
  );
}

function AnoSwitcher({
  data,
  activeAnoId,
  openAno,
  addingAno,
  setAddingAno,
  newAnoLabel,
  setNewAnoLabel,
  onConfirmAno,
  registerItem,
  sliderStyle,
}) {
  return (
    <nav className="fc-anos">
      <div className="fc-slide-pill" style={sliderStyle} />
      {data.anos.map((a) => (
        <button
          key={a.id}
          ref={registerItem(a.id)}
          className={"fc-ano-pill" + (a.id === activeAnoId ? " fc-ano-pill-active" : "")}
          onClick={() => openAno(a)}
        >
          {a.label}
        </button>
      ))}
      {addingAno ? (
        <span className="fc-add-month-form">
          <input
            autoFocus
            className="fc-input"
            placeholder="Ex: 2027"
            value={newAnoLabel}
            onChange={(e) => setNewAnoLabel(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onConfirmAno(newAnoLabel)}
          />
          <button className="fc-icon-btn" onClick={() => onConfirmAno(newAnoLabel)} title="Adicionar">
            <ChevronRight size={16} />
          </button>
          <button className="fc-icon-btn" onClick={() => setAddingAno(false)} title="Cancelar">
            <X size={16} />
          </button>
        </span>
      ) : (
        <button className="fc-ano-pill fc-ano-pill-ghost" onClick={() => setAddingAno(true)}>
          <Plus size={12} /> ano
        </button>
      )}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* App principal                                                       */
/* ------------------------------------------------------------------ */

// Só pra ver (conta do Antonio, pedido de 2026-12-10): mostra a Casa sem nada que
// mude dado. Quem tranca de verdade é o banco (supabase-casa-leitura-antonio.sql:
// ele só consegue LER "financas-casa-data-v3"); aqui, além de esconder os botões,
// o app nunca grava, nunca faz backup/foto no cofre e nunca cria semente.
function LinhaVer({ nome, valor, mask, icone }) {
  return (
    <div className="fc-row fc-ledger-row fc-row-ver">
      <span className="fc-ver-nome">{icone}{nome}</span>
      <span className="fc-row-right">
        <span className="fc-ver-valor fc-tabular">{mask ? "••••••" : fmt(valor)}</span>
      </span>
    </div>
  );
}

export default function FinancasCasa({ ativo = true, soLeitura = false, larga = false }) {
  const soLeituraRef = useRef(soLeitura);
  soLeituraRef.current = soLeitura;
  const [data, setData] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [activeAnoId, setActiveAnoId] = useState(null);
  const [activeMonthId, setActiveMonthId] = useState(null);
  const [activeTab, setActiveTab] = useState("resumo");
  const [activeCat, setActiveCat] = useState("mercado");
  const [addingMonth, setAddingMonth] = useState(false);
  const [newMonthLabel, setNewMonthLabel] = useState("");
  const [addingAno, setAddingAno] = useState(false);
  const [newAnoLabel, setNewAnoLabel] = useState("");
  const [lancDesc, setLancDesc] = useState("");
  const [lancValor, setLancValor] = useState("");
  const [confirmDeleteMonthId, setConfirmDeleteMonthId] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const [importArmed, setImportArmed] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState("");
  const [toast, setToast] = useState(null);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [menuAnoId, setMenuAnoId] = useState(null); // ano que o menu do mês está mostrando
  const toastIdRef = useRef(0);
  const importandoRef = useRef(false); // importar em andamento (evita toque duplo)
  const apagandoRef = useRef(false); // "apagar tudo" guardando a cópia (evita toque duplo)
  const [apagando, setApagando] = useState(false);

  const showToast = useCallback((msg, undoFn) => {
    const id = ++toastIdRef.current;
    setToast({ id, msg, undoFn });
    setTimeout(() => {
      setToast((t) => (t && t.id === id ? null : t));
    }, 10000);
  }, []);
  const [hideValues, setHideValues] = useState(() => {
    try {
      return localStorage.getItem("fc-hide-values") === "1";
    } catch (e) {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("fc-hide-values", hideValues ? "1" : "0");
    } catch (e) {}
  }, [hideValues]);

  const money = useCallback((v) => (hideValues ? "••••••" : fmt(v)), [hideValues]);

  const tabSlider = useSlider();
  const yearSlider = useSlider();
  const chipSlider = useSlider();

  useLayoutEffect(() => {
    tabSlider.sync(activeTab);
  }, [activeTab]);
  // botão "+ Lançar" do cabeçalho: leva pra aba Lançamentos e já deixa o
  // cursor no campo Descrição (não grava nada; é só um atalho de tela)
  const lancDescRef = useRef(null);
  // celular: cada lançamento tem os três pontinhos (Editar / Apagar); "Editar" abre a linha com os campos de sempre
  const [menuLinha, setMenuLinha] = useState(null);
  const [linhaEditando, setLinhaEditando] = useState(null);
  const focarLanc = useRef(false);
  useEffect(() => {
    if (activeTab === "lancamentos" && focarLanc.current && lancDescRef.current) lancDescRef.current.focus();
    focarLanc.current = false;
  }, [activeTab]);
  const irLancar = () => {
    if (activeTab === "lancamentos") { if (lancDescRef.current) lancDescRef.current.focus(); return; }
    focarLanc.current = true;
    setActiveTab("lancamentos");
  };
  useLayoutEffect(() => {
    yearSlider.sync(activeAnoId);
  }, [activeAnoId, data?.anos?.length]);
  useLayoutEffect(() => {
    chipSlider.sync(activeCat);
  }, [activeCat, activeTab]);

  // a faixa de categorias agora rola em vez de quebrar linha: traz a ativa pra
  // vista, senão ela some pra fora da tela num celular.
  useEffect(() => {
    const el = document.querySelector(".fc-cat-chips .fc-chip-active");
    if (el) el.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [activeCat, activeTab]);

  const resyncSliders = useCallback(
    (animate = false) => {
      tabSlider.update(activeTab, animate);
      yearSlider.update(activeAnoId, animate);
      chipSlider.update(activeCat, animate);
    },
    [activeTab, activeAnoId, activeCat]
  );

  // As duas escutas abaixo usam sempre a versão mais nova do resync, mas só
  // são ligadas UMA vez. Antes, a cada troca de aba elas eram religadas e a da
  // fonte (que já tinha carregado) rodava na hora, reposicionando a pílula
  // sem animação por cima do deslize — por isso o deslize tinha sumido.
  const resyncRef = useRef(resyncSliders);
  resyncRef.current = resyncSliders;
  // na primeira abertura as pílulas são medidas ainda na tela de "carregando"
  // (sem abas na tela); mede de novo assim que os dados chegam
  // ...e de novo quando a aba Casa volta a aparecer (escondida, tudo mede 0)
  useLayoutEffect(() => {
    if (loaded && ativo) resyncRef.current(false);
  }, [loaded, ativo]);
  useEffect(() => {
    const aoRedimensionar = () => resyncRef.current(false);
    window.addEventListener("resize", aoRedimensionar);
    return () => window.removeEventListener("resize", aoRedimensionar);
  }, []);
  // as abas agora têm a largura do próprio texto: se a letra chegar atrasada
  // (ou a janela do app ainda estiver se arrumando), o botão muda de tamanho
  // e a pílula precisa medir de novo — sem animar, pra nunca cortar um deslize
  const tabsRef = useRef(null);
  useEffect(() => {
    const nav = tabsRef.current;
    if (!loaded || !nav || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => resyncRef.current(false));
    Array.from(nav.children).forEach((f) => { if (!f.classList.contains("fc-slide-pill")) ro.observe(f); });
    return () => ro.disconnect();
  }, [loaded]);

  // a fonte (Sora/Manrope) carrega de forma assíncrona; se o indicador for
  // posicionado antes dela terminar, o texto muda de largura e o indicador
  // fica "preso" no lugar errado — recalcula assim que a fonte estiver pronta.
  useEffect(() => {
    const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    let alive = true;
    ready.then(() => {
      if (alive) resyncRef.current(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  // hora da última gravação que ESTE aparelho conhece; se a nuvem tiver outra,
  // algum outro aparelho salvou depois (ver storage.setIfUnchanged)
  const lastSyncedRef = useRef(null);
  // tem edição feita aqui que ainda não foi pra nuvem?
  const dirtyRef = useRef(false);
  // a próxima mudança de `data` veio da nuvem (carregar/atualizar), não é edição
  const fromServerRef = useRef(false);
  const [conflito, setConflito] = useState(null);
  // a última versão que está NA NUVEM (lida ou gravada daqui): cada gravação boa
  // registra no cofre o que mudou desde ela (só pra quem edita, nunca pro "só ver")
  const ultimoSalvoRef = useRef(null);
  const registrarMudancas = (antes, depois) => {
    if (soLeituraRef.current) return;
    try {
      for (const m of mudancasCasa(antes, depois, ROTULOS_CATS)) registrar(STORAGE_KEY, m);
    } catch (e) {
      console.error("Não consegui montar o registro de atividades da casa", e); // nunca atrapalha a gravação
    }
  };

  const openAno = (ano) => {
    setActiveAnoId(ano.id);
    setActiveMonthId(ano.months[ano.months.length - 1]?.id ?? null);
  };

  // Ao abrir o app, começa no mês de HOJE (se ele existir); senão, no último.
  const abrirMesAtual = (d) => {
    const agora = new Date();
    const semAcento = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const nomes = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
    const ano = d.anos.find((a) => String(a.label).trim() === String(agora.getFullYear()));
    const mes = ano?.months.find((m) => semAcento(m.label) === nomes[agora.getMonth()]);
    if (ano && mes) {
      setActiveAnoId(ano.id);
      setActiveMonthId(mes.id);
    } else {
      openAno(d.anos[d.anos.length - 1]);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      // Sem internet, já se sabe de cara — nem tenta a rede, vai direto pro
      // aviso (senão a tela de "carregando" fica presa até as tentativas
      // abaixo desistirem uma por uma).
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        setLoadError(true);
        return;
      }
      // busca com algumas tentativas: uma instabilidade passageira de rede
      // não pode ser confundida com "banco vazio" (ver storage.get acima).
      let res = await storage.get(STORAGE_KEY);
      for (let tentativa = 0; res.failed && tentativa < 3; tentativa++) {
        await new Promise((r) => setTimeout(r, 800 * (tentativa + 1)));
        res = await storage.get(STORAGE_KEY);
      }
      if (!alive) return;
      if (res.failed) {
        setLoadError(true);
        return;
      }

      // A semente só entra quando a linha GENUINAMENTE não existe (leitura
      // confirmada vazia, e sem a linha antiga também). Linha que existe mas
      // veio num formato estranho → tela de erro, sem `loaded`: assim o
      // salvamento automático nunca grava a semente por cima do que está lá.
      const lerTexto = (t) => {
        try { return JSON.parse(t); } catch (e) { return undefined; }
      };
      let finalData;
      const lido = res.value != null ? lerTexto(res.value) : null;
      const oQueFazer = decidirLinhaLida({ existe: res.value != null, valor: lido }, casaValida);
      if (oQueFazer === "erro") {
        console.error("A linha das contas da casa existe, mas veio num formato inesperado — nada foi gravado.");
        setLoadError("formato");
        return;
      }
      if (oQueFazer === "usar") {
        finalData = lido;
        lastSyncedRef.current = res.updatedAt || null;
        ultimoSalvoRef.current = lido;
        fromServerRef.current = true; // carregar não é editar: não grava nada
        if (!soLeituraRef.current) backupIfNeeded(finalData); // só pra ver: nada de backup nem foto
      } else if (soLeituraRef.current) {
        // só pra ver e a linha não veio (o banco ainda não liberou, ou não existe):
        // mostra o aviso e NUNCA cria semente nem lê a linha antiga
        setLoadError("fechada");
        return;
      } else {
        const legacy = await storage.get(STORAGE_KEY_LEGACY);
        if (!alive) return;
        if (legacy.failed) {
          setLoadError(true);
          return;
        }
        const old = legacy.value != null ? lerTexto(legacy.value) : null;
        const legado = decidirLinhaLida({ existe: legacy.value != null, valor: old }, legadoValido);
        if (legado === "erro") {
          console.error("A linha antiga (v2) existe, mas veio num formato inesperado — nada foi gravado.");
          setLoadError("formato");
          return;
        }
        if (legado === "usar") {
          finalData = { anos: [{ id: uid(), label: yearNow(), months: old.months }] };
        } else {
          finalData = { anos: [blankAno()] }; // primeiro uso de verdade: nenhuma das duas linhas existe
        }
      }
      setData(finalData);
      abrirMesAtual(finalData);
      setLoaded(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Fila serializada de gravação: sem isso, edições rápidas em sequência
  // disparam vários upserts concorrentes e — numa rede instável — o mais
  // antigo pode terminar DEPOIS do mais novo e sobrescrever uma edição mais
  // recente com uma mais velha. Assim, só existe uma gravação em voo por
  // vez; se `data` mudar de novo enquanto ela está em andamento, a próxima
  // gravação dispara assim que a atual terminar, sempre com o estado mais
  // atual (dataRef), nunca em paralelo.
  const dataRef = useRef(data);
  dataRef.current = data;
  const savingRef = useRef(false);
  const pendingSaveRef = useRef(false);
  const retryTimerRef = useRef(null);
  const [saveError, setSaveError] = useState(false);
  // o aviso de "versão nova" pergunta aqui antes de recarregar (src/salvamento.js)
  const saveErrorRef = useRef(false);
  saveErrorRef.current = saveError;
  useEffect(() => registrarSalvamento(() => ({ ocupado: dirtyRef.current || savingRef.current || pendingSaveRef.current, erro: saveErrorRef.current })), []);
  // gravações deste aparelho que ficaram SEM RESPOSTA (rede caiu no meio,
  // estourou o tempo): podem ter chegado na nuvem. Guardadas pra, na hora de
  // um "conflito", reconhecer a própria gravação em vez de acusar outro aparelho.
  const tentativasRef = useRef([]);
  // nome da linha "-conflito-" do conflito em andamento (reaproveitado até resolver)
  const idConflitoRef = useRef(null);

  // Se a gravação falhar (internet caiu etc.), avisa na tela e tenta de novo
  // a cada 5s até conseguir — sempre com o estado mais recente.
  const flushSave = useCallback(async () => {
    if (savingRef.current) {
      pendingSaveRef.current = true;
      return;
    }
    clearTimeout(retryTimerRef.current);
    retryTimerRef.current = null;
    if (soLeituraRef.current) { dirtyRef.current = false; return; } // só pra ver: nunca grava
    if (!dirtyRef.current) return; // nada editado aqui: não grava nada
    savingRef.current = true;
    dirtyRef.current = false; // edições durante a gravação marcam de novo
    const enviado = dataRef.current;
    const json = JSON.stringify(enviado);
    const carimbo = new Date().toISOString();
    const offlineAntes = typeof navigator !== "undefined" && navigator.onLine === false;
    let ok = false;
    let conflito = false;
    try {
      const r = await storage.setIfUnchanged(STORAGE_KEY, json, lastSyncedRef.current, carimbo);
      if (r.conflict) conflito = true;
      else {
        lastSyncedRef.current = carimbo;
        tentativasRef.current = []; // a linha mudou de carimbo: nenhuma antiga chega mais
        idConflitoRef.current = null;
        ok = true;
        registrarMudancas(ultimoSalvoRef.current, enviado);
        ultimoSalvoRef.current = enviado;
      }
    } catch (e) {
      console.error("Falha ao salvar", e);
      dirtyRef.current = true;
      // se PODE ter chegado (rede caiu no meio, tempo estourou), lembra o que foi
      // enviado e com qual carimbo. Sem internet desde antes, ou recusada pelo
      // servidor, comprovadamente não entrou: não ocupa lugar na lista.
      if (podeTerChegado(e, { offlineAntes })) {
        tentativasRef.current = lembrarTentativa(tentativasRef.current, { carimbo, doc: enviado });
      }
    } finally {
      // em conflito, a "vez" de gravar continua presa até ele ser resolvido:
      // senão uma edição feita nesse meio-tempo disparava outra gravação em paralelo
      if (!conflito) savingRef.current = false;
    }
    if (conflito) {
      let regravar = false;
      try {
        regravar = (await resolverConflitoRef.current(json)) === "regravar";
      } catch (e) {
        console.error("Falha ao resolver o conflito", e);
        dirtyRef.current = true;
        setSaveError(true);
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = setTimeout(flushSave, 5000);
      } finally {
        savingRef.current = false;
      }
      if (regravar) flushSave();
      return;
    }
    setSaveError(!ok);
    if (pendingSaveRef.current) {
      pendingSaveRef.current = false;
      flushSave();
    } else if (!ok) {
      retryTimerRef.current = setTimeout(flushSave, 5000);
    }
  }, []);

  // Outro aparelho salvou depois da versão que este tinha, e este também tinha
  // edição. Nunca grava por cima: guarda a versão DESTE aparelho numa linha
  // separada (nada se perde), carrega a mais nova e avisa na tela.
  const resolverConflitoRef = useRef(null);
  resolverConflitoRef.current = async (jsonLocal) => {
    const d = new Date();
    const p2 = (n) => String(n).padStart(2, "0");
    const falhou = () => {
      dirtyRef.current = true;
      setSaveError(true);
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = setTimeout(flushSave, 5000);
    };
    // Antes de acusar conflito: se alguma gravação daqui ficou sem resposta,
    // confere se o que está na nuvem é ela mesma (mesmo carimbo E mesmo
    // conteúdo). Se for, a gravação tinha chegado — não é conflito.
    if (tentativasRef.current.length) {
      const linha = await storage.get(STORAGE_KEY);
      if (linha.failed) return falhou(); // não deu pra conferir: tenta de novo, sem criar cópia
      let naNuvem;
      try { naNuvem = linha.value != null ? JSON.parse(linha.value) : null; } catch (e) { naNuvem = null; }
      const minha = acharMinhaGravacao(tentativasRef.current, { updatedAt: linha.updatedAt, value: naNuvem });
      if (minha) {
        lastSyncedRef.current = linha.updatedAt;
        registrarMudancas(ultimoSalvoRef.current, minha.doc);
        ultimoSalvoRef.current = minha.doc;
        tentativasRef.current = [];
        idConflitoRef.current = null;
        pendingSaveRef.current = false;
        // mudou algo aqui depois daquela gravação? então ainda falta mandar
        const falta = dataRef.current !== minha.doc;
        dirtyRef.current = falta;
        setSaveError(false);
        return falta ? "regravar" : undefined; // quem chamou grava de novo, depois de soltar a vez
      }
    }
    if (!idConflitoRef.current) idConflitoRef.current = idDaCopiaDeConflito(STORAGE_KEY, d);
    const idCopia = idConflitoRef.current;
    try {
      await storage.set(idCopia, jsonLocal);
    } catch (e) {
      return falhou();
    }
    const res = await storage.get(STORAGE_KEY);
    if (res.failed || !res.value) return falhou();
    // a versão da nuvem precisa ter o formato da Casa: se vier estranha, nada muda aqui
    // (fica com a daqui, avisa e tenta de novo) — nunca carrega lixo por cima
    const daNuvem = lerCasa(res.value);
    if (!daNuvem) return falhou();
    if (dirtyRef.current) {
      // editou durante a resolução: a cópia precisa levar essa edição também.
      // Se não der pra gravar, NÃO segue (senão a edição sumia em silêncio):
      // fica com o que está aqui e tenta tudo de novo.
      try { await storage.set(idCopia, JSON.stringify(dataRef.current)); } catch (e) { return falhou(); }
    }
    lastSyncedRef.current = res.updatedAt || null;
    tentativasRef.current = [];
    idConflitoRef.current = null; // resolvido: um conflito novo ganha linha nova
    dirtyRef.current = false;
    pendingSaveRef.current = false;
    fromServerRef.current = true;
    ultimoSalvoRef.current = daNuvem;
    setData(daNuvem);
    setSaveError(false);
    setConflito({ quando: `${p2(d.getDate())}/${p2(d.getMonth() + 1)} às ${p2(d.getHours())}:${p2(d.getMinutes())}` });
  };

  // Busca a versão mais nova da nuvem quando outro aparelho salvou algo — só
  // se este aparelho não tiver edição pendente (nunca descarta nada daqui).
  const puxandoRef = useRef(false);
  const puxarSeMudou = useCallback(async () => {
    if (!loaded || dirtyRef.current || savingRef.current || puxandoRef.current) return;
    puxandoRef.current = true;
    try {
      const s = await storage.getStamp(STORAGE_KEY);
      if (s.failed || !s.updatedAt) return;
      if (lastSyncedRef.current && Date.parse(s.updatedAt) === Date.parse(lastSyncedRef.current)) return;
      const res = await storage.get(STORAGE_KEY);
      if (res.failed || !res.value) return;
      const daNuvem = lerCasa(res.value);
      if (!daNuvem) return; // formato estranho: fica como está (e nada grava por cima sem edição)
      if (dirtyRef.current || savingRef.current) return; // editou enquanto buscava: fica com a daqui
      lastSyncedRef.current = res.updatedAt || null;
      fromServerRef.current = true;
      ultimoSalvoRef.current = daNuvem;
      setData(daNuvem);
    } finally {
      puxandoRef.current = false;
    }
  }, [loaded]);

  // Enquanto houver erro ao salvar, avisa antes de fechar a aba.
  useEffect(() => {
    if (!saveError) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveError]);

  useEffect(() => {
    // só salva depois de uma leitura bem-sucedida (loaded) — nunca a partir
    // de um estado carregado após falha, pra não sobrescrever dados reais.
    if (!loaded || !data) return;
    if (soLeituraRef.current) { fromServerRef.current = false; return; } // só pra ver: nada vira edição
    if (fromServerRef.current) {
      // veio da nuvem (carregar/atualizar): não é edição, não grava
      fromServerRef.current = false;
      return;
    }
    dirtyRef.current = true;
    flushSave();
  }, [data, loaded, flushSave]);

  // Se a aba for pra segundo plano ou fechar logo depois de uma edição,
  // garante que a gravação seja disparada imediatamente (nada de esperar o
  // próximo tick) — reduz a janela em que a última edição poderia se perder.
  useEffect(() => {
    // SÓ grava ao esconder se houver edição: gravar sem editar era o que
    // fazia um aparelho com dados velhos apagar o que o outro lançou.
    const onHide = () => {
      if (document.visibilityState === "hidden" && loaded && dirtyRef.current) flushSave();
    };
    const onVisivel = () => {
      if (document.visibilityState === "visible") puxarSeMudou();
    };
    const onPageHide = () => {
      if (loaded && dirtyRef.current) flushSave();
    };
    const onFocus = () => puxarSeMudou();
    // janela do Mac que fica aberta o dia todo sem sair da tela: confere a cada 30s
    const intervalo = setInterval(() => {
      if (document.visibilityState === "visible") puxarSeMudou();
    }, 30000);
    document.addEventListener("visibilitychange", onHide);
    document.addEventListener("visibilitychange", onVisivel);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      document.removeEventListener("visibilitychange", onVisivel);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("focus", onFocus);
      clearInterval(intervalo);
    };
  }, [loaded, flushSave, puxarSeMudou]);

  const activeAno = useMemo(
    () => data?.anos.find((a) => a.id === activeAnoId) || null,
    [data, activeAnoId]
  );

  const month = useMemo(
    () => activeAno?.months.find((m) => m.id === activeMonthId) || null,
    [activeAno, activeMonthId]
  );

  // Se a versão que veio da nuvem não tem mais o ano/mês que estava aberto
  // (apagado no outro aparelho), abre o último em vez de ficar em "Carregando…"
  useEffect(() => {
    if (!loaded || !data?.anos?.length) return;
    const ano = data.anos.find((a) => a.id === activeAnoId);
    if (!ano) {
      const ultimo = data.anos[data.anos.length - 1];
      setActiveAnoId(ultimo.id);
      setActiveMonthId(ultimo.months[ultimo.months.length - 1]?.id ?? null);
    } else if (activeMonthId && !ano.months.some((m) => m.id === activeMonthId)) {
      setActiveMonthId(ano.months[ano.months.length - 1]?.id ?? null);
    }
  }, [data, loaded, activeAnoId, activeMonthId]);

  const updateMonth = useCallback((monthId, updater) => {
    setData((prev) => ({
      ...prev,
      anos: prev.anos.map((a) => ({
        ...a,
        months: a.months.map((m) => (m.id === monthId ? updater(m) : m)),
      })),
    }));
  }, []);

  const catalogTotal = useCallback(
    (m, listKey) => (m ? sumBy(m[listKey], "valor") : 0),
    []
  );

  const categoryTotal = useCallback((m, key) => {
    if (!m) return 0;
    return sumBy(m.lancamentos[key], "valor");
  }, []);

  const monthTotal = useCallback(
    (m) => CATS.reduce((acc, c) => acc + categoryTotal(m, c.key), 0),
    [categoryTotal]
  );

  const getOrcamento = useCallback(
    (m, key) => {
      if (key === "servicos") return catalogTotal(m, "servicosItems");
      if (key === "contasCasa") return catalogTotal(m, "contasCasaItems");
      return Number(m?.orcamentos?.[key]) || 0;
    },
    [catalogTotal]
  );
  const getResta = useCallback(
    (m, key) => getOrcamento(m, key) - categoryTotal(m, key),
    [getOrcamento, categoryTotal]
  );

  const plannedTotal = useCallback(
    (m, key) => {
      if (!m) return 0;
      return getOrcamento(m, key);
    },
    [getOrcamento]
  );

  const monthPlanned = useCallback(
    (m) => CATS.reduce((acc, c) => acc + plannedTotal(m, c.key), 0),
    [plannedTotal]
  );

  // O botão redondo "+" da barra de baixo (Shell) avisa com "oink-novo": na Casa
  // ele faz o mesmo que o "+ Lançar" do Mac (vai pra Lançamentos, cursor na
  // Descrição). Só escuta com a aba Casa na tela e um mês aberto; não grava nada.
  const irLancarRef = useRef(irLancar);
  irLancarRef.current = irLancar;
  const podeLancar = ativo && loaded && !loadError && !!month && !soLeitura;
  useEffect(() => {
    if (!podeLancar) return undefined;
    const aoPedirNovo = () => irLancarRef.current();
    window.addEventListener("oink-novo", aoPedirNovo);
    return () => window.removeEventListener("oink-novo", aoPedirNovo);
  }, [podeLancar]);

  if (loadError) {
    return (
      <div className="fc-wrap">
        <FcStyles />
        {loadError === "fechada" ? (
          <SemInternet
            titulo="As contas da casa ainda não abriram pra você"
            sub="Nada foi mudado. Avise o Joel."
          />
        ) : loadError === "formato" ? (
          <SemInternet
            titulo="Os dados chegaram num formato que o app não reconhece"
            sub="Nada foi mudado. Fale com o Claude antes de mexer."
          />
        ) : (
          <SemInternet />
        )}
      </div>
    );
  }

  if (!loaded || !data || !activeAno) {
    return (
      <div className="fc-wrap fc-loading">
        <FcStyles />
        <Carregando texto="Abrindo suas contas…" />
      </div>
    );
  }

  if (!month && soLeitura) {
    return (
      <div className="fc-wrap">
        <FcStyles />
        <div className="fc-empty-year"><p>O ano {activeAno.label} ainda não tem nenhum mês.</p></div>
      </div>
    );
  }

  // avisos que valem em qualquer tela da Casa (inclusive no ano sem meses, que é onde
  // "apagar tudo" deixa a tela: sem isso o Desfazer e o "erro ao salvar" nem apareciam)
  const avisos = (
    <>
      {conflito && (
        <div className="fc-conflito" role="alert">
          <span>
            <b>Este aparelho estava com uma versão antiga</b> — o app foi atualizado em outro
            aparelho. Carreguei a versão mais nova. A última alteração feita aqui ({conflito.quando})
            ficou guardada à parte, nada foi perdido: se faltar alguma coisa, dá pra recuperar.
          </span>
          <button type="button" onClick={() => setConflito(null)}>Entendi</button>
        </div>
      )}

      {saveError && (
        <div className="fc-save-error" role="alert">
          <span className="fc-save-error-dot" />
          Erro ao salvar · tentando de novo…
        </div>
      )}

      {toast && (
        <div className="fc-toast">
          <span>{toast.msg}</span>
          {toast.undoFn && (
            <button
              className="fc-toast-undo"
              onClick={() => {
                toast.undoFn();
                setToast(null);
              }}
            >
              Desfazer
            </button>
          )}
        </div>
      )}
    </>
  );

  if (!month) {
    return (
      <div className="fc-wrap">
        <FcStyles />
        <AnoSwitcher
          data={data}
          activeAnoId={activeAnoId}
          openAno={openAno}
          addingAno={addingAno}
          setAddingAno={setAddingAno}
          newAnoLabel={newAnoLabel}
          setNewAnoLabel={setNewAnoLabel}
          onConfirmAno={(label) => confirmAddAno(label)}
          registerItem={yearSlider.registerItem}
          sliderStyle={yearSlider.style}
        />
        <div className="fc-empty-year">
          <p>O ano {activeAno.label} ainda não tem nenhum mês.</p>
          {addingMonth ? (
            <span className="fc-add-month-form">
              <input
                autoFocus
                className="fc-input"
                placeholder="Nome do mês"
                value={newMonthLabel}
                onChange={(e) => setNewMonthLabel(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && confirmAddMonth()}
              />
              <button className="fc-icon-btn" onClick={confirmAddMonth} title="Adicionar">
                <ChevronRight size={16} />
              </button>
            </span>
          ) : (
            <button className="fc-month-pill fc-month-pill-ghost" onClick={() => setAddingMonth(true)}>
              <Plus size={14} /> primeiro mês
            </button>
          )}
        </div>
        {avisos}
      </div>
    );
  }

  const totalGasto = monthTotal(month);
  const totalPrevisto = monthPlanned(month);
  const antonioValor = Number(month.antonio) || 0;
  const joelCalculado = totalPrevisto - antonioValor;
  const diferenca = totalPrevisto - totalGasto;
  // Categorias escondidas pelo Joel (lixeira em "Orçamentos do mês"). Esconder
  // não apaga nada: num mês em que a categoria tem algum valor ela continua
  // aparecendo, pra nunca existir dinheiro contando no total sem estar na tela.
  const ocultas = data.catsOcultas || [];
  const temValor = (m, key) => plannedTotal(m, key) !== 0 || categoryTotal(m, key) !== 0;
  const visivel = (c) => !ocultas.includes(c.key) || temValor(month, c.key);
  const semOrcamento = CATS.filter(
    (c) => visivel(c) && plannedTotal(month, c.key) === 0 && categoryTotal(month, c.key) === 0
  ).length;
  const esconderCat = (c) => {
    if (temValor(month, c.key)) {
      showToast(`"${c.label}" tem valores em ${month.label}. Zere o orçamento e apague os lançamentos dela antes de esconder.`);
      return;
    }
    setData((prev) => ({ ...prev, catsOcultas: [...(prev.catsOcultas || []).filter((k) => k !== c.key), c.key] }));
    if (activeCat === c.key) setActiveCat("mercado" === c.key ? "contasCasa" : "mercado");
    showToast(`"${c.label}" foi escondida.`, () =>
      setData((prev) => ({ ...prev, catsOcultas: (prev.catsOcultas || []).filter((k) => k !== c.key) }))
    );
  };
  const mostrarCat = (key) =>
    setData((prev) => ({ ...prev, catsOcultas: (prev.catsOcultas || []).filter((k) => k !== key) }));

  // As setas andam mês a mês e atravessam a virada do ano: no primeiro mês de
  // 2026, voltar cai no último mês de 2025, se ele existir.
  const monthNeighbor = (dir) => {
    const anos = data.anos;
    const ai = anos.findIndex((a) => a.id === activeAnoId);
    const meses = anos[ai]?.months || [];
    const mi = meses.findIndex((m) => m.id === activeMonthId);
    const vizinho = meses[mi + dir];
    if (vizinho) return { anoId: anos[ai].id, monthId: vizinho.id };
    const outroAno = anos[ai + dir];
    if (!outroAno || outroAno.months.length === 0) return null;
    const alvo = dir > 0 ? outroAno.months[0] : outroAno.months[outroAno.months.length - 1];
    return { anoId: outroAno.id, monthId: alvo.id };
  };
  const canStepMonth = (dir) => monthNeighbor(dir) !== null;
  const stepMonth = (dir) => {
    const alvo = monthNeighbor(dir);
    if (!alvo) return;
    if (alvo.anoId !== activeAnoId) setActiveAnoId(alvo.anoId);
    setActiveMonthId(alvo.monthId);
  };

  /* ---------------- ações ---------------- */

  const addContasCasaItem = () =>
    updateMonth(month.id, (m) => ({
      ...m,
      contasCasaItems: [...m.contasCasaItems, { id: uid(), name: "Nova conta", valor: 0 }],
    }));

  const addServicoItem = () =>
    updateMonth(month.id, (m) => ({
      ...m,
      servicosItems: [...m.servicosItems, { id: uid(), name: "Nova assinatura", valor: 0 }],
    }));

  const removeItem = (list, id) => {
    const monthId = month.id;
    const idx = month[list].findIndex((i) => i.id === id);
    const removed = month[list][idx];
    updateMonth(monthId, (m) => ({ ...m, [list]: m[list].filter((i) => i.id !== id) }));
    if (removed) {
      showToast(`"${removed.name || "Item"}" excluído.`, () =>
        updateMonth(monthId, (m) => {
          const arr = [...m[list]];
          arr.splice(Math.min(idx, arr.length), 0, removed);
          return { ...m, [list]: arr };
        })
      );
    }
  };

  const editItem = (list, id, field, value) =>
    updateMonth(month.id, (m) => ({
      ...m,
      [list]: m[list].map((i) => (i.id === id ? { ...i, [field]: value } : i)),
    }));

  const addLancamento = () => {
    if (!String(lancValor).trim()) return; // campo vazio: nada a lançar
    // "1.500" = mil e quinhentos; "1.234,56" = mil duzentos e trinta e quatro e 56
    const valor = lerValor(lancValor);
    if (!Number.isFinite(valor)) {
      showToast(`Não entendi o valor "${String(lancValor).trim()}". Digite só números, como 1.500 ou 12,50 — nada foi lançado.`);
      return;
    }
    if (valor === 0) {
      showToast("O valor está zerado — nada foi lançado.");
      return;
    }
    addLancamentoDireto(activeCat, lancDesc || "Item sem descrição", valor);
    setLancDesc("");
    setLancValor("");
  };

  const addLancamentoDireto = (catKey, desc, valor) =>
    updateMonth(month.id, (m) => ({
      ...m,
      lancamentos: {
        ...m.lancamentos,
        [catKey]: [...m.lancamentos[catKey], { id: uid(), desc, valor }],
      },
    }));

  // cartão "Contas fixas" do Mac: lança a conta como os chips "Ainda não lançados" (mesmo formato),
  // com Desfazer de 10 s porque fica a um clique no Resumo
  const lancarFixa = (nome, valor) => {
    const monthId = month.id;
    const id = uid();
    updateMonth(monthId, (m) => ({
      ...m,
      lancamentos: { ...m.lancamentos, contasCasa: [...m.lancamentos.contasCasa, { id, desc: nome, valor }] },
    }));
    showToast(`"${nome}" lançada em Contas da casa.`, () =>
      updateMonth(monthId, (m) => ({
        ...m,
        lancamentos: { ...m.lancamentos, contasCasa: m.lancamentos.contasCasa.filter((i) => i.id !== id) },
      }))
    );
  };

  const removeLancamento = (catKey, id) => {
    const monthId = month.id;
    const idx = month.lancamentos[catKey].findIndex((i) => i.id === id);
    const removed = month.lancamentos[catKey][idx];
    updateMonth(monthId, (m) => ({
      ...m,
      lancamentos: {
        ...m.lancamentos,
        [catKey]: m.lancamentos[catKey].filter((i) => i.id !== id),
      },
    }));
    if (removed) {
      showToast(`"${removed.desc || "Lançamento"}" excluído.`, () =>
        updateMonth(monthId, (m) => {
          const arr = [...m.lancamentos[catKey]];
          arr.splice(Math.min(idx, arr.length), 0, removed);
          return { ...m, lancamentos: { ...m.lancamentos, [catKey]: arr } };
        })
      );
    }
  };

  const editLancamento = (catKey, id, field, value) =>
    updateMonth(month.id, (m) => ({
      ...m,
      lancamentos: {
        ...m.lancamentos,
        [catKey]: m.lancamentos[catKey].map((i) => (i.id === id ? { ...i, [field]: value } : i)),
      },
    }));

  const setPerson = (who, value) =>
    updateMonth(month.id, (m) => ({ ...m, [who]: value }));

  const setOrcamento = (catKey, value) =>
    updateMonth(month.id, (m) => ({
      ...m,
      orcamentos: { ...m.orcamentos, [catKey]: value },
    }));

  function confirmAddMonth() {
    const label = newMonthLabel.trim();
    if (!label) return;
    const anoIdx = data.anos.findIndex((a) => a.id === activeAnoId);
    const currentAno = data.anos[anoIdx];
    let source = currentAno.months[currentAno.months.length - 1];
    if (!source) {
      for (let i = anoIdx - 1; i >= 0 && !source; i--) {
        source = data.anos[i].months[data.anos[i].months.length - 1];
      }
    }
    const clone = novoMesCopiando(label, source);
    setData((prev) => ({
      ...prev,
      anos: prev.anos.map((a) => (a.id === activeAnoId ? { ...a, months: [...a.months, clone] } : a)),
    }));
    setActiveMonthId(clone.id);
    setNewMonthLabel("");
    setAddingMonth(false);
    setPeriodOpen(false);
    setActiveTab("resumo");
  }

  // Mês novo: já vem com as contas fixas, os serviços e os orçamentos do mês
  // de origem (lançamentos e valores de cada um começam zerados).
  function novoMesCopiando(label, source) {
    return source
      ? {
          id: uid(),
          label,
          joel: 0,
          antonio: 0,
          contasCasaItems: source.contasCasaItems.map((i) => ({ ...i, id: uid() })),
          servicosItems: source.servicosItems.map((i) => ({ ...i, id: uid() })),
          orcamentos: { ...source.orcamentos },
          lancamentos: emptyLanc(),
        }
      : {
          id: uid(),
          label,
          joel: 0,
          antonio: 0,
          contasCasaItems: [],
          servicosItems: [],
          orcamentos: { servicos: 0, mercado: 0, feira: 0, combustivel: 0, meusGastos: 0, comprasCasa: 0, investimentos: 0 },
          lancamentos: emptyLanc(),
        };
  }

  // Qual é o próximo mês: o seguinte ao ÚLTIMO mês que existe (em qualquer ano).
  // Depois de Dezembro vem Janeiro do ano seguinte (o ano é criado se faltar).
  function proximoMes() {
    let ai = data.anos.length - 1;
    while (ai >= 0 && data.anos[ai].months.length === 0) ai--;
    if (ai < 0) return null;
    const ano = data.anos[ai];
    const ultimo = ano.months[ano.months.length - 1];
    const i = indiceMes(ultimo.label);
    if (i < 0) return null;
    if (i < 11) return { nome: MESES_NOMES[i + 1], anoId: ano.id, anoLabel: ano.label, source: ultimo };
    const n = Number(String(ano.label).trim());
    if (!Number.isFinite(n)) return null;
    const label = String(n + 1);
    const existe = data.anos.find((a) => String(a.label).trim() === label);
    return { nome: "Janeiro", anoId: existe?.id || null, anoLabel: label, source: ultimo, anoNovo: !existe };
  }

  function adicionarProximoMes() {
    const prox = proximoMes();
    if (!prox) {
      // não reconheci o nome do último mês: abre o campo pra digitar
      setMenuAnoId(activeAnoId);
      setPeriodOpen(true);
      setAddingMonth(true);
      return;
    }
    const clone = novoMesCopiando(prox.nome, prox.source);
    const anoId = prox.anoId || uid();
    setData((prev) => {
      if (prox.anoId) {
        return { ...prev, anos: prev.anos.map((a) => (a.id === anoId ? { ...a, months: [...a.months, clone] } : a)) };
      }
      return { ...prev, anos: [...prev.anos, { id: anoId, label: prox.anoLabel, months: [clone] }] };
    });
    const voltarPara = { anoId: activeAnoId, monthId: activeMonthId };
    setActiveAnoId(anoId);
    setActiveMonthId(clone.id);
    setPeriodOpen(false);
    setAddingMonth(false);
    setActiveTab("resumo");
    showToast(`${prox.nome}${prox.anoId === activeAnoId ? "" : " " + prox.anoLabel} criado.`, () => {
      setData((prev) => ({
        ...prev,
        anos: prox.anoId
          ? prev.anos.map((a) => (a.id === anoId ? { ...a, months: a.months.filter((m) => m.id !== clone.id) } : a))
          : prev.anos.filter((a) => a.id !== anoId),
      }));
      setActiveAnoId(voltarPara.anoId);
      setActiveMonthId(voltarPara.monthId);
    });
  }

  function deleteMonth(monthId, anoIdAlvo = activeAnoId) {
    const anoId = anoIdAlvo;
    const anoAlvo = data.anos.find((a) => a.id === anoId) || activeAno;
    const idx = anoAlvo.months.findIndex((m) => m.id === monthId);
    const removed = anoAlvo.months[idx];
    setData((prev) => ({
      ...prev,
      anos: prev.anos.map((a) =>
        a.id === anoId ? { ...a, months: a.months.filter((m) => m.id !== monthId) } : a
      ),
    }));
    if (monthId === activeMonthId) {
      const remaining = anoAlvo.months.filter((m) => m.id !== monthId);
      setActiveMonthId(remaining[remaining.length - 1]?.id ?? null);
    }
    setConfirmDeleteMonthId(null);
    if (removed) {
      showToast(`Mês "${removed.label}" excluído.`, () => {
        setData((prev) => ({
          ...prev,
          anos: prev.anos.map((a) => {
            if (a.id !== anoId) return a;
            const months = [...a.months];
            months.splice(Math.min(idx, months.length), 0, removed);
            return { ...a, months };
          }),
        }));
        setActiveAnoId(anoId);
        setActiveMonthId(removed.id);
      });
    }
  }

  function confirmAddAno(label) {
    const clean = (label || "").trim();
    if (!clean) return;
    const novoAno = blankAno(clean);
    setData((prev) => ({ ...prev, anos: [...prev.anos, novoAno] }));
    openAno(novoAno);
    setNewAnoLabel("");
    setAddingAno(false);
  }

  // Apagar tudo: antes, guarda o que existe hoje numa linha à parte
  // ("<linha>-antes-apagar-<data>-<hora>"), como o importar. Se a cópia não puder
  // ser gravada, não apaga nada. Depois ainda tem o Desfazer de 10 s.
  async function resetAll() {
    if (apagandoRef.current) return;
    apagandoRef.current = true;
    setApagando(true);
    try {
      await storage.set(`${STORAGE_KEY}-antes-apagar-${carimboDeArquivo()}`, JSON.stringify(dataRef.current));
    } catch (e) {
      setConfirmReset(false);
      showToast("Não consegui guardar uma cópia de segurança antes de apagar (sem internet?). Nada foi apagado — tente de novo.");
      return;
    } finally {
      apagandoRef.current = false;
      setApagando(false);
    }
    const previous = dataRef.current;
    const previousAnoId = activeAnoId;
    const previousMonthId = activeMonthId;
    const fresh = { anos: [blankAno()] };
    setData(fresh);
    openAno(fresh.anos[0]);
    setConfirmReset(false);
    showToast("Todos os dados foram apagados. Uma cópia de segurança ficou guardada.", () => {
      setData(previous);
      setActiveAnoId(previousAnoId);
      setActiveMonthId(previousMonthId);
    });
  }

  function exportJson() {
    return JSON.stringify(data, null, 2);
  }

  async function copyExport() {
    try {
      await navigator.clipboard.writeText(exportJson());
      setCopyFeedback("Copiado!");
    } catch (e) {
      setCopyFeedback("Não deu pra copiar automático — selecione o texto e copie manualmente.");
    }
    setTimeout(() => setCopyFeedback(""), 3000);
  }

  // Importar troca TUDO: antes de aplicar, guarda o que existe hoje numa linha
  // à parte ("<linha>-antes-importar-<data>-<hora>"), igual às Configurações
  // fazem ao restaurar. Se a cópia não puder ser gravada, não importa nada.
  async function applyImport() {
    if (importandoRef.current) return;
    let parsed;
    try {
      parsed = JSON.parse(importText);
      if (!casaValida(parsed)) throw new Error("formato inválido");
    } catch (e) {
      setImportError("Esse texto não parece um export válido do app. Confira se colou tudo, do { até o } final.");
      return;
    }
    importandoRef.current = true;
    try {
      await storage.set(`${STORAGE_KEY}-antes-importar-${carimboDeArquivo()}`, JSON.stringify(dataRef.current));
    } catch (e) {
      setImportError("Não consegui guardar uma cópia de segurança do que existe hoje (sem internet?). Nada foi mudado — tente de novo.");
      return;
    } finally {
      importandoRef.current = false;
    }
    try {
      setData(parsed);
      openAno(parsed.anos[parsed.anos.length - 1]);
      setImportText("");
      setImportError("");
      setImportArmed(false);
      setShowImport(false);
    } catch (e) {
      setImportError("Esse texto não parece um export válido do app. Confira se colou tudo, do { até o } final.");
    }
  }

  /* ---------------- render ---------------- */

  return (
    <div className="fc-wrap">
      <FcStyles />

      {/* topo: porquinho + título + olho + configurações (celular) / título + olho + Lançar (Mac);
          embaixo, as sub-abas e o mês */}
      <header className="fc-header">
        <div className="fc-topo">
          <span className="fc-topo-porco">{larga ? <LogoPorco size={40} /> : <LogoTexto />}</span>
          <div className="fc-brand">
            <h1 className="fc-brand-name">Contas da casa</h1>
            <div className="fc-subtitle">Joel &amp; Antonio</div>
          </div>
          <div className="fc-topo-acoes">
            <button
              className="o-red fc-hide-btn"
              title={hideValues ? "Mostrar valores" : "Esconder valores"}
              aria-label="Esconder valores"
              onClick={() => setHideValues((v) => !v)}
            >
              {hideValues ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
            <button
              className="o-red fc-cfg-btn"
              title="Configurações"
              aria-label="Configurações"
              onClick={() => window.dispatchEvent(new Event("oink-config"))}
            >
              <Settings size={18} />
            </button>
            {!soLeitura && (
              <button className="o-cta fc-lancar" onClick={irLancar}>
                <Plus size={18} strokeWidth={2.6} /> Lançar
              </button>
            )}
          </div>
        </div>

        <div className="fc-barra">
        <nav className="fc-tabs" ref={tabsRef}>
          <div className="fc-slide-pill fc-slide-pill-tab" style={tabSlider.style} />
          <TabButton
            innerRef={tabSlider.registerItem("resumo")}
            active={activeTab === "resumo"}
            onClick={() => setActiveTab("resumo")}
          >
            <span className="fc-tab-long">Resumo</span>
            <span className="fc-tab-short">Resumo</span>
          </TabButton>
          <TabButton
            innerRef={tabSlider.registerItem("lancamentos")}
            active={activeTab === "lancamentos"}
            onClick={() => setActiveTab("lancamentos")}
          >
            <span className="fc-tab-long">Lançamentos</span>
            <span className="fc-tab-short">{soLeitura ? "Lançados" : "Lançar"}</span>
          </TabButton>
          <TabButton
            innerRef={tabSlider.registerItem("fixas")}
            active={activeTab === "fixas"}
            onClick={() => setActiveTab("fixas")}
          >
            <span className="fc-tab-long">Fixas &amp; assinaturas</span>
            <span className="fc-tab-short">Fixas</span>
          </TabButton>
        </nav>

        <nav className="fc-period">
          <div className="fc-period-pill">
          <button
            className="fc-period-arrow"
            title="Mês anterior"
            aria-label="Mês anterior"
            disabled={!canStepMonth(-1)}
            onClick={() => stepMonth(-1)}
          >
            <ChevronLeft size={19} />
          </button>
          <button
            className={"fc-period-label" + (periodOpen ? " fc-period-label-open" : "")}
            aria-expanded={periodOpen}
            onClick={() => {
              if (!periodOpen) { setMenuAnoId(activeAnoId); setConfirmDeleteMonthId(null); setAddingMonth(false); }
              setPeriodOpen((v) => !v);
            }}
          >
            <span className="fc-mes-longo">{month.label}</span>
            <span className="fc-mes-curto">{mesCurto(month.label)}</span> {activeAno.label}
            <ChevronDown size={15} strokeWidth={2.4} className="fc-period-caret" />
          </button>
          <button
            className="fc-period-arrow"
            title="Próximo mês"
            aria-label="Próximo mês"
            disabled={!canStepMonth(1)}
            onClick={() => stepMonth(1)}
          >
            <ChevronRight size={19} />
          </button>
          </div>
          {!soLeitura && (() => {
            const prox = proximoMes();
            const nome = prox ? prox.nome + (String(prox.anoLabel) !== String(activeAno.label) ? " " + prox.anoLabel : "") : "o próximo mês";
            return (
              <button className="fc-period-arrow fc-period-add" title={`Adicionar ${nome}`} aria-label={`Adicionar ${nome}`} onClick={adicionarProximoMes}>
                <CalendarPlus size={21} />
              </button>
            );
          })()}

          {periodOpen && (() => {
            const anoIdx = Math.max(0, data.anos.findIndex((a) => a.id === (menuAnoId || activeAnoId)));
            const menuAno = data.anos[anoIdx];
            const hoje = new Date();
            const ehHoje = (m) => String(menuAno.label).trim() === String(hoje.getFullYear()) && indiceMes(m.label) === hoje.getMonth();
            const qtdLanc = (m) => Object.values(m.lancamentos || {}).reduce((t, arr) => t + (Array.isArray(arr) ? arr.length : 0), 0);
            const prox = proximoMes();
            return (
              <>
                <div className="fc-mes-fundo" onClick={() => setPeriodOpen(false)} />
                <div
                  className="fc-mes-menu"
                  role="menu"
                  aria-label="Escolher mês"
                  ref={(el) => {
                    // ao abrir, a lista já aparece no mês que está aberto (só rola a lista, uma vez)
                    if (!el || el.dataset.rolou) return;
                    el.dataset.rolou = "1";
                    const aberto = el.querySelector(".fc-mes-item.on");
                    if (aberto) el.scrollTop = Math.max(0, aberto.offsetTop - el.clientHeight / 2);
                  }}
                >
                  <div className="fc-mes-ano">
                    <button aria-label="Ano anterior" disabled={anoIdx === 0} onClick={() => { setMenuAnoId(data.anos[anoIdx - 1].id); setConfirmDeleteMonthId(null); }}><ChevronLeft size={18} /></button>
                    <b>{menuAno.label}</b>
                    <button aria-label="Próximo ano" disabled={anoIdx >= data.anos.length - 1} onClick={() => { setMenuAnoId(data.anos[anoIdx + 1].id); setConfirmDeleteMonthId(null); }}><ChevronRight size={18} /></button>
                  </div>
                  {menuAno.months.length === 0 && <div className="fc-mes-vazio">Nenhum mês em {menuAno.label} ainda.</div>}
                  {menuAno.months.map((m) =>
                    confirmDeleteMonthId === m.id ? (
                      <div key={m.id} className="fc-mes-item fc-mes-confirma">
                        <span>Apagar {m.label}?</span>
                        <span className="fc-mes-acoes">
                          <button className="fc-mes-sim" onClick={() => deleteMonth(m.id, menuAno.id)}><Check size={15} /> Apagar</button>
                          <button className="fc-mes-nao" aria-label="Cancelar" onClick={() => setConfirmDeleteMonthId(null)}><X size={15} /></button>
                        </span>
                      </div>
                    ) : (
                      <div key={m.id} className={"fc-mes-item" + (m.id === activeMonthId ? " on" : "")}>
                        <button
                          role="menuitem"
                          className="fc-mes-abrir"
                          onClick={() => { setActiveAnoId(menuAno.id); setActiveMonthId(m.id); setPeriodOpen(false); }}
                        >
                          <span>{m.label}</span>
                          <small>{ehHoje(m) ? "hoje · " : ""}{qtdLanc(m)} {qtdLanc(m) === 1 ? "lançamento" : "lançamentos"}</small>
                        </button>
                        {!soLeitura && <button className="fc-mes-lixo" title={`Apagar ${m.label}`} aria-label={`Apagar ${m.label}`} onClick={() => setConfirmDeleteMonthId(m.id)}>
                          <Trash2 size={16} />
                        </button>}
                      </div>
                    )
                  )}
                  {soLeitura ? null : addingMonth ? (
                    <span className="fc-add-month-form fc-mes-form">
                      <input
                        autoFocus
                        className="fc-input"
                        placeholder="Nome do mês"
                        value={newMonthLabel}
                        onChange={(e) => setNewMonthLabel(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && confirmAddMonth()}
                      />
                      <button className="fc-icon-btn" onClick={confirmAddMonth} title="Adicionar"><Check size={16} /></button>
                      <button className="fc-icon-btn" onClick={() => setAddingMonth(false)} title="Cancelar"><X size={16} /></button>
                    </span>
                  ) : (
                    <button className="fc-mes-add" onClick={adicionarProximoMes}>
                      <Plus size={18} strokeWidth={2.8} />
                      <span>
                        {prox ? `Adicionar ${prox.nome}${String(prox.anoLabel) !== String(menuAno.label) ? " " + prox.anoLabel : ""}` : "Adicionar mês"}
                        {prox && <small>Já vem com as fixas e orçamentos de {prox.source.label}</small>}
                      </span>
                    </button>
                  )}
                </div>
              </>
            );
          })()}
        </nav>
        </div>
      </header>

      <div className="fc-quadro">
      <main className="fc-main">
        {soLeitura && (
          <div className="fc-so-ver" role="note">
            <span className="fc-so-ver-ico"><Lock size={16} strokeWidth={2.2} /></span>
            <span><b>Só pra acompanhar.</b> Quem lança e muda é o Joel.</span>
          </div>
        )}
        {activeTab === "resumo" && (
          <div className="fc-hero-resumo fc-tab-content">
            {/* celular: o porquinho 3D sai por cima do cartão, na frente das luzinhas (some no Mac) */}
            {!soLeitura && !larga && <Enfeite />}
            {!soLeitura && !larga && <Porquinho className="o-porco3d fc-porco3d" humor={humorDoMes({ usado: totalGasto, orcado: totalPrevisto })} />}
            {!soLeitura && <section className="fc-hero o-heroi">
              <Pisca />
              {/* Mac: o porquinho grande fica dentro do cartão, à direita (enfeites de época atrás dele) */}
              {larga && (
                <>
                  <Enfeite />
                  <span className="fc-hero-bola" aria-hidden="true" />
                  <span className="fc-hero-sombra" aria-hidden="true" />
                  <Porquinho className="o-porco3d fc-porco-mac" humor={humorDoMes({ usado: totalGasto, orcado: totalPrevisto })} />
                </>
              )}
              <div className="fc-hero-topo">
                <div className="fc-hero-total">
                  <span className="fc-hero-eyebrow">Total de {month.label}</span>
                  <span className="fc-hero-number fc-tabular">
                    {!hideValues && <small className="fc-hero-rs">R$</small>}
                    <span className="fc-hero-valor">
                      <NumeroRola texto={hideValues ? "••••••" : fmt(Math.abs(totalPrevisto)).replace(/^-?R\$\s?/, "").split(",")[0]} />
                      {!hideValues && <NumeroRola className="fc-hero-cent" texto={"," + fmt(Math.abs(totalPrevisto)).split(",")[1]} />}
                    </span>
                  </span>
                </div>
              </div>
              {/* quem paga quanto: Antonio (lima) e Joel (rosa), na proporção de cada um */}
              <div className="fc-hero-divide" aria-hidden="true">
                {(() => {
                  const pctAntonio = totalPrevisto > 0 ? Math.max(0, Math.min(100, (antonioValor / totalPrevisto) * 100)) : 0;
                  return (
                    <>
                      {pctAntonio > 0 && <i className="fc-div-a" style={{ width: pctAntonio + "%" }} />}
                      {pctAntonio < 100 && <i className="fc-div-j" />}
                    </>
                  );
                })()}
              </div>
              <div className="fc-pessoas">
                <div className="fc-pes">
                  <span className="fc-hero-avatar fc-av-antonio">A</span>
                  <span className="fc-pes-nome">Antonio</span>
                  <span className="fc-pes-nota">valor combinado</span>
                  <EditableAmount
                    value={month.antonio}
                    onCommit={(v) => setPerson("antonio", v)}
                    className="fc-hero-chip-value"
                    mask={hideValues}
                    lapis
                  />
                </div>
                <div className="fc-pes">
                  <span className="fc-hero-avatar fc-av-joel">J</span>
                  <span className="fc-pes-nome">Joel<span className="fc-so-cel">, o resto</span></span>
                  <span className="fc-pes-nota">o resto · calculado</span>
                  <span className="fc-hero-chip-value fc-tabular">{money(joelCalculado)}</span>
                </div>
              </div>
            </section>}
            {larga && (() => {
              const fixas = contasFixasDoMes(month);
              if (fixas.itens.length === 0) return null;
              const MAX = 4;
              const irFixas = () => { setActiveCat("contasCasa"); setActiveTab("lancamentos"); };
              return (
                <section className="fc-card-mac fc-fixas-mac" aria-label="Contas fixas">
                  <div className="fc-card-topo">
                    <h2>Contas fixas</h2>
                    <span>{fixas.pagas} de {fixas.itens.length} pagas</span>
                  </div>
                  {fixas.itens.slice(0, MAX).map((f) => (
                    <div className="fc-mac-linha" key={f.id}>
                      <button className="fc-mac-linha-bt" onClick={irFixas}>
                        <span className="fc-env-icon o-tile" style={{ "--cat": CAT_CONTAS.color }}><CatIcon name={CAT_CONTAS.icon} size={19} /></span>
                        <span className="fc-linha-txt">
                          <b>{f.nome}</b>
                          <small>{f.pago ? "lançada" : "ainda não lançada"}</small>
                        </span>
                        <span className="fc-mac-valor fc-tabular">{hideValues ? "••••" : "−" + semRS(money(f.valor))}</span>
                      </button>
                      {f.pago ? (
                        <span className="fc-fixa-ok" role="img" aria-label="Paga"><Check size={16} strokeWidth={3} /></span>
                      ) : soLeitura ? (
                        <span className="fc-fixa-falta" role="img" aria-label="Ainda não paga" />
                      ) : (
                        <button className="fc-fixa-falta" aria-label={`Lançar ${f.nome} (${money(f.valor)})`} title={`Lançar ${f.nome}`} onClick={() => lancarFixa(f.nome, f.valor)} />
                      )}
                    </div>
                  ))}
                  {fixas.itens.length > MAX && (
                    <button className="fc-card-mais" onClick={irFixas}>Ver as {fixas.itens.length} em Lançamentos</button>
                  )}
                </section>
              );
            })()}
            <section className="fc-orc" aria-label="Orçamentos do mês">
              <div className="fc-orc-topo">
                <h2>Orçamentos do mês</h2>
                <span className="fc-so-mac">toque numa categoria pra ver os lançamentos</span>
                <span className="fc-so-cel">toque pra ver</span>
              </div>
              <div className="fc-orc-lista">
              <div className="fc-orc-cab" aria-hidden="true">
                <span>Categoria</span>
                <span>Quanto já foi</span>
                <span>Já usou</span>
                <span>Ainda tem</span>
              </div>
              {CATS.map((c) => ({
                c,
                gasto: categoryTotal(month, c.key),
                orcamento: plannedTotal(month, c.key),
              }))
                .filter((x) => x.orcamento > 0 || x.gasto > 0)
                .map(({ c, gasto, orcamento }, i) => {
                  const est = budgetState(orcamento, gasto);
                  const pago = c.key === "contasCasa";
                  return (
                    <button
                      className="fc-env-card"
                      key={c.key}
                      style={{ "--i": i }}
                      onClick={() => {
                        setActiveCat(c.key);
                        setActiveTab("lancamentos");
                      }}
                    >
                      <span className="fc-env-icon o-tile" style={{ "--cat": c.color }}>
                        <CatIcon name={c.icon} size={19} />
                      </span>
                      <span className="fc-env-corpo">
                        <span className="fc-env-l1">
                          <span className="fc-env-txt">
                            <span className="fc-env-name">{c.label}</span>
                            <span className="fc-env-budget fc-tabular">orçamento {money(orcamento)}</span>
                          </span>
                          <span className="fc-env-resta">
                            <span className={"o-etq fc-tabular " + etqDe(est)}>
                              {est.word ? est.word : est.over ? `${semRS(money(-est.resta))} acima` : `resta ${semRS(money(est.resta))}`}
                            </span>
                          </span>
                        </span>
                        <span className="fc-env-l2">
                          <span className="fc-env-gauge">
                            <span
                              className="fc-env-gauge-fill"
                              style={{ width: est.barPct + "%", background: est.color }}
                            />
                          </span>
                          <span className={"fc-env-usou fc-tabular" + (pago ? " fc-env-pago" : "")}>
                            <span className="fc-so-mac">−{semRS(money(gasto))}{pago && <small>já pago</small>}</span>
                            <span className="fc-so-cel">{semRS(money(gasto))} de {semRS(money(orcamento))}{pago ? " · já pago" : ""}</span>
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              {semOrcamento > 0 && !soLeitura && (
                <button className="fc-env-empty" onClick={() => setActiveTab("fixas")}>
                  {semOrcamento === 1
                    ? "1 categoria sem orçamento definido"
                    : `${semOrcamento} categorias sem orçamento definido`}
                  <ChevronRight size={15} strokeWidth={2.4} />
                </button>
              )}
              </div>
            </section>
            {larga && (() => {
              const ultimos = ultimosLancamentos(month, CATS);
              return (
                <section className="fc-card-mac fc-ultimos-mac" aria-label="Últimos lançamentos">
                  <div className="fc-card-topo">
                    <h2>Últimos lançamentos</h2>
                    <button className="fc-card-link" onClick={() => setActiveTab("lancamentos")}>ver todos</button>
                  </div>
                  {ultimos.length === 0 && <p className="fc-empty">Nenhum lançamento em {month.label.toLowerCase()} ainda.</p>}
                  {ultimos.map(({ cat, item }) => (
                    <div className="fc-mac-linha" key={cat.key + item.id}>
                      <button className="fc-mac-linha-bt" onClick={() => { setActiveCat(cat.key); setActiveTab("lancamentos"); }}>
                        <span className="fc-env-icon o-tile" style={{ "--cat": cat.color }}><CatIcon name={cat.icon} size={19} /></span>
                        <span className="fc-linha-txt">
                          <b>{item.desc || "Item sem descrição"}</b>
                          <small>{cat.label}</small>
                        </span>
                        <span className="fc-mac-valor fc-tabular">{hideValues ? "••••" : semRS(money(item.valor))}</span>
                      </button>
                      {!soLeitura && (
                        <span className="fc-mac-mais">
                          <button
                            className="fc-linha-mais"
                            aria-label={`Opções de ${item.desc || "lançamento"}`}
                            aria-expanded={menuLinha === item.id}
                            onClick={() => setMenuLinha(menuLinha === item.id ? null : item.id)}
                          >
                            <TresPontos size={20} />
                          </button>
                          {menuLinha === item.id && (
                            <>
                              <div className="fc-mes-fundo" onClick={() => setMenuLinha(null)} />
                              <div className="fc-linha-menu" role="menu">
                                <button role="menuitem" onClick={() => { setMenuLinha(null); setActiveCat(cat.key); setActiveTab("lancamentos"); }}><Pencil size={18} /> Editar</button>
                                <button role="menuitem" className="fc-linha-apagar" onClick={() => { setMenuLinha(null); removeLancamento(cat.key, item.id); }}><Trash2 size={18} /> Apagar</button>
                              </div>
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  ))}
                </section>
              );
            })()}
          </div>
        )}

        {activeTab === "lancamentos" && (() => {
          const orcamento = getOrcamento(month, activeCat);
          const gasto = categoryTotal(month, activeCat);
          const est = budgetState(orcamento, gasto);
          const pct = est.barPct;
          const barColor = est.color;
          const catAtiva = CATS.find((c) => c.key === activeCat);
          const sobraTxt = est.word ? est.word : est.over ? `${money(-est.resta)} acima` : `sobra ${money(est.resta)}`;
          return (
          <div className="fc-tab-content">
            <div className="fc-cat-chips">
              {VAR_CATS.filter((c) => visivel(c) || activeCat === c.key).map((c) => (
                <button
                  key={c.key}
                  className={"fc-chip" + (activeCat === c.key ? " fc-chip-active" : "") + (CAT_CURTO[c.key] ? " fc-chip-tem-curto" : "")}
                  onClick={() => setActiveCat(c.key)}
                >
                  <span className="fc-chip-icon o-tile" style={{ "--cat": c.color }}>
                    <CatIcon name={c.icon} size={14} />
                  </span>
                  <span className="fc-chip-longo">{c.label}</span>
                  {CAT_CURTO[c.key] && <span className="fc-chip-curto">{CAT_CURTO[c.key]}</span>}
                </button>
              ))}
            </div>

            <div className="fc-lanc-layout">
            {/* Mac: painel do orçamento à esquerda */}
            <div className="fc-lanc-side">
                <div className="fc-budget-panel">
                  <div className="fc-budget-head">
                    <span className="fc-env-icon o-tile" style={{ "--cat": catAtiva?.color }}>
                      <CatIcon name={catAtiva?.icon} size={20} />
                    </span>
                    <span className="fc-budget-head-txt">
                      <b>{catAtiva?.label}</b>
                      <small>orçamento vem de Fixas</small>
                    </span>
                    <span className={"o-etq fc-tabular " + etqDe(est)}>{sobraTxt}</span>
                  </div>
                  <div className="fc-budget-row">
                    <span className="fc-budget-item">
                      <span className="fc-budget-label">Orçamento</span>
                      <span className="fc-tabular fc-amount-computed">{semRS(money(orcamento))}</span>
                    </span>
                    <span className="fc-budget-item">
                      <span className="fc-budget-label">Gasto</span>
                      <span className="fc-tabular">{semRS(money(gasto))}</span>
                    </span>
                    <span className="fc-budget-item">
                      <span className="fc-budget-label">Resta</span>
                      <span
                        className={est.word ? "" : "fc-tabular"}
                        style={{ color: est.color }}
                      >
                        {est.word
                          ? est.word
                          : est.over
                          ? `${semRS(money(-est.resta))} acima`
                          : semRS(money(est.resta))}
                      </span>
                    </span>
                  </div>
                  <div className="fc-progress-track">
                    <div
                      className="fc-progress-fill"
                      style={{ width: pct + "%", background: barColor }}
                    />
                  </div>
                </div>
            </div>
            <div className="fc-lanc-main">

            {!soLeitura && <div className="fc-add-row">
              <label className="fc-campo fc-campo-desc">
                <span className="fc-campo-rot">O que foi</span>
                <input
                  ref={lancDescRef}
                  className="fc-input fc-input-grow"
                  placeholder="Descrição"
                  value={lancDesc}
                  onChange={(e) => setLancDesc(e.target.value)}
                />
              </label>
              <label className="fc-campo fc-campo-valor">
                <span className="fc-campo-rot">Valor</span>
                <input
                  className="fc-input"
                  placeholder="R$ 0,00"
                  inputMode="decimal"
                  value={lancValor}
                  onChange={(e) => setLancValor(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addLancamento()}
                />
              </label>
              {larga ? (
                <button className="fc-icon-btn fc-icon-btn-solid" aria-label="Lançar" onClick={addLancamento}>
                  <Plus size={22} strokeWidth={2.4} />
                </button>
              ) : (
                <button className="fc-icon-btn fc-icon-btn-solid fc-lancar-em" onClick={addLancamento}>
                  Lançar em {catAtiva?.label}
                </button>
              )}
            </div>}

            {!soLeitura && (() => {
              const catDef = CATS.find((c) => c.key === activeCat);
              if (!catDef?.catalog) return null;
              const jaLancados = new Set((month.lancamentos[activeCat] || []).map((l) => l.desc));
              const pendentes = (month[catDef.catalog] || []).filter(
                (item) => !jaLancados.has(item.name) && item.valor > 0
              );
              if (pendentes.length === 0) return null;
              return (
                <div className="fc-quickadd">
                  <span className="fc-quickadd-label">Ainda não lançados — toque pra lançar:</span>
                  <div className="fc-cat-chips">
                    {pendentes.map((item) => (
                      <button
                        key={item.id}
                        className="fc-chip fc-chip-quickadd"
                        onClick={() => addLancamentoDireto(activeCat, item.name, item.valor)}
                      >
                        <Plus size={15} strokeWidth={2.6} /> {item.name} · <b>{money(item.valor)}</b>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="fc-ledger fc-lanc-lista">
              {/* celular: o resumo da categoria numa linha só, no topo da lista */}
              <div className="fc-lanc-resumo">
                <span className="fc-env-icon o-tile" style={{ "--cat": catAtiva?.color }}>
                  <CatIcon name={catAtiva?.icon} size={18} />
                </span>
                <span className="fc-lanc-resumo-txt">
                  <span className="fc-lanc-resumo-l1">
                    <span className="fc-tabular">{semRS(money(gasto))} de {semRS(money(orcamento))}</span>
                    <span className={"o-etq fc-tabular " + etqDe(est)}>{sobraTxt}</span>
                  </span>
                  <span className="fc-progress-track">
                    <span className="fc-progress-fill" style={{ width: pct + "%", background: barColor }} />
                  </span>
                </span>
              </div>
              {(month.lancamentos[activeCat] || []).length === 0 && (
                <p className="fc-empty">Nenhum lançamento em {month.label.toLowerCase()} ainda.</p>
              )}
              {(month.lancamentos[activeCat] || []).map((item) => soLeitura ? <LinhaVer key={item.id} nome={item.desc} valor={item.valor} mask={hideValues} /> : !larga && linhaEditando !== item.id ? (
                <div className="fc-row fc-ledger-row fc-linha-cel" key={item.id}>
                  <span className="fc-env-icon o-tile" style={{ "--cat": catAtiva?.color }}><CatIcon name={catAtiva?.icon} size={18} /></span>
                  <span className="fc-linha-txt">
                    <b>{item.desc || "Item sem descrição"}</b>
                    <small>{catAtiva?.label}</small>
                  </span>
                  <span className="fc-linha-valor fc-tabular">{hideValues ? "••••" : semRS(money(item.valor))}</span>
                  <button
                    className="fc-linha-mais"
                    aria-label={`Opções de ${item.desc || "lançamento"}`}
                    aria-expanded={menuLinha === item.id}
                    onClick={() => setMenuLinha(menuLinha === item.id ? null : item.id)}
                  >
                    <TresPontos size={20} />
                  </button>
                  {menuLinha === item.id && (
                    <>
                      <div className="fc-mes-fundo" onClick={() => setMenuLinha(null)} />
                      <div className="fc-linha-menu" role="menu">
                        <button role="menuitem" onClick={() => { setMenuLinha(null); setLinhaEditando(item.id); }}><Pencil size={18} /> Editar</button>
                        <button role="menuitem" className="fc-linha-apagar" onClick={() => { setMenuLinha(null); removeLancamento(activeCat, item.id); }}><Trash2 size={18} /> Apagar</button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className={"fc-row fc-ledger-row" + (larga ? "" : " fc-linha-editando")} key={item.id}>
                  <input
                    className="fc-input fc-input-plain"
                    value={item.desc}
                    onChange={(e) => editLancamento(activeCat, item.id, "desc", e.target.value)}
                  />
                  <span className="fc-row-right">
                    <EditableAmount
                      value={item.valor}
                      onCommit={(v) => editLancamento(activeCat, item.id, "valor", v)}
                      mask={hideValues}
                    />
                    {larga ? (
                      <button
                        className="fc-icon-btn fc-icon-btn-trash"
                        aria-label={`Excluir ${item.desc || "lançamento"}`}
                        onClick={() => removeLancamento(activeCat, item.id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    ) : (
                      <button className="fc-icon-btn fc-icon-btn-solid" aria-label="Pronto" onClick={() => setLinhaEditando(null)}>
                        <Check size={19} strokeWidth={2.6} />
                      </button>
                    )}
                  </span>
                </div>
              ))}
              {(month.lancamentos[activeCat] || []).length > 0 && (
                <div className="fc-ledger-total">
                  <span>Subtotal</span>
                  <span className="fc-tabular">{money(categoryTotal(month, activeCat))}</span>
                </div>
              )}
            </div>
            </div>
            </div>
          </div>
          );
        })()}

        {activeTab === "fixas" && (
          <div className="fc-tab-content">
          <div className="fc-fixas-grid">
            <div className="fc-fixas-card">
              <div className="fc-section-title">
                <h2>Contas da casa</h2>
                {!soLeitura && <button className="fc-icon-btn fc-mais" aria-label="Nova conta" onClick={addContasCasaItem}>
                  <Plus size={18} strokeWidth={2.4} />
                </button>}
              </div>
              {soLeitura ? <p className="fc-hint">As contas fixas da casa neste mês.</p> : <p className="fc-hint">
                Esse é o catálogo das contas fixas. Para marcar o que já foi pago, use a aba
                Lançamentos → Contas da casa.
              </p>}
              <div className="fc-ledger">
                {month.contasCasaItems.map((item) => soLeitura ? <LinhaVer key={item.id} nome={item.name} valor={item.valor} mask={hideValues} /> : (
                  <div className="fc-row fc-ledger-row" key={item.id}>
                    <input
                      className="fc-input fc-input-plain"
                      value={item.name}
                      onChange={(e) => editItem("contasCasaItems", item.id, "name", e.target.value)}
                    />
                    <span className="fc-row-right">
                      <EditableAmount
                        value={item.valor}
                        onCommit={(v) => editItem("contasCasaItems", item.id, "valor", v)}
                        mask={hideValues}
                      />
                      <button
                        className="fc-icon-btn fc-icon-btn-trash"
                        aria-label={`Excluir ${item.name || "conta"}`}
                        onClick={() => removeItem("contasCasaItems", item.id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </span>
                  </div>
                ))}
                <div className="fc-ledger-total">
                  <span>Subtotal</span>
                  <span className="fc-tabular">{money(catalogTotal(month, "contasCasaItems"))}</span>
                </div>
              </div>
            </div>

            <div className="fc-fixas-card">
              <div className="fc-section-title">
                <h2>Serviços &amp; assinaturas</h2>
                {!soLeitura && <button className="fc-icon-btn fc-mais" aria-label="Nova assinatura" onClick={addServicoItem}>
                  <Plus size={18} strokeWidth={2.4} />
                </button>}
              </div>
              {soLeitura ? <p className="fc-hint">O que cai todo mês no cartão.</p> : <p className="fc-hint">
                Esse é o catálogo de assinaturas. Para marcar o que já caiu no cartão, use a aba
                Lançamentos → Serviços.
              </p>}
              <div className="fc-ledger">
                {month.servicosItems.map((item) => soLeitura ? <LinhaVer key={item.id} nome={item.name} valor={item.valor} mask={hideValues} /> : (
                  <div className="fc-row fc-ledger-row" key={item.id}>
                    <input
                      className="fc-input fc-input-plain"
                      value={item.name}
                      onChange={(e) => editItem("servicosItems", item.id, "name", e.target.value)}
                    />
                    <span className="fc-row-right">
                      <EditableAmount
                        value={item.valor}
                        onCommit={(v) => editItem("servicosItems", item.id, "valor", v)}
                        mask={hideValues}
                      />
                      <button
                        className="fc-icon-btn fc-icon-btn-trash"
                        aria-label={`Excluir ${item.name || "assinatura"}`}
                        onClick={() => removeItem("servicosItems", item.id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </span>
                  </div>
                ))}
                <div className="fc-ledger-total">
                  <span>Subtotal</span>
                  <span className="fc-tabular">{money(catalogTotal(month, "servicosItems"))}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="fc-orcamentos-section">
            <div className="fc-section-title fc-section-fora">
              <h2>Orçamentos do mês <small>(Mercado, Feira, Combustível...)</small></h2>
            </div>
            <div className="fc-fixas-card">
              {soLeitura ? <p className="fc-hint">Quanto o Joel reservou pra cada categoria neste mês.</p> : <p className="fc-hint">
                Reserve aqui quanto pretende gastar em cada categoria variável. Esse valor aparece
                automaticamente em Lançamentos, junto com o que já foi gasto.
              </p>}
              <div className="fc-ledger">
                {VAR_CATS.filter((c) => !c.catalog && visivel(c)).map((c) => soLeitura ? (
                  <LinhaVer key={c.key} nome={c.label} valor={getOrcamento(month, c.key)} mask={hideValues}
                    icone={<span className="fc-env-icon o-tile" style={{ "--cat": c.color }}><CatIcon name={c.icon} size={18} /></span>} />
                ) : (
                  <div className="fc-row fc-ledger-row" key={c.key}>
                    <span className="fc-cat-name">
                      <span className="fc-env-icon o-tile" style={{ "--cat": c.color }}>
                        <CatIcon name={c.icon} size={18} />
                      </span>
                      {c.label}
                    </span>
                    <span className="fc-row-right">
                      <EditableAmount
                        value={getOrcamento(month, c.key)}
                        onCommit={(v) => setOrcamento(c.key, v)}
                        mask={hideValues}
                      />
                      <button
                        className="fc-icon-btn fc-icon-btn-trash"
                        title="Esconder esta categoria"
                        aria-label={`Esconder a categoria ${c.label}`}
                        onClick={() => esconderCat(c)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </span>
                  </div>
                ))}
              </div>
              {!soLeitura && VAR_CATS.some((c) => !c.catalog && !visivel(c)) && (
                <div className="fc-ocultas">
                  <span>Escondidas (toque pra mostrar de novo):</span>
                  {VAR_CATS.filter((c) => !c.catalog && !visivel(c)).map((c) => (
                    <button key={c.key} className="fc-chip fc-chip-quickadd" onClick={() => mostrarCat(c.key)}>
                      <Plus size={15} strokeWidth={2.6} /> {c.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          </div>
        )}
      </main>
      </div>

      {!soLeitura && <>
      <div className="fc-data-zone">
        <div className="fc-data-buttons">
          <button
            className="fc-data-link"
            onClick={() => {
              setShowExport((s) => !s);
              setShowImport(false);
            }}
          >
            Exportar dados
          </button>
          <span className="fc-data-sep">·</span>
          <button
            className="fc-data-link"
            onClick={() => {
              setShowImport((s) => !s);
              setShowExport(false);
            }}
          >
            Importar dados
          </button>
        </div>
        <p className="fc-hint" style={{ textAlign: "center" }}>
          Use isso pra levar seus dados de um link publicado pro outro, sempre que eu atualizar o
          app: exporte aqui, publique a nova versão, e importe lá.
        </p>

        {showExport && (
          <div className="fc-data-panel">
            <textarea readOnly className="fc-data-textarea" value={exportJson()} onFocus={(e) => e.target.select()} />
            <div className="fc-data-panel-actions">
              <button className="fc-icon-btn fc-icon-btn-solid" onClick={copyExport}>
                Copiar tudo
              </button>
              {copyFeedback && <span className="fc-hint" style={{ margin: 0 }}>{copyFeedback}</span>}
            </div>
          </div>
        )}

        {showImport && (
          <div className="fc-data-panel">
            <textarea
              className="fc-data-textarea"
              placeholder="Cole aqui o texto que você copiou em Exportar dados..."
              value={importText}
              onChange={(e) => {
                setImportText(e.target.value);
                setImportArmed(false);
                setImportError("");
              }}
            />
            {importError && (
              <p className="fc-hint" style={{ color: "var(--neg)" }}>
                {importError}
              </p>
            )}
            <div className="fc-data-panel-actions">
              {importArmed ? (
                <span className="fc-confirm-inline">
                  <span className="fc-confirm-text">Substituir os dados atuais por esse import?</span>
                  <button className="fc-icon-btn fc-icon-btn-danger" onClick={applyImport} title="Confirmar">
                    <Check size={13} />
                  </button>
                  <button className="fc-icon-btn" onClick={() => setImportArmed(false)} title="Cancelar">
                    <X size={13} />
                  </button>
                </span>
              ) : (
                <button
                  className="fc-icon-btn fc-icon-btn-solid"
                  onClick={() => (importText.trim() ? setImportArmed(true) : null)}
                >
                  Importar
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="fc-danger-zone">
        {confirmReset ? (
          <span className="fc-confirm-inline fc-confirm-inline-center">
            <span className="fc-confirm-text">
              Apagar TODOS os anos, meses e lançamentos salvos? Antes eu guardo uma cópia de
              segurança, e dá pra desfazer por 10 segundos.
            </span>
            <button className="fc-danger-btn" onClick={resetAll} disabled={apagando}>
              {apagando ? "Guardando a cópia…" : "Sim, apagar tudo"}
            </button>
            <button className="fc-icon-btn" onClick={() => setConfirmReset(false)}>
              Cancelar
            </button>
          </span>
        ) : (
          <button className="fc-danger-link" onClick={() => setConfirmReset(true)}>
            Apagar todos os dados e começar do zero
          </button>
        )}
      </div>
      </>}

      {avisos}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Estilos                                                              */
/* ------------------------------------------------------------------ */

// O visual da Casa (Oink 2.0) mora inteiro em src/visual/casa.js, que o Shell
// carrega por último (visual/Creme.jsx). Aqui não sobrou estilo nenhum; o
// componente continua existindo só pra não mexer em quem o chama.
function FcStyles() {
  return null;
}
