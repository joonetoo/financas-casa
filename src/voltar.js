// O voltar do aparelho (gesto ou botão do Android, botão do navegador) fecha o que está aberto por cima,
// uma coisa por vez, em vez de sair do app. Só mexe no histórico do navegador: nenhum dado passa por aqui.
//
// Cada coisa aberta tem a SUA entrada no histórico, criada no toque que abriu. O voltar só gasta entradas:
// nunca criamos uma entrada nova depois de um voltar, porque o Chrome do Android pula, no voltar seguinte,
// a entrada criada sem toque do usuário e sai do app (foi o erro de 19/12/2026).
import { useEffect, useRef } from "react";

const pilha = []; // o que está aberto, na ordem em que abriu
const prof = (estado) => (estado && typeof estado.oinkVoltar === "number" ? estado.oinkVoltar : 0);
let entradas = typeof window !== "undefined" ? prof(window.history.state) : 0; // quantas entradas nossas há até a atual
let desarmando = false; // pedimos um history.go(-n) e o aviso dele ainda não chegou
let marcado = false;

function acertar() {
  marcado = false;
  if (desarmando) return;
  if (pilha.length > entradas) {
    while (entradas < pilha.length) {
      entradas += 1;
      window.history.pushState({ oinkVoltar: entradas }, "");
    }
  } else if (pilha.length < entradas) {
    desarmando = true;
    window.history.go(pilha.length - entradas);
  }
}
// acerta uma vez só depois que a tela terminou de mudar (fechar uma coisa e abrir outra no mesmo toque troca sem sobrar entrada)
function marcar() {
  if (marcado) return;
  marcado = true;
  setTimeout(acertar, 0);
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", (e) => {
    const alvo = prof(e.state);
    if (desarmando) { desarmando = false; entradas = alvo; marcar(); return; }
    if (alvo >= entradas) return; // avançar no histórico não reabre nada
    entradas = alvo;
    while (pilha.length > alvo) pilha.pop().fechar();
    marcar();
  });
  if (entradas) marcar(); // recarregou com entradas nossas sobrando: gasta
}

export function useVoltar(aberto, fechar) {
  const ref = useRef(fechar);
  ref.current = fechar;
  useEffect(() => {
    if (!aberto) return undefined;
    const item = { fechar: () => ref.current() };
    pilha.push(item);
    marcar();
    return () => {
      const i = pilha.indexOf(item);
      if (i >= 0) pilha.splice(i, 1);
      marcar();
    };
  }, [aberto]);
}
