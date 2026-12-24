import type { Map as MapaGL } from "maplibre-gl";
import { ESTILO } from "./estiloMapa";

/* Los mapas son quietos, así que se dibujan una vez, fuera de la pantalla, y se guardan
   como imagen. La librería se descarga con el primer pedido, no con la página. */

/** Cubre el recuadro más ancho (celular horizontal) y el más alto (escritorio); el CSS recorta lo que sobra. */
export const ANCHO = 760;
export const ALTO = 240;
const LIMITE = 10000;

type Punto = { latitud: number; longitud: number };
type Pedido = Punto & { k: string; bien: (url: string) => void; mal: (e: unknown) => void };

const clave = (p: Punto) => `${p.latitud},${p.longitud}`;
const listos = new Map<string, string>();
const pedidos = new Map<string, Promise<string>>();
const cola: Pedido[] = [];
let ocupado = false;
let mapa: MapaGL | undefined;
let descanso: ReturnType<typeof setTimeout> | undefined;

export const tienePunto = <T extends Partial<Record<keyof Punto, number | null>>>(e: T): e is T & Punto =>
  e.latitud != null && e.longitud != null;

/** La imagen, si ya está dibujada. */
export const mapaListo = (p: Punto) => listos.get(clave(p));

/** Dibuja el mapa de un punto. El último pedido pasa de primero en la fila. */
export function pideMapa({ latitud, longitud }: Punto): Promise<string> {
  const k = clave({ latitud, longitud });
  const previo = pedidos.get(k);
  if (previo) {
    const i = cola.findIndex((p) => p.k === k);
    if (i > 0) cola.unshift(...cola.splice(i, 1));
    return previo;
  }
  const nuevo = new Promise<string>((bien, mal) => {
    cola.unshift({ k, latitud, longitud, bien, mal });
  });
  pedidos.set(k, nuevo);
  // Si falla no se guarda: la próxima vez se intenta de nuevo.
  nuevo.then((url) => listos.set(k, url), () => pedidos.delete(k));
  void atiende();
  return nuevo;
}

async function atiende() {
  if (ocupado) return;
  ocupado = true;
  clearTimeout(descanso);
  for (let p = cola.shift(); p; p = cola.shift()) {
    try {
      p.bien(await dibuja(p));
    } catch (e) {
      suelta();
      p.mal(e);
    }
  }
  ocupado = false;
  // Libera la tarjeta gráfica cuando ya no hay nada que dibujar.
  descanso = setTimeout(suelta, 5000);
}

function suelta() {
  const caja = mapa?.getContainer();
  mapa?.remove();
  caja?.remove();
  mapa = undefined;
}

/** En una pestaña de fondo el navegador no dibuja: se espera a que la miren. */
const alVerse = () =>
  new Promise<void>((sigue) => {
    if (!document.hidden) return sigue();
    const mira = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", mira);
      sigue();
    };
    document.addEventListener("visibilitychange", mira);
  });

async function dibuja({ latitud, longitud }: Punto): Promise<string> {
  await alVerse();
  const gl = await import("maplibre-gl");
  const center: [number, number] = [longitud, latitud];
  const nuevo = !mapa;
  if (!mapa) {
    gl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
    const caja = document.createElement("div");
    caja.setAttribute("aria-hidden", "true");
    caja.style.cssText = `position:fixed;left:-9999px;top:0;width:${ANCHO}px;height:${ALTO}px;visibility:hidden;pointer-events:none`;
    document.body.append(caja);
    try {
      mapa = new gl.Map({
        container: caja, style: ESTILO, center, zoom: 15, interactive: false, attributionControl: false,
        fadeDuration: 0, pixelRatio: Math.min(devicePixelRatio, 3), canvasContextAttributes: { preserveDrawingBuffer: true },
      });
    } catch (e) {
      caja.remove();
      throw e;
    }
  }
  const m = mapa;
  await new Promise<void>((bien, mal) => {
    const fin = (e?: unknown) => {
      clearTimeout(t);
      m.off("idle", quieto);
      m.off("error", error);
      if (e) mal(e);
      else bien();
    };
    const quieto = () => fin();
    const error = () => fin(new Error("El mapa no cargó"));
    const t = setTimeout(() => fin(new Error("El mapa tardó demasiado")), LIMITE);
    m.on("idle", quieto);
    m.on("error", error);
    if (!nuevo) m.jumpTo({ center });
  });
  const foto = await new Promise<Blob | null>((r) => m.getCanvas().toBlob(r, "image/webp", 0.92));
  if (!foto) throw new Error("No se pudo guardar el mapa");
  return URL.createObjectURL(foto);
}
