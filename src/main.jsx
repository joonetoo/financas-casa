import React from "react";
import ReactDOM from "react-dom/client";
import Shell from "./Shell.jsx";
import { Porteiro } from "./Entrar.jsx";
import { Protecao } from "./tema.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* rede de proteção geral: cada aba tem a sua (Shell.jsx); esta pega o que sobrar */}
    <Protecao>
      <Porteiro>
        {/* key: trocar de conta no aparelho monta o app do zero, sem sobrar nada da conta anterior */}
        {(perfil) => <Shell key={perfil} perfil={perfil} />}
      </Porteiro>
    </Protecao>
  </React.StrictMode>
);

// Nível 1 do offline: guarda uma cópia do app (não dos dados) pra ele abrir
// mesmo sem internet. Só em produção — no servidor de teste/dev isso só
// atrapalharia (nunca quer cache velho enquanto se está editando o código).
if (!import.meta.env.DEV && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
