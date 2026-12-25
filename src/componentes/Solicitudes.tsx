"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cuando, pesos } from "@/lib/fechas";
import { abreLista, cierraLista, pocoMovimiento, type VueloLista } from "@/lib/movimiento";
import { boletas, haceCuanto, ordena, RANGOS, rangoDe, type Solicitud } from "@/lib/solicitudes";
import type { Evento, Modo } from "@/lib/tipos";
import { Atras, Chulo } from "./Iconos";
import { ANCHO_FLYER, Flyer } from "./Tarjeta";

export const EN_RESUMEN = 4;
const TANDA = 20;
const color = (precio: number) => ({ "--lc": RANGOS[rangoDe(precio)].color }) as CSSProperties;

export const Precio = ({ precio }: { precio: number }) => (
  <span className="pre" style={color(precio)}>${pesos(precio)}<em>c/u</em></span>
);

/** Al tocar un precio empieza "Me interesa". `enviados` son las solicitudes por las que ya preguntó. */
export type Interes = { enviados: ReadonlySet<string>; onElegir: (s: Solicitud & { id: string }) => void };

function PrecioTocable({ s, interes }: { s: Solicitud; interes: Interes }) {
  const { id } = s;
  if (!id || s.propia) return <Precio precio={s.precio} />;
  const texto = <>${pesos(s.precio)}<em>c/u</em></>;
  // Conserva data-int: al cerrar la hoja, el foco vuelve aquí.
  if (interes.enviados.has(id)) return <span className="pre hecho" tabIndex={-1} data-int={id} style={color(s.precio)}><Chulo />{texto}</span>;
  return (
    <button
      type="button" className="pre tap" data-int={id} style={color(s.precio)} aria-haspopup="dialog"
      aria-label={`${s.modo === "tengo" ? "Me interesa" : "Yo tengo"}: ${boletas(s.cantidad)} a $${pesos(s.precio)} cada una`}
      onClick={() => interes.onElegir({ ...s, id })}
    >{texto}</button>
  );
}

function Pista({ xs, ver }: { xs: Solicitud[]; ver: Modo }) {
  if (!xs.some((s) => s.id && !s.propia)) return null;
  return <p className="pista">{ver === "tengo" ? "Toca el precio de la boleta que te interesa." : "Toca el precio si tienes la boleta que buscan."}</p>;
}

function Fila({ s, ahora, i, interes }: { s: Solicitud; ahora: number; i: number; interes: Interes }) {
  const nota = s.propia ? "es tuya" : s.id && interes.enviados.has(s.id) ? "enviado" : "";
  return (
    <li data-fila style={{ "--i": Math.min(i % TANDA, 8) } as CSSProperties}>
      <span><b>{boletas(s.cantidad)}</b><small>{[s.tipo, haceCuanto(s.desde, ahora), nota].filter(Boolean).join(" · ")}</small></span>
      <PrecioTocable s={s} interes={interes} />
    </li>
  );
}

const TITULO = { tengo: "Boletas en venta", busco: "Lo que pagarían" };
const ORDEN = { tengo: "Primero las más baratas", busco: "Primero quienes pagan más" };

