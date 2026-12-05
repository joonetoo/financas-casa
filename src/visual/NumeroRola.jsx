import React from "react";

const DIGITOS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n}>{n}</span>);
const ALTURA = 1.16; // em "em": a mesma de .o-rola-col > span (visual/base.js)

// Número que rola: cada algarismo é uma coluna de 0 a 9 que desliza até o valor
// certo quando o texto muda (o valor nunca "pula"). Recebe o texto já formatado
// ("726", "5.786", ",50"); o que não é algarismo (ponto, vírgula, bolinhas de
// valor escondido) fica parado. Só aparência: não calcula nada.
export function NumeroRola({ texto, className }) {
  const chars = String(texto == null ? "" : texto).split("");
  const n = chars.length;
  return (
    <span className={"o-rola" + (className ? " " + className : "")} role="text" aria-label={chars.join("")}>
      {chars.map((ch, i) => {
        const pos = n - i; // conta da direita: a unidade é sempre a posição 1
        if (ch >= "0" && ch <= "9") {
          return (
            <span key={"d" + pos} className="o-rola-col" aria-hidden="true"
              style={{ transform: `translateY(${-Number(ch) * ALTURA}em)`, transitionDelay: `${Math.min(pos, 8) * 35}ms` }}>
              {DIGITOS}
            </span>
          );
        }
        return <span key={"c" + pos} aria-hidden="true">{ch}</span>;
      })}
    </span>
  );
}
