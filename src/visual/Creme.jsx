import React from "react";
import { CSS_BASE } from "./base.js";
import { CSS_MINHAS } from "./minhas.js";
import { CSS_CASA } from "./casa.js";
import { CSS_INVEST } from "./invest.js";
import { CSS_CONFIG } from "./config.js";
import { CSS_QUINTAL } from "./quintal.js";

// Camada de visual do Oink 2.0. Fica por último na página, depois de TemaStyles
// e dos estilos de cada aba, pra valer por cima do visual antigo.
export function CremeStyles() {
  return <style>{CSS_BASE + CSS_MINHAS + CSS_CASA + CSS_INVEST + CSS_CONFIG + CSS_QUINTAL}</style>;
}
