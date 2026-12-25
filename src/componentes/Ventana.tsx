"use client";

import { useLayoutEffect, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { pocoMovimiento } from "@/lib/movimiento";
import { Equis } from "./Iconos";

/** Cierra con animación y luego hace lo que se le pida. */
export function cierraVentana(d: HTMLDialogElement | null, luego: () => void) {
  const panel = d?.querySelector<HTMLElement>(".panel");
  if (!d || !panel || d.dataset.cerrando) return;
  d.dataset.cerrando = "1";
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

/** Hoja desde abajo en celular, ventana en escritorio. */
export function Ventana({ dialogo, titulo, paso, onCerrar, children }: {
  dialogo: RefObject<HTMLDialogElement | null>;
  titulo: string;
  /** Al cambiar, el foco pasa a lo primero del nuevo contenido */
  paso: string | boolean;
  onCerrar: () => void;
  children: ReactNode;
}) {
  const cierra = () => cierraVentana(dialogo.current, onCerrar);

  useLayoutEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, [dialogo]);
  useLayoutEffect(() => {
    dialogo.current?.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
  }, [dialogo, paso]);

  return createPortal(
    <dialog
      ref={dialogo}
      className="app"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        cierra();
      }}
    >
      <div className="sheet">
        <button type="button" className="scrim" tabIndex={-1} aria-label="Cerrar" onClick={cierra} />
        <div className="panel">
          <div className="asa" />
          {children}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}

export function Encabezado({ titulo, children, onCerrar }: { titulo: string; children: ReactNode; onCerrar: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, paddingBottom: 14 }}>
      <div style={{ display: "grid", gap: 6, paddingTop: 8 }}>
        <h2 className="h2" style={{ fontSize: 30 }}>{titulo}</h2>
        <p style={{ fontSize: 15, color: "#A9A9B2" }}>{children}</p>
      </div>
      <button type="button" className="round tap" style={{ background: "#1E1E22" }} aria-label="Cerrar" onClick={onCerrar}><Equis /></button>
    </div>
  );
}

export const CELULAR = /^3\d{9}$/;
export const telBonito = (tel: string) => [tel.slice(0, 3), tel.slice(3, 6), tel.slice(6)].filter(Boolean).join(" ");

export function CampoWhatsApp({ id, etiqueta, tel, mal, onCambio }: {
  id: string; etiqueta: string; tel: string; mal: boolean; onCambio: (tel: string) => void;
}) {
  return (
    <div className="fld">
      <label htmlFor={id}>{etiqueta}</label>
      <div className={"inp" + (mal ? " mal" : "")}>
        <span style={{ color: "#A9A9B2" }}>+57</span>
        <input
          id={id} data-first type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="300 123 4567"
          value={telBonito(tel)} aria-invalid={mal} aria-describedby={mal ? id + "e" : undefined}
          onChange={(e) => onCambio(e.target.value.replace(/\D/g, "").replace(/^57(?=3\d{9})/, "").slice(0, 10))}
        />
      </div>
      {mal && <span className="err" role="alert" id={id + "e"}>Escribe un celular de 10 dígitos.</span>}
    </div>
  );
}

/** Trampa para robots: una persona nunca la ve */
export const Trampa = ({ refe }: { refe: RefObject<HTMLInputElement | null> }) => (
  <input ref={refe} name="web" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1 }} />
);
