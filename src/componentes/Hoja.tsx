"use client";

import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { MARCA, SIN_LUGAR } from "@/lib/config";
import { cuando, fechaCorta, pesos } from "@/lib/fechas";
import { pocoMovimiento } from "@/lib/movimiento";
import type { Evento, Modo } from "@/lib/tipos";
import { Equis, Mas, Menos } from "./Iconos";

const CELULAR = /^3\d{9}$/;
const CHISPAS = [[-168, -74, 24], [-96, -98, -40], [-20, -92, 70], [64, -100, 12], [150, -82, -30], [176, 10, 60], [130, 82, -15], [-60, 78, 35], [-172, 40, -60]];

type Props = {
  ev: Evento;
  modo: Modo;
  abierta: boolean;
  onCerrar: () => void;
  onVerMas: () => void;
  onEnviado: () => void;
};

/** Hoja desde abajo en celular, ventana en escritorio. */
export function Hoja(p: Props) {
  // Lo escrito se conserva al cerrar y volver a abrir, como en el prototipo.
  const [tel, setTel] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [tipo, setTipo] = useState("");
  const [precio, setPrecio] = useState("");
  const [acepta, setAcepta] = useState(false);
  if (!p.abierta) return null;
  return createPortal(
    <Contenido {...p} {...{ tel, setTel, cantidad, setCantidad, tipo, setTipo, precio, setPrecio, acepta, setAcepta }} />,
    document.body,
  );
}

type Campos = {
  tel: string; setTel: (v: string) => void;
  cantidad: number; setCantidad: (v: number) => void;
  tipo: string; setTipo: (v: string) => void;
  precio: string; setPrecio: (v: string) => void;
  acepta: boolean; setAcepta: (v: boolean) => void;
};

