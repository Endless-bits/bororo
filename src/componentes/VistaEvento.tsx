"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MARCA, SIN_LUGAR } from "@/lib/config";
import { cuando, pesos } from "@/lib/fechas";
import { registraClic } from "@/lib/clics";
import { tienePunto } from "@/lib/mapas";
import type { Evento, Modo } from "@/lib/tipos";
import { Compartir, Pin } from "./Iconos";
import { Flyer, Tarjeta, type Abrir } from "./Tarjeta";
import { Hoja } from "./Hoja";
import { Logo } from "./Logo";
import { Mapa } from "./Mapa";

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
  const [enviados, setEnviados] = useState<Record<string, true>>({});
  const [aviso, setAviso] = useState(0);

  const pasado = ev.fecha < hoy;
  /* Los flyers hechos por nosotros se guardan como "ilustracion-….jpg" */
  const ilustracion = !!ev.flyer?.includes("/ilustracion-");
  const buscan = ev.buscan + (enviados["busco"] ? 1 : 0);
  const venden = ev.venden + (enviados["tengo"] ? 1 : 0);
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
      document.querySelector<HTMLElement>("[data-back]")?.click();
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

  return (
    <>
      <div className="bg" data-bg />
      <div className="scr" data-evscr>
        <div className="bar" data-fade>
          <div className="wrap">
            {volver}
            <Logo alInicio={onVerMas} />
            <button type="button" className="round tap" aria-label="Compartir evento" onClick={comparte}><Compartir /></button>
          </div>
        </div>
        <main className="wrap ev">
          <span
            className={"fly evfly" + (pasado ? " fin" : "")}
            data-evfly
            style={fondoFlyer ? ({ background: `center/cover url("${fondoFlyer}")` } as CSSProperties) : undefined}
          >
            <Flyer ev={ev} pasado={pasado} sizes="(min-width: 760px) 440px, 100vw" alt={`${ilustracion ? "Ilustración" : "Flyer"} de ${ev.nombre}`} urgente />
          </span>
          <h1 data-rise>{ev.nombre}</h1>
          <div className="facts" data-rise>
            <span style={{ fontWeight: 600 }}>{cuando(ev.fecha, ev.hora)}</span>
            <span style={{ color: "#A9A9B2" }}>{ev.lugar ?? SIN_LUGAR}</span>
            {mapa && !pasado && tienePunto(ev) ? (
              <Mapa key={ev.slug} latitud={ev.latitud} longitud={ev.longitud} href={mapa}>{enlaceMapa}</Mapa>
            ) : enlaceMapa}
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
                {buscan + venden > 0 && (
                  <p style={{ fontSize: 15 }}>
                    <b>{buscan}</b> {buscan === 1 ? "persona busca boleta" : "personas buscan boleta"} · <b>{venden}</b>{" "}
                    {venden === 1 ? "tiene para vender" : "tienen para vender"}
                  </p>
                )}
                {(ev.precio || ev.agotado || ev.boleteria) && (
                  <div className="oficial">
                    {ev.agotado ? <b>Boletas agotadas</b> : ev.precio ? <span>Desde <b style={{ fontSize: 20 }}>${pesos(ev.precio)}</b></span> : null}
                    {ev.boleteria && (
                      <a className="lk" href={ev.boleteria} target="_blank" rel="noopener" onClick={() => registraClic(ev.slug, "boleteria")}>Ver boletería oficial</a>
                    )}
                  </div>
                )}
                <p className="nota">Por ahora no vendemos boletas ni manejamos pagos. Te avisamos por WhatsApp cuando se active la reventa.</p>
              </>
            )}
          </div>
          <div className="more" data-rise>
            {ev.artistas.length > 0 && (
              <div><h2>Artistas</h2><ul className="arts">{ev.artistas.map((a) => <li key={a}>{a}</li>)}</ul></div>
            )}
            {ev.descripcion && (
              <div><h2>De qué va</h2><p style={{ color: "#C9C9D0", maxWidth: "52ch" }}>{ev.descripcion}</p></div>
            )}
            {ilustracion && <p className="nota">La imagen es una ilustración de {MARCA}, no el flyer oficial del evento.</p>}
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
        onCerrar={() => {
          setHoja((h) => ({ ...h, abierta: false }));
          document.querySelector<HTMLElement>(`[data-act="${hoja.modo}"]`)?.focus({ preventScroll: true });
        }}
        onVerMas={() => {
          setHoja((h) => ({ ...h, abierta: false }));
          onVerMas();
        }}
        onEnviado={() => setEnviados((s) => ({ ...s, [hoja.modo]: true }))}
      />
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
