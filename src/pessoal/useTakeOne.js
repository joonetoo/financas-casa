// Liga as contas na leitura do TakeOne que o Mac grava (regras em takeone.js). Só LÊ essa linha, nunca grava nela.
// Confere ao abrir, ao voltar para a tela e a cada 30 s; aplica sempre que a leitura ou as contas mudam.
import { useState, useEffect, useMemo } from "react";
import { nuvem } from "./nuvem.js";
import { atualizar, leituraValida, sinais } from "./takeone.js";

// Devolve os sinais que a lista mostra (ver `sinais`). `chave` vazia (conta do Antonio, beta): não faz nada. `pausado`: tem formulário aberto; mudar o valor por baixo faria
// o "Salvar" gravar o número antigo como se fosse uma mexida do Joel.
export function useTakeOne(chave, nv, pausado) {
  const [leitura, setLeitura] = useState(null);
  const [volta, setVolta] = useState(0); // cada conferência aplica de novo: vira o dia 20, passa a queda da rede
  const { doc, carregado, aplicarSozinho } = nv;

  useEffect(() => {
    if (!chave || !carregado) return undefined;
    let vivo = true;
    const ler = async () => {
      if (document.visibilityState !== "visible") return;
      const r = await nuvem.get(chave);
      if (!vivo) return;
      // falhou, não existe ou veio estranha: fica com a última boa (que envelhece sozinha)
      if (!r.failed && leituraValida(r.value)) setLeitura(r.value);
      setVolta((n) => n + 1);
    };
    ler();
    const iv = setInterval(ler, 30000);
    document.addEventListener("visibilitychange", ler);
    window.addEventListener("focus", ler);
    return () => {
      vivo = false;
      clearInterval(iv);
      document.removeEventListener("visibilitychange", ler);
      window.removeEventListener("focus", ler);
    };
  }, [chave, carregado]);

  useEffect(() => {
    if (leitura && doc && !pausado) aplicarSozinho((d) => atualizar(d, leitura));
  }, [leitura, volta, doc, pausado, aplicarSozinho]);

  // `volta` entra de propósito: o dia 20 e a leitura velha dependem da hora, não só dos dados
  return useMemo(() => sinais(doc, leitura), [doc, leitura, volta]); // eslint-disable-line react-hooks/exhaustive-deps
}
