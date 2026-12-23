/** Animaciones del prototipo con Web Animations: el vuelo del flyer de ida y vuelta. */

export const SAL = "cubic-bezier(.22,.9,.24,1)";

export const pocoMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export type Medida = { x: number; y: number; w: number; giro: number };

/** Centro, ancho y giro real de un flyer, también dentro de la rueda. */
export function mide(fly: HTMLElement): Medida {
  const r = fly.getBoundingClientRect();
  let giro = 0;
  const brazo = fly.closest<HTMLElement>("[data-wheel] a");
  const rueda = brazo?.parentElement;
  if (brazo && rueda) {
    const m = new DOMMatrix(getComputedStyle(rueda).transform);
    const n = new DOMMatrix(getComputedStyle(brazo).transform);
    giro = ((Math.atan2(m.b, m.a) + Math.atan2(n.b, n.a)) * 180) / Math.PI;
  }
  giro = ((((giro + 180) % 360) + 360) % 360) - 180;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: fly.offsetWidth, giro };
}

/** Transformación que pone `destino` exactamente donde estaba la medida. */
function desde(m: Medida, destino: HTMLElement) {
  const r = destino.getBoundingClientRect();
  return `translate(${m.x - r.left - r.width / 2}px,${m.y - r.top - r.height / 2}px) rotate(${m.giro}deg) scale(${m.w / destino.offsetWidth})`;
}

const uno = (raiz: HTMLElement, s: string) => raiz.querySelector<HTMLElement>(s);
const todos = (raiz: HTMLElement, s: string) => Array.from(raiz.querySelectorAll<HTMLElement>(s));

export type Vuelo = { medida: Medida; fly: HTMLElement; deHome: boolean; imagen: string };

export function despega(capa: HTMLElement, v: Vuelo) {
  const destino = uno(capa, "[data-evfly]");
  if (!destino) return;
  uno(capa, "[data-back]")?.focus({ preventScroll: true });
  if (pocoMovimiento()) {
    capa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
    return;
  }
  if (v.deHome) {
    uno(capa, "[data-bg]")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
    v.fly.style.visibility = "hidden";
  }
  // Solo en vuelo pasa por encima de todo; quieto, se desliza debajo de la barra de "Volver".
  destino.style.zIndex = "5";
  const a = destino.animate([{ transform: desde(v.medida, destino) }, { transform: "none" }], { duration: 400, easing: SAL });
  const listo = () => {
    v.fly.style.visibility = "";
    destino.style.zIndex = "";
  };
  a.onfinish = listo;
  a.oncancel = listo;
  todos(capa, "[data-fade]").forEach((x) =>
    x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 80, fill: "backwards" }),
  );
  todos(capa, "[data-rise]").forEach((x, i) =>
    x.animate(
      [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
      { duration: 260, delay: 100 + Math.min(i, 3) * 45, easing: SAL, fill: "backwards" },
    ),
  );
}

/** Regresa el flyer a su tarjeta. Si la tarjeta no está a la vista, solo se desvanece. */
export function aterriza(capa: HTMLElement, origen: HTMLElement | null, fin: () => void) {
  const destino = uno(capa, "[data-evfly]");
  const r = origen?.getBoundingClientRect();
  const visible =
    !!r && r.width > 0 && r.bottom > 40 && r.top < innerHeight - 40 && r.right > 20 && r.left < innerWidth - 20;
  if (pocoMovimiento() || !visible || !origen || !destino) {
    capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: pocoMovimiento() ? 150 : 220, fill: "forwards" }).onfinish = fin;
    return;
  }
  origen.style.visibility = "hidden";
  todos(capa, "[data-rise],[data-fade]").forEach((x) =>
    x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: "forwards" }),
  );
  uno(capa, "[data-bg]")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-in-out", fill: "forwards" });
  destino.style.zIndex = "5";
  destino.animate([{ transform: "none" }, { transform: desde(mide(origen), destino) }], {
    duration: 380,
    easing: SAL,
    fill: "forwards",
  }).onfinish = () => {
    origen.style.visibility = "";
    fin();
  };
}