function Contenido({ ev, modo, onCerrar, onVerMas, onEnviado, ...c }: Props & Campos) {
  const id = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const cerrando = useRef(false);
  const trampa = useRef<HTMLInputElement>(null);
  const [intento, setIntento] = useState(false);
  const [estado, setEstado] = useState<"form" | "enviando" | "error" | "listo">("form");

  const busco = modo === "busco";
  const listo = estado === "listo";
  const titulo = busco ? "Busco boleta" : "Tengo boleta";
  const telMal = intento && !CELULAR.test(c.tel);
  const aceptaMal = intento && !c.acepta;
  const telBonito = [c.tel.slice(0, 3), c.tel.slice(3, 6), c.tel.slice(6)].filter(Boolean).join(" ");
  const clase = "act tap " + (busco ? "a" : "b");

  useLayoutEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  useLayoutEffect(() => {
    dialogo.current?.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
  }, [listo]);

  function cierra(luego: () => void) {
    const d = dialogo.current;
    const panel = d?.querySelector<HTMLElement>(".panel");
    if (!d || !panel || cerrando.current) return;
    cerrando.current = true;
    const quieto = pocoMovimiento();
    const abajo = d.offsetWidth < 760;
    d.querySelector(".scrim")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
    panel.animate(
      quieto
        ? [{ opacity: 1 }, { opacity: 0 }]
        : abajo
          ? [{ transform: "none" }, { transform: "translateY(100%)" }]
          : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.96)" }],
      { duration: quieto ? 150 : 220, easing: "ease-in", fill: "forwards" },
    ).onfinish = luego;
  }

  async function envia() {
    if (estado === "enviando") return;
    if (!CELULAR.test(c.tel) || !c.acepta) {
      setIntento(true);
      return;
    }
    setEstado("enviando");
    try {
      const r = await fetch("/api/interes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          evento: ev.slug, modo, celular: c.tel, cantidad: c.cantidad, tipo: c.tipo.trim() || null,
          precio: c.precio ? Number(c.precio) : null, acepta: c.acepta, web: trampa.current?.value ?? "",
        }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setEstado("listo");
      onEnviado();
    } catch {
      setEstado("error");
    }
  }

  return (
    <dialog
      ref={dialogo}
      className="app"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        cierra(onCerrar);
      }}
    >
      <div className="sheet">
        <button type="button" className="scrim" tabIndex={-1} aria-label="Cerrar" onClick={() => cierra(onCerrar)} />
        <div className="panel">
          <div className="asa" />
          {!listo ? (
            <form noValidate onSubmit={(e) => { e.preventDefault(); envia(); }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, paddingBottom: 14 }}>
                <div style={{ display: "grid", gap: 6, paddingTop: 8 }}>
                  <h2 className="h2" style={{ fontSize: 30 }}>{titulo}</h2>
                  <p style={{ fontSize: 15, color: "#A9A9B2" }}>{ev.nombre}<br />{cuando(ev.fecha, ev.hora)}</p>
                </div>
                <button type="button" className="round tap" style={{ background: "#1E1E22" }} aria-label="Cerrar" onClick={() => cierra(onCerrar)}><Equis /></button>
              </div>
              <div style={{ display: "grid", gap: 16 }}>
                <div className="fld">
                  <label htmlFor={id + "t"}>WhatsApp</label>
                  <div className={"inp" + (telMal ? " mal" : "")}>
                    <span style={{ color: "#A9A9B2" }}>+57</span>
                    <input
                      id={id + "t"} data-first type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="300 123 4567"
                      value={telBonito} aria-invalid={telMal} aria-describedby={telMal ? id + "te" : undefined}
                      onChange={(e) => c.setTel(e.target.value.replace(/\D/g, "").replace(/^57(?=3\d{9})/, "").slice(0, 10))}
                    />
                  </div>
                  {telMal && <span className="err" role="alert" id={id + "te"}>Escribe un celular de 10 dígitos.</span>}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "148px minmax(0, 1fr)", gap: 12 }}>
                  <div className="fld">
                    <span className="lb">Cantidad</span>
                    <div className="step" role="group" aria-label="Cantidad de boletas">
                      <button type="button" className="round tap" aria-label="Una menos" disabled={c.cantidad <= 1} onClick={() => c.setCantidad(Math.max(1, c.cantidad - 1))}><Menos /></button>
                      <span aria-live="polite">{c.cantidad}</span>
                      <button type="button" className="round tap" aria-label="Una más" disabled={c.cantidad >= 10} onClick={() => c.setCantidad(Math.min(10, c.cantidad + 1))}><Mas /></button>
                    </div>
                  </div>
                  <div className="fld">
                    <label htmlFor={id + "k"}>Tipo <span className="opt">(opcional)</span></label>
                    <div className="inp"><input id={id + "k"} type="text" maxLength={40} placeholder="General, VIP…" value={c.tipo} onChange={(e) => c.setTipo(e.target.value)} /></div>
                  </div>
                </div>
                <div className="fld">
                  <label htmlFor={id + "p"}>{busco ? "¿Hasta cuánto pagarías?" : "¿En cuánto la vendes?"} <span className="opt">(opcional)</span></label>
                  <div className="inp">
                    <span style={{ color: "#A9A9B2" }}>$</span>
                    <input
                      id={id + "p"} type="text" inputMode="numeric" placeholder="120.000" value={c.precio ? pesos(c.precio) : ""}
                      onChange={(e) => c.setPrecio(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8))}
                    />
                    <span className="opt">por boleta</span>
                  </div>
                </div>
                {/* Trampa para robots: una persona nunca la ve */}
                <input ref={trampa} name="web" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1 }} />
                <div>
                  <label className="ok">
                    <input type="checkbox" checked={c.acepta} onChange={(e) => c.setAcepta(e.target.checked)} />
                    <span>Acepto que {MARCA} me escriba por WhatsApp sobre este evento. <Link href="/datos-personales" target="_blank" className="legal">Mi número no se comparte con nadie.</Link></span>
                  </label>
                  {aceptaMal && <span className="err" role="alert">Marca la casilla para poder avisarte.</span>}
                </div>
                <button type="submit" className={clase} aria-busy={estado === "enviando"}>Avísame por WhatsApp</button>
                {estado === "error" && <span className="err" role="alert">No pudimos guardar tu número. Intenta otra vez.</span>}
              </div>
            </form>
          ) : (
            <div className="listo" role="status">
              <div className="bol" aria-hidden="true">
                {CHISPAS.map(([x, y, g], i) => (
                  <u key={i} style={{ transform: `translate(${x}px,${y}px) rotate(${g}deg)`, background: i % 3 ? undefined : "var(--ac)" } as CSSProperties} />
                ))}
                <div className="cu"><b>{ev.nombre}</b><span>{fechaCorta(ev.fecha)}<br />{ev.lugar ?? SIN_LUGAR}</span></div>
                <div className="ta">
                  <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#0B0B0D" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M4.500 12.500l5 5L19.500 7" /></svg>
                </div>
              </div>
              <h2 className="h2" style={{ fontSize: 32, lineHeight: 1, textWrap: "balance" }}>
                {busco ? "Listo. Te avisamos apenas haya boletas." : "Listo. Te avisamos apenas se active la reventa."}
              </h2>
              <p style={{ color: "#A9A9B2" }}>Te escribimos al +57 {telBonito}.</p>
              <button type="button" className={clase} style={{ width: "100%", marginTop: 8 }} data-first onClick={() => cierra(onCerrar)}>Volver al evento</button>
              <button type="button" className="lk" style={{ justifyContent: "center" }} onClick={() => cierra(onVerMas)}>Ver más eventos</button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
