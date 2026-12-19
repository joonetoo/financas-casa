// O porquinho 3D do Oink (proposta de dezembro, etapa 3): peças empilhadas no mesmo enquadramento
// (corpo, braço com a moeda, cabeça, chapéu da época), renderizadas no Blender
// (producao-de-videos/animacao-3d/projetos/004. porquinho-oink). Só aparência: não lê nem grava dado.
// As peças têm a câmera mais aberta que a imagem parada antiga (o boneco ocupa 87,5%), então o palco
// é 1/0,875 maior que a caixa, com o mesmo centro: o boneco fica do tamanho e no lugar de antes.
import React from "react";
import { useEpocaAtual } from "../festas/Epoca.jsx";
import corpoComum from "./img/vivo/corpo-largo.webp";
import corpoNatal from "./img/vivo/corpo-natal.webp";
import corpoAno from "./img/vivo/corpo-anonovo.webp";
import corpoCarnaval from "./img/vivo/corpo-carnaval.webp";
import corpoPascoa from "./img/vivo/corpo-pascoa.webp";
import braco from "./img/vivo/braco.webp";
import cabParado from "./img/vivo/cabeca-parado.webp";
import cabPisca from "./img/vivo/cabeca-pisca.webp";
import cabFeliz from "./img/vivo/cabeca-feliz.webp";
import cabSusto from "./img/vivo/cabeca-susto.webp";
import chapeuNatal from "./img/vivo/chapeu-natal.webp";
import chapeuAno from "./img/vivo/chapeu-anonovo.webp";
import chapeuCarnaval from "./img/vivo/chapeu-carnaval.webp";
import chapeuPascoa from "./img/vivo/chapeu-pascoa.webp";

// a época do app (src/festas.js) → a roupa do porquinho
const ROUPA = {
  natal: { corpo: corpoNatal, chapeu: chapeuNatal },
  ano: { corpo: corpoAno, chapeu: chapeuAno },
  carnaval: { corpo: corpoCarnaval, chapeu: chapeuCarnaval },
  pascoa: { corpo: corpoPascoa, chapeu: chapeuPascoa },
};
export const CABECAS = { parado: cabParado, feliz: cabFeliz, susto: cabSusto };

// as peças que vão na tela pra uma época e um humor (função pura, testada)
export function pecasDoPorquinho(epoca, humor) {
  const roupa = ROUPA[epoca] || null;
  const h = CABECAS[humor] ? humor : "parado";
  return {
    corpo: roupa ? roupa.corpo : corpoComum,
    braco,
    cabeca: CABECAS[h],
    humor: h,
    chapeu: roupa ? roupa.chapeu : null,
  };
}

const Peca = ({ src, className = "" }) => (
  <img className={className} src={src} alt="" width="640" height="640" decoding="async" draggable="false" />
);

// tam (px) é opcional: sem ele, quem usa dá o tamanho pelo CSS (className)
export default function Porquinho({ tam, humor = "parado", epoca, className = "" }) {
  const daTela = useEpocaAtual();
  const p = pecasDoPorquinho(epoca !== undefined ? epoca : daTela, humor);
  return (
    <span className={"pq " + className} aria-hidden="true" data-humor={p.humor} style={tam ? { width: tam, height: tam } : undefined}>
      <style>{CSS_PQ}</style>
      <span className="pq-palco">
        <Peca src={p.corpo} />
        <Peca src={p.braco} />
        <span className="pq-cab">
          <Peca src={p.cabeca} />
          {p.chapeu && <Peca src={p.chapeu} />}
        </span>
      </span>
    </span>
  );
}

const CSS_PQ = `
/* :where = peso zero: o className de quem usa (posição, tamanho) sempre vale por cima */
:where(.pq){position:relative;display:block;flex-shrink:0;pointer-events:none;user-select:none;-webkit-user-select:none}
.pq-palco{position:absolute;inset:-7.1429%}
.pq-palco img,.pq-palco>span{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;display:block;-webkit-user-drag:none}
`;
