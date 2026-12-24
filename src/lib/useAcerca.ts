import { useEffect, useRef, type PointerEvent } from "react";
import { pideMapa, tienePunto } from "./mapas";
import type { Evento } from "./tipos";

/** Cuánto debe quedarse el mouse sobre un evento para contar como interés. */
const PAUSA = 100;

const enlaceDe = (e: PointerEvent<HTMLElement>) =>
  (e.target as Element).closest<HTMLAnchorElement>('a[href^="/evento/"]');

/**
 * Pide el mapa de un evento cuando el mouse se detiene en su enlace, antes del clic.
 * Al tocar con el dedo no hace nada: ahí el mapa se pide al abrir el evento.
 */
export function useAcerca(eventos: Evento[], hoy: string) {
  const actual = useRef<HTMLAnchorElement | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  const olvida = () => {
    clearTimeout(espera.current);
    actual.current = null;
  };
  return {
    // Empieza solo si el mouse se mueve: la rueda gira sola y pasaría eventos por debajo.
    onPointerMove(e: PointerEvent<HTMLElement>) {
      if (e.pointerType !== "mouse") return;
      const enlace = enlaceDe(e);
      if (!enlace || enlace === actual.current) return;
      olvida();
      actual.current = enlace;
      const slug = enlace.getAttribute("href")!.slice("/evento/".length);
      const ev = eventos.find((x) => x.slug === slug && x.fecha >= hoy);
      if (ev && tienePunto(ev)) espera.current = setTimeout(() => pideMapa(ev).catch(() => {}), PAUSA);
    },
    onPointerOver(e: PointerEvent<HTMLElement>) {
      if (enlaceDe(e) !== actual.current) olvida();
    },
    onPointerLeave: olvida,
  };
}
