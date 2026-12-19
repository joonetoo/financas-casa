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

// Espera até `ms` milissegundos tudo ficar salvo (conferindo a cada `passo`). true = tudo salvo.
export async function esperarTudoSalvo(ms = 6000, passo = 200) {
  const fim = Date.now() + ms;
  for (;;) {
    if (estadoSalvamento().tudoSalvo) return true;
    if (Date.now() >= fim) return false;
    await new Promise((r) => setTimeout(r, passo));
  }
}
