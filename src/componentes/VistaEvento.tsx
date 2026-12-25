"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import { MARCA, SIN_LUGAR } from "@/lib/config";
import { CAMBIO, enSolicitudes, escucha } from "@/lib/direccion";
import { cuando, pesos } from "@/lib/fechas";
import { registraClic } from "@/lib/clics";
import { tienePunto } from "@/lib/mapas";
import { guardaEnviado, leeEnviados } from "@/lib/enviados";
import { mideLista, type VueloLista } from "@/lib/movimiento";
import { ordena, type Solicitud } from "@/lib/solicitudes";
import type { Evento, Modo } from "@/lib/tipos";
import { Contador } from "./Contador";
import { Compartir, Pin, Sale } from "./Iconos";
import { ANCHO_FLYER, Flyer, Tarjeta, type Abrir } from "./Tarjeta";
import { Hoja } from "./Hoja";
import { HojaInteres } from "./HojaInteres";
import { Logo } from "./Logo";
import { Mapa } from "./Mapa";
import { Resumen, TodasSolicitudes, type Interes } from "./Solicitudes";

/** Contenido de un evento. Lo usan la capa sobre la home y la página completa. */
export function VistaEvento({ ev, eventos, hoy, volver, onAbrir, fondoFlyer, onVerMas }: {
  ev: Evento;
  eventos: Evento[];
  hoy: string;
  volver: ReactNode;
  onAbrir?: Abrir;
  /** Imagen ya cargada de la tarjeta: evita un parpadeo mientras llega la grande */
  fondoFlyer?: string;
  onVerMas: () => void;
}) {
  const [hoja, setHoja] = useState<{ modo: Modo; abierta: boolean }>({ modo: "busco", abierta: false });
  /** Lo que acaba de publicar esta persona: se ve de una vez, sin esperar a la base */
  const [propias, setPropias] = useState<Partial<Record<Modo, Solicitud>>>({});
  const [traidas, setTraidas] = useState<{ xs: Solicitud[]; ahora: number } | null>(null);
  const [elegido, setElegido] = useState<Modo | null>(null);
  const [vuelo, setVuelo] = useState<VueloLista | null>(null);
  const [tel, setTel] = useState("");
  /** La solicitud cuyo precio tocó, y por cuáles ya preguntó desde este dispositivo */
  const [elegida, setElegida] = useState<Parameters<Interes["onElegir"]>[0] | null>(null);
  const [enviados, setEnviados] = useState<ReadonlySet<string>>(new Set());
  const cuerpo = useRef<HTMLDivElement>(null);
  const [aviso, setAviso] = useState(0);

  const pasado = ev.fecha < hoy;
  /* Los flyers hechos por nosotros se guardan como "ilustracion-….jpg" */
  const ilustracion = !!ev.flyer?.includes("/ilustracion-");
  const buscan = ev.buscan + (propias.busco ? 1 : 0);
  const venden = ev.venden + (propias.tengo ? 1 : 0);
  /* Next conserva ocultas las páginas anteriores: solo la que está a la vista puede abrir su lista */
  const [vivo, setVivo] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el efecto es lo que avisa si la página se ve o se ocultó
    setVivo(true);
    return () => setVivo(false);
  }, []);
  const abierta = useSyncExternalStore(escucha, enSolicitudes, () => false) && !pasado && vivo;

  const nuevas = Object.values(propias);
  const todas = [...nuevas, ...(traidas?.xs ?? [])];
  const hay = { busco: ordena(todas, "busco").length > 0, tengo: ordena(todas, "tengo").length > 0 };
  const ver: Modo = elegido ?? (hay.tengo || !hay.busco ? "tengo" : "busco");
  const ahora = traidas?.ahora ?? 0;

  useEffect(() => {
    if (pasado) return;
    const corta = new AbortController();
    fetch(`/api/solicitudes?evento=${ev.slug}`, { signal: corta.signal })
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
      .then((xs: Solicitud[]) => {
        if (corta.signal.aborted) return;
        if (enSolicitudes() && new URLSearchParams(location.search).get("ver") === "busco") setElegido("busco");
        setEnviados(leeEnviados());
        setTraidas({ xs, ahora: Date.now() });
      });
    return () => corta.abort();
  }, [ev.slug, pasado]);

  /* Debajo de la lista, el evento queda vivo pero quieto e inalcanzable */
  useEffect(() => {
    if (cuerpo.current) cuerpo.current.inert = abierta;
  }, [abierta]);

  const rutaLista = (m: Modo) => `/evento/${ev.slug}/boletas${m === "busco" ? "?ver=busco" : ""}`;
  function abreLista(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || !cuerpo.current) return;
    e.preventDefault();
    setVuelo(mideLista(cuerpo.current));
    setElegido(ver);
    history.pushState({ capa: (Number(history.state?.capa) || 0) + 1, lista: true }, "", rutaLista(ver));
    dispatchEvent(new Event(CAMBIO));
  }
  function cierraLista() {
    const vuelve = () => cuerpo.current?.querySelector<HTMLElement>("[data-mas]")?.focus({ preventScroll: true });
    if (history.state?.lista) {
      addEventListener("popstate", () => requestAnimationFrame(vuelve), { once: true });
      history.back();
    } else {
      history.replaceState(null, "", `/evento/${ev.slug}`);
      dispatchEvent(new Event(CAMBIO));
      requestAnimationFrame(vuelve);
    }
  }
  const interes: Interes = { enviados, onElegir: setElegida };
  const capaVisible = () => (abierta ? document.querySelector<HTMLElement>(".sols") : cuerpo.current);
  function cierraInteres() {
    const id = elegida?.id;
    // La ventana tiene que salir primero: mientras está abierta, nada de lo que hay debajo recibe el foco.
    flushSync(() => setElegida(null));
    // El precio tocado puede haber pasado a "enviado" o haber salido de la lista.
    const capa = capaVisible();
    (capa?.querySelector<HTMLElement>(`[data-int="${id}"]`) ?? capa?.querySelector<HTMLElement>("[data-act]"))?.focus({ preventScroll: true });
  }
  const mapa = ev.lugar
    ? "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent([ev.lugar, ev.direccion, "Cali, Colombia"].filter(Boolean).join(", "))
    : null;

  const otros = eventos.filter((y) => y.fecha >= hoy && y.slug !== ev.slug);
  const afin = (y: Evento) => y.categorias.some((k) => ev.categorias.includes(k));
  const relacionados = [...otros.filter(afin), ...otros.filter((y) => !afin(y))].slice(0, 4);

  /* Escape hace lo mismo que "Volver". Con el formulario abierto, solo cierra el formulario. */
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.repeat || e.isComposing || e.defaultPrevented) return;
      if (document.querySelector("dialog[open]")) return;
      // El último es el de encima: primero se cierra la lista de solicitudes y luego el evento.
      Array.from(document.querySelectorAll<HTMLElement>("[data-back]")).filter((x) => x.getClientRects().length).at(-1)?.click();
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  }, []);

  async function comparte() {
    registraClic(ev.slug, "compartir");
    const url = `${location.origin}/evento/${ev.slug}`;
    if (matchMedia("(pointer: coarse)").matches && navigator.share) {
      try {
        await navigator.share({ title: ev.nombre, text: `${ev.nombre} · ${cuando(ev.fecha, ev.hora)}`, url });
      } catch {
        /* cerró el menú de compartir */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setAviso((n) => n + 1);
    } catch {
      /* sin permiso para copiar */
    }
  }

  const enlaceMapa = mapa && (
    <a className="lk" style={{ gap: 8, justifySelf: "start" }} href={mapa} target="_blank" rel="noopener"><Pin />Ver en el mapa</a>
  );

  /* Sin solicitudes la columna derecha queda corta: ahí van también los artistas y la descripción */
  const conLista = !pasado && buscan + venden > 0;
  const detalles = (
    <div className="more" data-rise>
      {ev.artistas.length > 0 && (
        <div><h2>Artistas</h2><ul className="arts">{ev.artistas.map((a) => <li key={a}>{a}</li>)}</ul></div>
      )}
      {ev.descripcion && (
        <div><h2>De qué va</h2><p style={{ color: "#C9C9D0", maxWidth: "52ch" }}>{ev.descripcion}</p></div>
      )}
      {ilustracion && <p className="nota">La imagen es una ilustración de {MARCA}, no el flyer oficial del evento.</p>}
    </div>
  );

  return (
    <>
      <div className="bg" data-bg />
      <div className="scr" data-evscr data-evento ref={cuerpo}>
        <div className="bar" data-fade>
          <div className="wrap">
            {volver}
            <Logo alInicio={onVerMas} />
            <button type="button" className="round tap" aria-label="Compartir evento" onClick={comparte}><Compartir /></button>
          </div>
        </div>
        <main className="wrap ev">
          {/* En escritorio son dos columnas; en celular y tableta los bloques se acomodan por áreas (estilos.css) */}
          <div className="der">
            <h1 data-rise>{ev.nombre}</h1>
            <div className="facts" data-rise>
              <span style={{ fontWeight: 600 }}>{cuando(ev.fecha, ev.hora)}</span>
              <span style={{ color: "#A9A9B2" }}>{ev.lugar ?? SIN_LUGAR}</span>
            </div>
            <div className="buy" data-rise>
              {pasado ? (
                <div className="oficial" style={{ padding: "18px 20px", display: "grid", gap: 4 }}>
                  <b style={{ fontSize: 18 }}>Este evento ya pasó</b>
                  <span style={{ color: "#A9A9B2" }}>Mira abajo lo que viene en Cali.</span>
                </div>
              ) : (
                <>
                  <div className="acts">
                    <button type="button" className="act a tap" data-act="busco" onClick={() => setHoja({ modo: "busco", abierta: true })}>Busco boleta</button>
                    <button type="button" className="act b tap" data-act="tengo" onClick={() => setHoja({ modo: "tengo", abierta: true })}>Tengo boleta</button>
                  </div>
                  <Contador buscan={Math.max(buscan, ordena(todas, "busco").length)} venden={Math.max(venden, ordena(todas, "tengo").length)} ver={ver} hay={hay} onElegir={setElegido} />
                  {hay[ver] && <Resumen ev={ev} todas={todas} ver={ver} ahora={ahora} interes={interes} onAbrir={abreLista} />}
                  {(ev.precio || ev.agotado || ev.boleteria) && (
                    <div className="oficial">
                      {ev.agotado ? <span className="agot"><strong>Agotado</strong></span> : ev.precio ? <span className="desde">Desde <b>${pesos(ev.precio)}</b></span> : null}
                      {ev.boleteria && (
                        <a className="lk" href={ev.boleteria} target="_blank" rel="noopener" onClick={() => registraClic(ev.slug, "boleteria")}>Ver boletería oficial<Sale /></a>
                      )}
                    </div>
                  )}
                  <p className="nota">{MARCA} no vende boletas ni maneja pagos. Si una te interesa, le preguntamos a la otra persona y solo compartimos los números si los dos aceptan.</p>
                </>
              )}
            </div>
            {!conLista && detalles}
          </div>
          <div className="izq">
            <span
              className={"fly evfly" + (pasado ? " fin" : "")}
              data-evfly
              style={fondoFlyer ? ({ background: `center/cover url("${fondoFlyer}")` } as CSSProperties) : undefined}
            >
              <Flyer ev={ev} pasado={pasado} sizes={ANCHO_FLYER} alt={`${ilustracion ? "Ilustración" : "Flyer"} de ${ev.nombre}`} urgente />
            </span>
            {mapa && (
              <div className="donde" data-rise>
                {!pasado && tienePunto(ev) ? (
                  <Mapa key={ev.slug} latitud={ev.latitud} longitud={ev.longitud} href={mapa}>{enlaceMapa}</Mapa>
                ) : enlaceMapa}
              </div>
            )}
            {conLista && detalles}
          </div>
        </main>
        {relacionados.length > 0 && (
          <section className="sec grid" data-rise>
            <div className="wrap shead"><h2>Más planes</h2></div>
            <div className="list">
              {relacionados.map((y) => <Tarjeta key={y.slug} ev={y} hoy={hoy} onAbrir={onAbrir} />)}
            </div>
          </section>
        )}
        <div style={{ height: 56 }} />
      </div>
      <Hoja
        ev={ev}
        modo={hoja.modo}
        abierta={hoja.abierta}
        tel={tel}
        setTel={setTel}
        onCerrar={() => {
          setHoja((h) => ({ ...h, abierta: false }));
          capaVisible()?.querySelector<HTMLElement>(`[data-act="${hoja.modo}"]`)?.focus({ preventScroll: true });
        }}
        onVerMas={() => {
          setHoja((h) => ({ ...h, abierta: false }));
          onVerMas();
        }}
        onEnviado={(s) => {
          setPropias((x) => ({ ...x, [s.modo]: s }));
          setElegido(s.modo);
        }}
      />
      {abierta && (
        <TodasSolicitudes
          ev={ev} todas={todas} cargando={!traidas} ver={ver} ahora={ahora} interes={interes} vuelo={vuelo} evento={cuerpo}
          onVer={(m) => { setElegido(m); history.replaceState(history.state, "", rutaLista(m)); }}
          onCerrar={() => { setVuelo(null); cierraLista(); }}
          onPublicar={(modo) => setHoja({ modo, abierta: true })}
        />
      )}
      {elegida && (
        <HojaInteres
          key={elegida.id} ev={ev} s={elegida} ahora={ahora} tel={tel} setTel={setTel} onCerrar={cierraInteres}
          onEnviado={(id) => { guardaEnviado(id); setEnviados((x) => new Set(x).add(id)); }}
          onFuera={(id) => setTraidas((x) => x && { ...x, xs: x.xs.filter((s) => s.id !== id) })}
        />
      )}
      {aviso > 0 && <Aviso key={aviso} fin={() => setAviso(0)} />}
    </>
  );
}

function Aviso({ fin }: { fin: () => void }) {
  useEffect(() => {
    const t = setTimeout(fin, 1800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una sola cuenta por aviso
  }, []);
  return createPortal(
    <div className="app avisos"><div className="toast" role="status">Enlace copiado</div></div>,
    document.body,
  );
}
