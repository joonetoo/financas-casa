// Quem está salvando agora? (2026-12-14, pro aviso de "versão nova")
// Cada parte do app que grava na nuvem (Casa, Minhas contas, Investimentos, Calculadora) se registra aqui com
// uma função que diz se tem algo sem salvar / salvando e se a última gravação deu erro. O aviso de versão só
// recarrega a página quando TODAS dizem que está tudo salvo e sem erro. Este arquivo não lê nem grava dado.

const fontes = new Set();

// devolve a função de "sair do registro" (pra usar direto no retorno de um useEffect)
export function registrarSalvamento(estado) {
  const item = { estado };
  fontes.add(item);
  return () => fontes.delete(item);
}

export function estadoSalvamento() {
  let ocupado = false;
  let erro = false;
  for (const { estado } of fontes) {
    let e;
    try { e = estado() || {}; } catch (_) { e = { ocupado: true }; } // na dúvida, espera
    if (e.ocupado) ocupado = true;
    if (e.erro) erro = true;
  }
  return { ocupado, erro, tudoSalvo: !ocupado && !erro };
}