/** Las primeras solicitudes, dentro de la página del evento. */
export function Resumen({ ev, todas, ver, ahora, interes, onAbrir }: {
  ev: Evento; todas: Solicitud[]; ver: Modo; ahora: number; interes: Interes; onAbrir: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const xs = ordena(todas, ver);
  return (
    <>
      <div className="lista" key={ver} data-resumen>
        <h2>{TITULO[ver]}</h2>
        <p className="ord">{ORDEN[ver]}</p>
        <Pista xs={xs} ver={ver} />
        <ul className="filas">{xs.slice(0, EN_RESUMEN).map((s, i) => <Fila key={i} s={s} ahora={ahora} i={i} interes={interes} />)}</ul>
        {xs.length > EN_RESUMEN && (
          <a className="mas" data-mas href={`/evento/${ev.slug}/boletas${ver === "busco" ? "?ver=busco" : ""}`} onClick={onAbrir}>
            Ver las {xs.length} solicitudes
          </a>
        )}
      </div>
      <p className="nota">Cada persona pone su precio y Bororó no lo verifica. Nadie ve su nombre ni su número.</p>
    </>
  );
}

/** Todas las solicitudes, en su propia dirección. El flyer y las primeras filas vuelan desde el evento. */
export function TodasSolicitudes({ ev, todas, cargando, ver, ahora, interes, vuelo, evento, onVer, onCerrar, onPublicar }: {
  ev: Evento; todas: Solicitud[]; cargando: boolean; ver: Modo; ahora: number; interes: Interes; vuelo: VueloLista | null;
  /** El evento que quedó debajo: ahí regresa el flyer */
  evento: RefObject<HTMLElement | null>;
  onVer: (m: Modo) => void; onCerrar: () => void; onPublicar: (m: Modo) => void;
}) {
  const capa = useRef<HTMLDivElement>(null);
  const fin = useRef<HTMLParagraphElement>(null);
  const saliendo = useRef(false);
  const [rango, setRango] = useState<number | null>(null);
  const [tope, setTope] = useState(TANDA);
  /* Las primeras filas llegan volando: solo se animan con CSS las que aparecen después de tocar algo. */
  const [tocado, setTocado] = useState(false);

  const deModo = ordena(todas, ver);
  const xs = rango === null ? deModo : deModo.filter((s) => rangoDe(s.precio) === rango);
  const rangos = RANGOS.map((r, i) => ({ ...r, i })).filter((r) => deModo.some((s) => rangoDe(s.precio) === r.i));
  const faltan = xs.length > tope;

  useLayoutEffect(() => {
    if (capa.current) abreLista(capa.current, vuelo);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la entrada ocurre una sola vez
  }, []);

  /* Desplazamiento infinito: la siguiente tanda se agrega antes de llegar al final. */
  useEffect(() => {
    const x = fin.current;
    if (!x || !faltan) return;
    const ojo = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setTope((n) => n + TANDA), {
      root: x.closest(".scr"), rootMargin: "0px 0px 500px 0px",
    });
    ojo.observe(x);
    return () => ojo.disconnect();
  }, [faltan, tope]);

  function cambia(f: () => void) {
    setTocado(true);
    setTope(TANDA);
    capa.current?.querySelector(".scr")?.scrollTo({ top: 0 });
    f();
  }
  function cierra() {
    if (!capa.current || saliendo.current) return;
    saliendo.current = true;
    cierraLista(capa.current, evento.current, rango === null, onCerrar);
  }

  const n = (m: Modo) => todas.reduce((t, s) => t + (s.modo === m ? 1 : 0), 0);
  return createPortal(
    <div className="app capa sols">
      <div className="lay" ref={capa} role="dialog" aria-modal="true" aria-label={`Solicitudes de ${ev.nombre}`}>
        <div className="bg" data-bg />
        <div className="scr">
          <div className="cab">
            <div className="wrap">
              <div className="quien">
                <button type="button" className="round tap" data-back data-fade aria-label="Volver al evento" onClick={cierra}><Atras /></button>
                <span className="fly mini" data-evfly><Flyer ev={ev} sizes={ANCHO_FLYER} urgente /></span>
                <span className="nom" data-fade><b>{ev.nombre}</b><small>{cuando(ev.fecha, ev.hora)}</small></span>
              </div>
              <div className="dos" role="group" aria-label="Qué solicitudes ver" data-ver={ver} data-rise>
                {(["busco", "tengo"] as const).map((m) => (
                  <button key={m} type="button" className="tap" aria-pressed={ver === m} onClick={() => ver !== m && cambia(() => { setRango(null); onVer(m); })}>
                    {m === "tengo" ? "En venta" : "Buscan"} · {n(m)}
                  </button>
                ))}
              </div>
            </div>
            {rangos.length > 1 && (
              <div className="rail" role="group" aria-label="Filtrar por precio" data-rise>
                {[{ i: null, texto: "Todas", color: "#F2F2F2" }, ...rangos].map((r) => (
                  <button key={r.texto} type="button" className="fil tap" aria-pressed={rango === r.i} style={{ "--lc": r.color } as CSSProperties} onClick={(e) => {
                    const b = e.currentTarget, rail = b.parentElement!;
                    rail.scrollTo({ left: b.offsetLeft - (rail.clientWidth - b.offsetWidth) / 2, behavior: pocoMovimiento() ? "auto" : "smooth" });
                    cambia(() => setRango(r.i));
                  }}><i />{r.texto}</button>
                ))}
              </div>
            )}
          </div>
          <div className="wrap cuerpo">
            <Pista xs={xs} ver={ver} />
            <ul className={"filas" + (tocado ? " entran" : "")} key={`${ver}${rango}`}>
              {xs.slice(0, tope).map((s, i) => <Fila key={i} s={s} ahora={ahora} i={i} interes={interes} />)}
            </ul>
            <p className="car" ref={fin} role="status">
              {cargando ? "Cargando…" : faltan ? "Cargando más…" : xs.length ? "Estas son todas" : ver === "tengo" ? "Aún nadie vende la suya" : "Aún nadie busca boleta"}
            </p>
            <p className="nota">Cada persona pone su precio y Bororó no lo verifica. Nadie ve su nombre ni su número.</p>
          </div>
          {!cargando && (
            <div className="pie" data-rise>
              <div className="wrap acts">
                <button type="button" className="act a tap" data-act="busco" onClick={() => onPublicar("busco")}>Busco boleta</button>
                <button type="button" className="act b tap" data-act="tengo" onClick={() => onPublicar("tengo")}>Tengo boleta</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
