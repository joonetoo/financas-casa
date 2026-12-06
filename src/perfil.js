// Quem está usando o Oink (pedido de 2026-12-06: o Antonio usa o mesmo app,
// só com a aba Minhas contas e com dados totalmente separados dos do Joel).
//
// Quem TRANCA de verdade é o banco (supabase-regras-antonio.sql): o Antonio,
// logado, só consegue ler/gravar linhas que começam com "financas-pessoal-antonio".
// Aqui o app só decide o que mostrar e qual linha usar — e, na dúvida, não abre nada.
import { EMAIL_DO_DONO, EMAIL_DO_ANTONIO } from "./supa.js";

export const PREFIXO_ANTONIO = "financas-pessoal-antonio";

const norm = (v) => String(v || "").trim().toLowerCase();

// "joel" | "antonio" | null (e-mail desconhecido: não entra)
export function perfilDoEmail(email) {
  const e = norm(email);
  if (!e) return null;
  if (e === norm(EMAIL_DO_DONO)) return "joel";
  if (EMAIL_DO_ANTONIO && e === norm(EMAIL_DO_ANTONIO)) return "antonio";
  return null;
}

export const emailPodeEntrar = (email) => perfilDoEmail(email) !== null;

// A linha da Minhas contas do Antonio, no mesmo esquema das do Joel:
// servidor de teste → cópia de teste; app beta → cópia beta; app de verdade → a linha dele.
export function chavePessoalDoAntonio({ dev, beta }) {
  if (dev) return `${PREFIXO_ANTONIO}-teste`;
  if (beta) return `${PREFIXO_ANTONIO}-beta`;
  return PREFIXO_ANTONIO;
}
