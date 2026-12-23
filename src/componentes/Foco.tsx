"use client";

import { useEffect } from "react";

/**
 * El aro blanco de foco es para quien navega con Tab. El sitio también mueve el foco por
 * código (abrir, cerrar, volver) y el navegador lo dibujaba aunque se usara el dedo o el
 * ratón: mientras se usen, `data-puntero` lo oculta (ver estilos.css).
 */
export function Foco() {
  useEffect(() => {
    const raiz = document.documentElement;
    const toca = () => raiz.setAttribute("data-puntero", "");
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Tab") raiz.removeAttribute("data-puntero");
    };
    addEventListener("pointerdown", toca, true);
    addEventListener("keydown", tecla, true);
    return () => {
      removeEventListener("pointerdown", toca, true);
      removeEventListener("keydown", tecla, true);
    };
  }, []);
  return null;
}
