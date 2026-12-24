/** Animaciones del prototipo con Web Animations: el vuelo del flyer de ida y vuelta. */

export const SAL = "cubic-bezier(.22,.9,.24,1)";

export const pocoMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export type Medida = { x: number; y: number; w: number; giro: number; radio: number };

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
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: fly.offsetWidth, giro, radio: parseFloat(getComputedStyle(fly).borderTopLeftRadius) || 0 };
}

/**
 * Pone `destino` exactamente donde estaba la medida. El borde se compensa, porque la escala también lo agranda.
 * `corte` esconde lo que en el evento queda debajo de la barra de "Volver".
 */
function pose(m: Medida, destino: HTMLElement, corte = 0): Keyframe {
  const r = destino.getBoundingClientRect();
  const escala = m.w / destino.offsetWidth;
  return {
    transform: `translate(${m.x - r.left - r.width / 2}px,${m.y - r.top - r.height / 2}px) rotate(${m.giro}deg) scale(${escala})`,
    borderRadius: `${m.radio / escala}px`,
    clipPath: `inset(${corte / escala}px 0px 0px 0px)`,
  };
}

/** Da a la miniatura su tamaño grande sin mover lo que la rodea: así vuela nítida, encogida y no estirada. */
function agranda(fly: HTMLElement, w: number) {
  const [w0, h0] = [fly.offsetWidth, fly.offsetHeight];
  fly.style.width = `${w}px`;
  fly.style.marginRight = `${w0 - w}px`;
  fly.style.marginBottom = `${h0 - fly.offsetHeight}px`;
}
const encoge = (fly: HTMLElement) => ["width", "margin-right", "margin-bottom", "z-index"].forEach((p) => fly.style.removeProperty(p));

/** Cuánto de un flyer con esa medida queda debajo de la barra del evento. */
function bajoBarra(evento: HTMLElement, fly: HTMLElement, m: Medida) {
  const barra = uno(evento, ".bar")?.getBoundingClientRect().bottom ?? 0;
  return Math.min(Math.max(0, barra - (m.y - fly.offsetHeight / 2)), fly.offsetHeight);
}

const uno = (raiz: HTMLElement, s: string) => raiz.querySelector<HTMLElement>(s);
const todos = (raiz: HTMLElement, s: string) => Array.from(raiz.querySelectorAll<HTMLElement>(s));

export type Vuelo = { medida: Medida; fly: HTMLElement; deHome: boolean; imagen: string; corte?: number };

export function despega(capa: HTMLElement, v: Vuelo, dura = 400, mini = false) {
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
  const quieto = mide(destino);
  if (mini) agranda(destino, v.medida.w);
  const a = destino.animate([pose(v.medida, destino, v.corte), pose(quieto, destino)], { duration: dura, easing: SAL });
  const listo = () => {
    v.fly.style.visibility = "";
    encoge(destino);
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

/** Regresa el flyer a su tarjeta. Si la tarjeta no está a la vista, solo se desvanece. Desde una lista vuelve siempre a su `evento`. */
export function aterriza(capa: HTMLElement, origen: HTMLElement | null, fin: () => void, evento?: HTMLElement) {
  const destino = uno(capa, "[data-evfly]");
  const r = origen?.getBoundingClientRect();
  const visible =
    !!r && r.width > 0 && (!!evento || r.bottom > 40 && r.top < innerHeight - 40 && r.right > 20 && r.left < innerWidth - 20);
  if (pocoMovimiento() || !visible || !origen || !destino) {
    capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: pocoMovimiento() ? 150 : 220, fill: "forwards" }).onfinish = fin;
    return;
  }
  // Si aún venía llegando, el regreso empieza justo donde va.
  const { x, y, giro, radio } = mide(destino);
  const aqui: Medida = { x, y, giro, radio, w: destino.getBoundingClientRect().width };
  destino.getAnimations().forEach((a) => {
    a.onfinish?.call(a, new Event("finish") as AnimationPlaybackEvent);
    a.onfinish = a.oncancel = null;
    a.cancel();
  });
  aqui.radio = (radio * aqui.w) / destino.offsetWidth;
  if (evento) agranda(destino, origen.offsetWidth);
  const alla = mide(origen);
  origen.style.visibility = "hidden";
  todos(capa, "[data-rise],[data-fade]").forEach((x) =>
    x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: "forwards" }),
  );
  uno(capa, "[data-bg]")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-in-out", fill: "forwards" });
  destino.style.zIndex = "5";
  destino.animate([pose(aqui, destino), pose(alla, destino, evento && bajoBarra(evento, origen, alla))], {
    duration: 380,
    easing: SAL,
    fill: "forwards",
  }).onfinish = () => {
    origen.style.visibility = "";
    fin();
  };
}

