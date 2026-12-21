"use client";

import { useEffect } from "react";

/**
 * Registra o service worker depois que a pagina carrega, para nao competir
 * com o primeiro render. Em desenvolvimento fica desligado: o SW atrapalha o
 * hot reload e mascara mudanca de codigo.
 */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const registrar = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // instalacao do PWA e opcional: falhar aqui nao pode quebrar o app
      });
    };

    if (document.readyState === "complete") {
      registrar();
    } else {
      window.addEventListener("load", registrar, { once: true });
      return () => window.removeEventListener("load", registrar);
    }
  }, []);

  return null;
}
