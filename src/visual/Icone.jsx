import React from "react";
import { SOLAR } from "./solar.js";
import { TROCA, CAT, CAT_CASA } from "./icones-mapa.js";

// Ícone único do app: desenhos Solar Bold Duotone (480 Design, CC BY 4.0), embutidos em solar.js.
// Escondido do leitor de tela por padrão (quem dá nome é o botão); `titulo` dá nome quando o ícone fala sozinho.
// Aceita as mesmas props que o lucide-react aceitava (size, className, style, color); strokeWidth é ignorado.
// Desenhos próprios: "mais" (o + simples do botão redondo de lançar) e "apagar" (o ⌫ do teclado de valor), como no quadro aprovado.
const PROPRIOS = {
  mais: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  apagar: '<path d="M8.6 5.5h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-10a2 2 0 0 1-1.5-.7L3 12l4.1-5.8a2 2 0 0 1 1.5-.7Z" fill="currentColor" opacity=".18"/><path d="M8.6 5.5h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-10a2 2 0 0 1-1.5-.7L3 12l4.1-5.8a2 2 0 0 1 1.5-.7ZM11.5 9.5l5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
};
export function Icone({ nome, size = 20, className, style, color, titulo }) {
  const corpo = SOLAR[nome] || PROPRIOS[nome];
  if (!corpo) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={"o-ic" + (className ? " " + className : "")}
      style={color ? { color, ...style } : style} aria-hidden={titulo ? undefined : "true"} role={titulo ? "img" : undefined}
      aria-label={titulo} focusable="false" dangerouslySetInnerHTML={{ __html: corpo }} />
  );
}

// Desenho da categoria da Minhas contas (chave salva → Solar) e da Contas da casa.
export const nomeCat = (chave) => CAT[chave] || CAT.lista;
export const nomeCatCasa = (chave) => CAT_CASA[chave] || CAT_CASA.contas;

// Os mesmos nomes que o app importava do lucide-react: cada arquivo só troca de onde importa.
const feito = (antigo) => {
  const C = (props) => <Icone nome={TROCA[antigo]} {...props} />;
  C.displayName = antigo;
  return C;
};
export const ChevronLeft = feito("ChevronLeft"), ChevronRight = feito("ChevronRight"), ChevronDown = feito("ChevronDown");
export const Plus = feito("Plus"), Minus = feito("Minus"), X = feito("X"), Check = feito("Check");
export const Eye = feito("Eye"), EyeOff = feito("EyeOff"), ThumbsUp = feito("ThumbsUp"), MessageSquare = feito("MessageSquare");
export const Repeat = feito("Repeat"), LayoutGrid = feito("LayoutGrid"), Tags = feito("Tags"), History = feito("History");
export const Trash2 = feito("Trash2"), Copy = feito("Copy"), ArrowRight = feito("ArrowRight"), Undo2 = feito("Undo2");
export const Search = feito("Search"), Pencil = feito("Pencil"), ShieldCheck = feito("ShieldCheck"), Archive = feito("Archive");
export const ArchiveRestore = feito("ArchiveRestore"), Info = feito("Info"), Settings = feito("Settings");
export const CheckSquare = feito("CheckSquare"), Calculator = feito("Calculator"), Home = feito("Home");
export const PiggyBank = feito("PiggyBank"), TrendingUp = feito("TrendingUp"), Mail = feito("Mail"), Lock = feito("Lock");
export const Hourglass = feito("Hourglass"), Ban = feito("Ban"), Sparkles = feito("Sparkles"), Download = feito("Download");
export const Upload = feito("Upload"), Table2 = feito("Table2"), ArrowUpDown = feito("ArrowUpDown");
export const CalendarDays = feito("CalendarDays"), CalendarPlus = feito("CalendarPlus"), Contrast = feito("Contrast");
export const LogOut = feito("LogOut"), Save = feito("Save"), Target = feito("Target"), Waves = feito("Waves"), Scale = feito("Scale");
export const Filtro = feito("Filtro"), Relogio = feito("Relogio"), TresPontos = feito("TresPontos"), Caneta2 = feito("Caneta2");
export const Calendario = feito("Calendario");
export const Nuvem = feito("Nuvem"), NuvemAviso = feito("NuvemAviso"), Sobe = feito("Sobe");
export const Cofre = feito("Cofre"), Nota = feito("Nota"), Predios = feito("Predios"), Predio = feito("Predio"), Barras = feito("Barras"), Atualizar = feito("Atualizar");
export const Mais = (props) => <Icone nome="mais" {...props} />;
