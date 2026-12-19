// Resumo da Casa no Mac (etapa 4): contas que só leem o mês (nada grava aqui).

// Cartão "Contas fixas": cada conta do catálogo com valor, e se já foi lançada no mês
// (mesma regra dos chips "Ainda não lançados": lançada = tem um lançamento com o mesmo nome).
export function contasFixasDoMes(month) {
  const lancados = (month?.lancamentos?.contasCasa) || [];
  const itens = ((month?.contasCasaItems) || [])
    .filter((i) => i.valor > 0)
    .map((i) => {
      const feito = lancados.find((l) => l.desc === i.name);
      return { id: i.id, nome: i.name, valor: feito ? feito.valor : i.valor, pago: !!feito };
    });
  return { itens, pagas: itens.filter((i) => i.pago).length };
}

// Cartão "Últimos lançamentos": os lançamentos não têm data, então mostra o último lançado
// em cada categoria (o fim da lista dela), na ordem das categorias.
export function ultimosLancamentos(month, cats, max = 4) {
  const r = [];
  for (const c of cats) {
    const arr = month?.lancamentos?.[c.key];
    if (Array.isArray(arr) && arr.length) r.push({ cat: c, item: arr[arr.length - 1] });
    if (r.length >= max) break;
  }
  return r;
}