/* Solicitudes: el flyer se encoge hasta el encabezado y las filas del resumen viajan a su lugar en la lista. */

type Punto = { x: number; y: number };
export type VueloLista = Vuelo & { filas: Punto[][] };

/** Esquina de cada texto y borde derecho de cada precio: el ancho de la fila cambia, ellos no. */
const puntos = (raiz: HTMLElement) =>
  todos(raiz, "[data-fila]").slice(0, 4).map((f) => {
    const [a, b] = Array.from(f.children, (x) => x.getBoundingClientRect());
    return [{ x: a.left, y: a.top }, { x: b.right, y: b.top }];
  });

/** Se llama antes de abrir la lista, con el evento todavía en pantalla. */
export function mideLista(evento: HTMLElement): VueloLista | null {
  const fly = uno(evento, "[data-evfly]");
  const resumen = uno(evento, "[data-resumen]");
  if (!fly || !resumen) return null;
  // En celular el flyer ya quedó arriba, fuera de la vista: sale desde el borde para que se vea llegar.
  const medida = mide(fly);
  medida.y = Math.max(medida.y, fly.offsetHeight * -0.3);
  return { medida, fly, deHome: true, imagen: "", corte: bajoBarra(evento, fly, medida), filas: puntos(resumen) };
}

/** El encabezado y las líneas aparecen y se van con el fondo, no de golpe. */
function bordes(capa: HTMLElement, ida: boolean) {
  const nada = { backgroundColor: "transparent", borderColor: "transparent" };
  todos(capa, ".cab,[data-fila]").forEach((x) => {
    const e = getComputedStyle(x);
    const pleno = { backgroundColor: e.backgroundColor, borderColor: e.borderColor };
    x.animate(ida ? [nada, pleno] : [pleno, nada], { duration: ida ? 260 : 160, easing: "ease-out", fill: ida ? "none" : "forwards" });
  });
}

const viaja = (fila: HTMLElement, otros: Punto[], propios: Punto[], ida: boolean) =>
  Array.from(fila.children).forEach((x, j) => {
    const lejos = { transform: `translate(${otros[j].x - propios[j].x}px,${otros[j].y - propios[j].y}px)` };
    const aqui = { transform: "none" };
    x.animate(ida ? [lejos, aqui] : [aqui, lejos], { duration: ida ? 480 : 380, easing: SAL, fill: ida ? "none" : "forwards" });
  });

export function abreLista(capa: HTMLElement, v: VueloLista | null) {
  if (!v) {
    uno(capa, "[data-back]")?.focus({ preventScroll: true });
    capa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    return;
  }
  despega(capa, v, 480, true);
  if (pocoMovimiento()) return;
  bordes(capa, true);
  const aqui = puntos(capa);
  todos(capa, "[data-fila]").forEach((f, i) => {
    if (v.filas[i] && aqui[i]) viaja(f, v.filas[i], aqui[i], true);
    else {
      f.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], {
        duration: 280, delay: 120 + Math.min(i - v.filas.length, 5) * 45, easing: SAL, fill: "backwards",
      });
    }
  });
}

/** Todo regresa al evento. `completa` es falso si hay un filtro: ahí las filas ya no son las del resumen. */
export function cierraLista(capa: HTMLElement, evento: HTMLElement | null, completa: boolean, fin: () => void) {
  const origen = evento && uno(evento, "[data-evfly]");
  const resumen = evento && uno(evento, "[data-resumen]");
  if (!pocoMovimiento() && origen) {
    const alla = resumen ? puntos(resumen) : [];
    const aqui = puntos(capa);
    const arriba = (uno(capa, ".scr")?.scrollTop ?? 0) < 40;
    const aLaVista = alla.length > 0 && alla[0][0].y < innerHeight;
    todos(capa, "[data-fila]").forEach((f, i) => {
      if (completa && arriba && aLaVista && alla[i] && aqui[i]) viaja(f, alla[i], aqui[i], false);
      else f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: "forwards" });
    });
    todos(capa, ".car,.nota").forEach((x) => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: "forwards" }));
    bordes(capa, false);
  }
  aterriza(capa, origen, fin, evento ?? undefined);
}
