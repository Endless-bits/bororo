"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { MARCA, SIN_LUGAR } from "@/lib/config";
import { cuando, fechaCorta, pesos } from "@/lib/fechas";
import { boletas, PRECIO_MINIMO, tipoValido, type Solicitud } from "@/lib/solicitudes";
import type { Evento, Modo } from "@/lib/tipos";
import { Mas, Menos } from "./Iconos";
import { Precio } from "./Solicitudes";
import { CampoWhatsApp, CELULAR, cierraVentana, Encabezado, telBonito, Trampa, Ventana } from "./Ventana";

const CHISPAS = [[-168, -74, 24], [-96, -98, -40], [-20, -92, 70], [64, -100, 12], [150, -82, -30], [176, 10, 60], [130, 82, -15], [-60, 78, 35], [-172, 40, -60]];

type Props = {
  ev: Evento;
  modo: Modo;
  abierta: boolean;
  /** El número también sirve para "Me interesa": se escribe una sola vez */
  tel: string;
  setTel: (v: string) => void;
  onCerrar: () => void;
  onVerMas: () => void;
  onEnviado: (s: Solicitud) => void;
};

/** Formulario para publicar una solicitud. */
export function Hoja(p: Props) {
  // Lo escrito se conserva al cerrar y volver a abrir, como en el prototipo.
  const [cantidad, setCantidad] = useState(1);
  const [tipo, setTipo] = useState("");
  const [precio, setPrecio] = useState("");
  const [acepta, setAcepta] = useState(false);
  if (!p.abierta) return null;
  return <Contenido {...p} {...{ cantidad, setCantidad, tipo, setTipo, precio, setPrecio, acepta, setAcepta }} />;
}

type Campos = {
  cantidad: number; setCantidad: (v: number) => void;
  tipo: string; setTipo: (v: string) => void;
  precio: string; setPrecio: (v: string) => void;
  acepta: boolean; setAcepta: (v: boolean) => void;
};

