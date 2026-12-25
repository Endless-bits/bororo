"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { MARCA } from "@/lib/config";
import { cuando } from "@/lib/fechas";
import { boletas, haceCuanto, type Solicitud } from "@/lib/solicitudes";
import type { Evento } from "@/lib/tipos";
import { Precio } from "./Solicitudes";
import { CampoWhatsApp, CELULAR, cierraVentana, Encabezado, telBonito, Trampa, Ventana } from "./Ventana";

const BOLETA = "M6 2H58a4 4 0 0 1 4 4V15a6 6 0 0 0 0 12V36a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V27a6 6 0 0 0 0-12V6a4 4 0 0 1 4-4z";

const TEXTOS = {
  tengo: {
    titulo: "Me interesa", elegida: "La boleta que elegiste",
    paso: "Le preguntamos a quien vende si la boleta sigue disponible.", boton: "Preguntar por esta boleta",
    listo: "Listo. Vamos a preguntarle a quien vende.", fuera: "La vendieron o la quitaron mientras mirabas.",
  },
  busco: {
    titulo: "Yo tengo", elegida: "Lo que busca esta persona",
    paso: "Le contamos a quien busca que tienes una boleta.", boton: "Ofrecer mi boleta",
    listo: "Listo. Vamos a contarle a quien busca.", fuera: "Ya la consiguió o dejó de buscar.",
  },
};

/** Se abre al tocar el precio de una solicitud. */
export function HojaInteres({ ev, s, ahora, tel, setTel, onCerrar, onEnviado, onFuera }: {
  ev: Evento; s: Solicitud & { id: string }; ahora: number;
  tel: string; setTel: (v: string) => void;
  onCerrar: () => void; onEnviado: (id: string) => void; onFuera: (id: string) => void;
}) {
  const id = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const trampa = useRef<HTMLInputElement>(null);
  const [acepta, setAcepta] = useState(false);
  const [intento, setIntento] = useState(false);
  const [estado, setEstado] = useState<"form" | "enviando" | "error" | "listo" | "fuera">("form");
  const t = TEXTOS[s.modo];
  const paso = estado === "listo" || estado === "fuera" ? estado : "form";

  const cierra = (luego: () => void) => cierraVentana(dialogo.current, luego);

  async function envia() {
    if (estado === "enviando") return;
    if (!CELULAR.test(tel) || !acepta) {
      setIntento(true);
      requestAnimationFrame(() => dialogo.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setEstado("enviando");
    try {
      const r = await fetch("/api/me-interesa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ evento: ev.slug, solicitud: s.id, celular: tel, precio: s.precio, acepta, web: trampa.current?.value ?? "" }),
      });
      if (r.status === 410) {
        setEstado("fuera");
        onFuera(s.id);
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      setEstado("listo");
      onEnviado(s.id);
    } catch {
      setEstado("error");
    }
  }

  return (
    <Ventana dialogo={dialogo} titulo={t.titulo} paso={paso} onCerrar={onCerrar}>
      {paso === "form" ? (
        <form noValidate onSubmit={(e) => { e.preventDefault(); envia(); }}>
          <Encabezado titulo={t.titulo} onCerrar={() => cierra(onCerrar)}>{ev.nombre}<br />{cuando(ev.fecha, ev.hora)}</Encabezado>
          <div style={{ display: "grid", gap: 18 }}>
            <div className="vista elegida">
              <small>{t.elegida}</small>
              <div>
                <span><b>{boletas(s.cantidad)}</b><small>{[s.tipo, haceCuanto(s.desde, ahora)].filter(Boolean).join(" · ")}</small></span>
                <Precio precio={s.precio} />
              </div>
            </div>
            <CampoWhatsApp id={id + "t"} etiqueta="Tu WhatsApp" tel={tel} mal={intento && !CELULAR.test(tel)} onCambio={setTel} />
            <ol className="pasos">
              {[t.paso, "Te contamos por WhatsApp qué respondió.", "Si los dos aceptan, les pasamos los números para que hablen."].map((x, i) => (
                <li key={x}><i aria-hidden="true">{i + 1}</i><span>{x}</span></li>
              ))}
            </ol>
            <Trampa refe={trampa} />
            <div>
              <label className="ok">
                <input type="checkbox" aria-invalid={intento && !acepta} checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
                <span>Acepto que {MARCA} me escriba por WhatsApp y le pase mi número a esta persona <b>solo si los dos aceptamos</b>. <Link href="/datos-personales" target="_blank" style={{ textUnderlineOffset: 4 }}>Cómo cuidamos tus datos</Link></span>
              </label>
              {intento && !acepta && <span className="err" role="alert">Marca la casilla para poder preguntarle.</span>}
            </div>
            <div style={{ display: "grid", gap: 12 }}>
              <button type="submit" className="act a tap" aria-busy={estado === "enviando"}>{t.boton}</button>
              {estado === "error" && <span className="err" role="alert">No pudimos enviarlo. Intenta otra vez.</span>}
              <p className="nota">{MARCA} no verifica las boletas ni maneja el pago: eso lo acuerdan ustedes.</p>
            </div>
          </div>
        </form>
      ) : (
        <div className="listo" role="status">
          {paso === "listo" ? (
            <svg className="par" width="224" height="156" viewBox="0 0 112 78" aria-hidden="true">
              <g transform="translate(40 6) rotate(9 32 21)" style={{ color: "var(--tx)" }}><path d={BOLETA} strokeDasharray="5 4" /></g>
              <g transform="translate(6 26) rotate(-8 32 21)">
                <path d={BOLETA} style={{ fill: "var(--ac)", stroke: "var(--s1)" }} />
                <path d="M21 21l7 7L43 14" style={{ stroke: "#0B0B0D", strokeWidth: 4.5 }} />
              </g>
            </svg>
          ) : (
            <svg className="nohay" width="168" height="112" viewBox="0 0 64 42" aria-hidden="true">
              <path d={BOLETA} strokeDasharray="5 4" /><path d="M20 18q3.500 4 7 0M37 18q3.500 4 7 0M29 28h6" />
            </svg>
          )}
          <h2 className="h2" style={{ fontSize: 32, lineHeight: 1, textWrap: "balance" }}>{paso === "listo" ? t.listo : "Esta ya no está."}</h2>
          <p style={{ color: "#C9C9D0", maxWidth: "34ch" }}>
            {paso === "listo"
              ? `Te contamos qué responde al +57 ${telBonito(tel).replaceAll(" ", "\u00a0")}. Nadie recibe tu número hasta que los dos acepten.`
              : `${t.fuera} No enviamos tu número a nadie.`}
          </p>
          <button type="button" className="act a tap" style={{ width: "100%", marginTop: 8 }} data-first onClick={() => cierra(onCerrar)}>
            {paso === "listo" ? "Seguir mirando" : "Ver las demás"}
          </button>
        </div>
      )}
    </Ventana>
  );
}
