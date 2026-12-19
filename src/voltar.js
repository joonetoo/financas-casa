// O voltar do aparelho (gesto ou botão do Android, botão do navegador) fecha o que está aberto por cima,
// uma coisa por vez, em vez de sair do app. Só mexe no histórico do navegador: nenhum dado passa por aqui.
// Enquanto há algo aberto, guardamos UMA entrada nossa no histórico; o voltar gasta essa entrada e fecha o de cima.
import { useEffect, useRef } from "react";

const pilha = []; // o que está aberto, na ordem em que abriu
let armado = false; // a nossa entrada está no histórico
let desarmando = false; // pedimos um history.back() e o aviso dele ainda não chegou
let marcado = false;

function acertar() {
  marcado = false;
  if (desarmando) return;
  if (pilha.length && !armado) {
    window.history.pushState({ oinkVoltar: 1 }, "");
    armado = true;
  } else if (!pilha.length && armado) {
    armado = false;
    desarmando = true;
    window.history.back();
  }
}
// acerta uma vez só depois que a tela terminou de mudar (fechar uma coisa e abrir outra no mesmo toque não mexe no histórico)
function marcar() {
  if (marcado) return;
  marcado = true;
  setTimeout(acertar, 0);
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    if (desarmando) { desarmando = false; marcar(); return; }
    if (!armado) return;
    armado = false;
    const topo = pilha.pop();
    if (topo) topo.fechar();
    marcar();
  });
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