function Contenido({ ev, modo, onCerrar, onVerMas, onEnviado, ...c }: Props & Campos) {
  const id = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const trampa = useRef<HTMLInputElement>(null);
  const [intento, setIntento] = useState(false);
  const [clave, setClave] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [estado, setEstado] = useState<"form" | "enviando" | "error" | "listo">("form");

  const busco = modo === "busco";
  const listo = estado === "listo";
  const titulo = busco ? "Busco boleta" : "Tengo boleta";
  const telMal = intento && !CELULAR.test(c.tel);
  const aceptaMal = intento && !c.acepta;
  const precio = Number(c.precio);
  const precioMal = intento && precio < PRECIO_MINIMO;
  const tipoMal = !tipoValido(c.tipo);
  const enlace = clave && `${location.origin}/mi-solicitud#${clave}`;
  const clase = "act tap " + (busco ? "a" : "b");

  const cierra = (luego: () => void) => cierraVentana(dialogo.current, luego);

  async function envia() {
    if (estado === "enviando") return;
    if (!CELULAR.test(c.tel) || precio < PRECIO_MINIMO || tipoMal || !c.acepta) {
      setIntento(true);
      // Lleva a lo primero que falta: en celular puede quedar fuera de la vista.
      requestAnimationFrame(() => dialogo.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setEstado("enviando");
    try {
      const r = await fetch("/api/interes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          evento: ev.slug, modo, celular: c.tel, cantidad: c.cantidad, tipo: c.tipo.trim() || null,
          precio, acepta: c.acepta, web: trampa.current?.value ?? "",
        }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const { clave: nueva } = (await r.json()) as { clave?: string };
      setClave(nueva ?? "");
      setEstado("listo");
      onEnviado({ propia: true, modo, cantidad: c.cantidad, precio, tipo: c.tipo.trim() || null, desde: new Date().toISOString() });
    } catch {
      setEstado("error");
    }
  }

  return (
    <Ventana dialogo={dialogo} titulo={titulo} paso={listo} onCerrar={onCerrar}>
      {!listo ? (
            <form noValidate onSubmit={(e) => { e.preventDefault(); envia(); }}>
              <Encabezado titulo={titulo} onCerrar={() => cierra(onCerrar)}>{ev.nombre}<br />{cuando(ev.fecha, ev.hora)}</Encabezado>
              <div style={{ display: "grid", gap: 16 }}>
                <CampoWhatsApp id={id + "t"} etiqueta="WhatsApp" tel={c.tel} mal={telMal} onCambio={c.setTel} />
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
                    <div className={"inp" + (tipoMal ? " mal" : "")}><input id={id + "k"} aria-invalid={tipoMal} aria-describedby={tipoMal ? id + "ke" : undefined} type="text" maxLength={40} placeholder="General, VIP…" value={c.tipo} onChange={(e) => c.setTipo(e.target.value)} /></div>
                  </div>
                </div>
                {tipoMal && <span className="err" role="alert" id={id + "ke"}>En el tipo no van teléfonos ni enlaces.</span>}
                <div className="fld">
                  <label htmlFor={id + "p"}>{busco ? "¿Hasta cuánto pagarías?" : "¿En cuánto la vendes?"}</label>
                  <div className={"inp" + (precioMal ? " mal" : "")}>
                    <span style={{ color: "#A9A9B2" }}>$</span>
                    <input
                      id={id + "p"} type="text" inputMode="numeric" placeholder="120.000" value={c.precio ? pesos(c.precio) : ""}
                      required aria-invalid={precioMal} aria-describedby={precioMal ? id + "pe" : undefined}
                      onChange={(e) => c.setPrecio(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8))}
                    />
                    <span className="opt">por boleta</span>
                  </div>
                  {precioMal && <span className="err" role="alert" id={id + "pe"}>{c.precio ? "Escribe el precio completo, como 120.000." : "Escribe el precio por boleta."}</span>}
                </div>
                <div className="vista">
                  <small>Así la verán los demás</small>
                  <div>
                    <span><b>{boletas(c.cantidad)}</b><small>{[tipoMal ? "" : c.tipo.trim(), "hace poco"].filter(Boolean).join(" · ")}</small></span>
                    {precio >= PRECIO_MINIMO ? <Precio precio={precio} /> : <span className="pre sin">Tu precio</span>}
                  </div>
                </div>
                <Trampa refe={trampa} />
                <div>
                  <label className="ok">
                    <input type="checkbox" aria-invalid={aceptaMal} checked={c.acepta} onChange={(e) => c.setAcepta(e.target.checked)} />
                    <span>Acepto que {MARCA} publique esta solicitud <b>sin mi nombre ni mi número</b> y me escriba por WhatsApp sobre este evento. <Link href="/datos-personales" target="_blank" style={{ textUnderlineOffset: 4 }}>Cómo cuidamos tus datos</Link></span>
                  </label>
                  {aceptaMal && <span className="err" role="alert">Marca la casilla para poder publicarla.</span>}
                </div>
                <button type="submit" className={clase} aria-busy={estado === "enviando"}>Publicar solicitud</button>
                {estado === "error" && <span className="err" role="alert">No pudimos publicar tu solicitud. Intenta otra vez.</span>}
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
                Listo. Tu solicitud ya se ve.
              </h2>
              <p style={{ color: "#A9A9B2" }}>Te escribimos al +57 {telBonito(c.tel).replaceAll(" ", "\u00a0")} cuando alguien se interese.</p>
              {enlace && (
                <div className="enl">
                  <h3>Guarda tu enlace privado</h3>
                  <p>Con él cambias el precio o quitas la solicitud cuando ya no la necesites. No lo compartas.</p>
                  <a className="act a tap" target="_blank" rel="noopener" href={`https://wa.me/57${c.tel}?text=${encodeURIComponent(`Mi solicitud en ${MARCA}: ${ev.nombre}. Para cambiarla o quitarla: ${enlace}`)}`}>Guardarlo en mi WhatsApp</a>
                  <button type="button" className="act c tap" onClick={() => navigator.clipboard.writeText(enlace).then(() => setCopiado(true), () => {})}><span aria-live="polite">{copiado ? "Enlace copiado" : "Copiar enlace"}</span></button>
                </div>
              )}
              <div className="dosl">
                <button type="button" className="lk" data-first onClick={() => cierra(onCerrar)}>Volver al evento</button>
                <button type="button" className="lk" onClick={() => cierra(onVerMas)}>Ver más eventos</button>
              </div>
            </div>
          )}
    </Ventana>
  );
}
