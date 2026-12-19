// Ícones Solar (Bold Duotone, de 480 Design, CC BY 4.0): qual desenho entra em cada lugar.
// Depois de mexer aqui, rode `node ferramentas/gerar-icones.mjs` pra trazer os desenhos novos pro app.

// Nome antigo de cada ícone do app (era o lucide-react) → desenho Solar.
export const TROCA = {
  ChevronLeft: "alt-arrow-left", ChevronRight: "alt-arrow-right", ChevronDown: "alt-arrow-down",
  Plus: "add-circle", Minus: "minus-circle", X: "close-circle", Check: "check-circle",
  Eye: "eye", EyeOff: "eye-closed", ThumbsUp: "like", MessageSquare: "chat-round-line", Repeat: "repeat",
  LayoutGrid: "widget", Tags: "tag-price", History: "history", Trash2: "trash-bin-trash", Copy: "copy",
  ArrowRight: "arrow-right", Undo2: "undo-left-round", Search: "magnifer", Pencil: "pen", ShieldCheck: "shield-check",
  Archive: "archive", ArchiveRestore: "archive-up", Info: "info-circle", Settings: "settings",
  CheckSquare: "checklist-minimalistic", Calculator: "calculator", Home: "home-smile", PiggyBank: "wallet",
  TrendingUp: "graph-up", Mail: "letter", Lock: "lock", Hourglass: "hourglass", Ban: "forbidden-circle",
  Sparkles: "stars", Download: "download-minimalistic", Upload: "upload-minimalistic", Table2: "document-text",
  ArrowUpDown: "sort-vertical", CalendarDays: "calendar", CalendarPlus: "calendar-plus", Contrast: "palette",
  LogOut: "logout-2", Save: "diskette", Target: "target", Waves: "water", Scale: "scale",
  // peças novas da proposta de dezembro
  Filtro: "filter", Relogio: "clock-circle", TresPontos: "menu-dots", Caneta2: "pen-2", Calendario: "calendar",
  // etapa 4 (Mac): status de salvamento na barra lateral e "Entrou" no cartão verde
  Nuvem: "cloud-check", NuvemAviso: "danger-triangle", Sobe: "course-up",
  // aba Investimentos nova (dezembro de 2026): desenho de cada tipo de investimento e "atualizar cotação"
  Cofre: "safe-2", Nota: "banknote-2", Predios: "buildings-2", Predio: "buildings", Barras: "chart-2", Atualizar: "refresh-circle",
};

// Categorias da Minhas contas: a chave é o que fica salvo (categoria.icone) e NUNCA muda; só o desenho muda.
export const CAT = {
  garfo: "chef-hat", tela: "widget", cartao: "card", carro: "wheel", casa: "home-smile", sacola: "bag-4",
  pessoa: "user", documento: "document-text", formatura: "square-academic-cap", etiqueta: "tag-price",
  carrinho: "cart-large-2", porcento: "sale", grafico: "chart-2", predio: "buildings-2", taca: "wineglass",
  moto: "scooter", lista: "bill-list", cruz: "heart-pulse", cifrao: "banknote-2", onibus: "bus", aviao: "airplane",
  coracao: "heart", presente: "gift", pata: "paw", controle: "gamepad", celular: "smartphone", raio: "bolt",
  subida: "graph-up", mais: "hand-money", cofre: "safe-2",
};

// Categorias da Contas da casa (chave = icon da categoria, que também não muda).
export const CAT_CASA = {
  contas: "home-smile", servicos: "tv", mercado: "cart-large-2", feira: "leaf", combustivel: "gas-station",
  meusgastos: "card", compras: "bag-4", investimentos: "graph-up",
};
