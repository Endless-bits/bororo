"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { CORREO } from "@/lib/config";
import { cuando, hoyEnCali, pesos } from "@/lib/fechas";
import { boletas, PRECIO_MINIMO, tipoValido, type MiSolicitud } from "@/lib/solicitudes";
import { Dormida } from "./Contador";
import { Atras, Mas, Menos } from "./Iconos";
import { Logo } from "./Logo";
import { Precio } from "./Solicitudes";

const escucha = (f: () => void) => {
  addEventListener("hashchange", f);
  return () => removeEventListener("hashchange", f);
};
const pide = (datos: Record<string, unknown>) =>
  fetch("/api/mi-solicitud", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) });

type Estado = { que: "cargando" } | { que: "nada" } | { que: "error" } | { que: "ver" | "quitada"; s: MiSolicitud };

/** Página del enlace privado: cambiar el precio, la cantidad o el tipo, o quitar la solicitud. */
export function VistaMiSolicitud() {
  const clave = useSyncExternalStore(escucha, () => location.hash.slice(1), () => null);
  return clave === null ? <Marco><p className="espera">Cargando…</p></Marco> : <Contenido key={clave} clave={clave} />;
}

function Marco({ evento, children }: { evento?: string; children: ReactNode }) {
  return (
    <div className="app pagina">
      <div className="bar">
        <div className="wrap">
          <Link href={evento ? `/evento/${evento}` : "/"} className="vol tap" style={{ textDecoration: "none" }}><Atras />{evento ? "Ir al evento" : "Inicio"}</Link>
          <Logo />
        </div>
      </div>
      <main className="wrap mia">{children}</main>
    </div>
  );
}

function Contenido({ clave }: { clave: string }) {
  const id = useId();
  const [estado, setEstado] = useState<Estado>({ que: "cargando" });
  const [edita, setEdita] = useState(false);
  const [cantidad, setCantidad] = useState(1);
  const [precio, setPrecio] = useState("");
  const [tipo, setTipo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [falla, setFalla] = useState("");

  useEffect(() => {
    let vivo = true;
    pide({ accion: "ver", clave })
      .then(async (r): Promise<Estado> => (r.ok ? { que: "ver", s: await r.json() } : { que: r.status === 404 || r.status === 400 ? "nada" : "error" }))
      .catch((): Estado => ({ que: "error" }))
      .then((e) => vivo && setEstado(e));
    return () => { vivo = false; };
  }, [clave]);

  if (estado.que === "cargando") return <Marco><p className="espera">Cargando…</p></Marco>;
  if (estado.que === "nada" || estado.que === "error") {
    const nada = estado.que === "nada";
    return (
      <Marco>
        <div className="quitada">
          <Dormida color="var(--tx)" />
          <h1>{nada ? "Este enlace ya no sirve." : "No pudimos abrirla."}</h1>
          <p>{nada ? "La solicitud se quitó o se publicó de nuevo con otro enlace." : "Revisa tu conexión e intenta otra vez."}</p>
          {nada ? <Link href="/" className="act a tap">Ver eventos</Link> : <button type="button" className="act a tap" onClick={() => location.reload()}>Intentar otra vez</button>}
        </div>
      </Marco>
    );
  }

  const { s } = estado;
  const vende = s.modo === "tengo";
  if (estado.que === "quitada") {
    return (
      <Marco evento={s.evento}>
        <div className="quitada" role="status">
          <Dormida color="var(--tx)" />
          <h1>Quitamos tu solicitud.</h1>
          <p>Ya no aparece en el evento. Guardamos tus datos sin publicarlos hasta 6 meses después; si quieres que los borremos antes, escríbenos a {CORREO}.</p>
          <Link href={`/evento/${s.evento}`} className="act a tap">Volver al evento</Link>
          <Link href="/" className="act c tap">Ver más eventos</Link>
        </div>
      </Marco>
    );
  }

  async function manda(datos: Record<string, unknown>, luego: () => void) {
    if (ocupado) return;
    setOcupado(true);
    setFalla("");
    try {
      const r = await pide({ clave, ...datos });
      if (r.ok) luego();
      else if (r.status === 404) setEstado({ que: "nada" });
      else setFalla("No pudimos guardar el cambio. Intenta otra vez.");
    } catch {
      setFalla("No pudimos guardar el cambio. Intenta otra vez.");
    }
    setOcupado(false);
  }
  const quita = (motivo: "logrado" | "desiste") => manda({ accion: "quitar", motivo }, () => {
    setEstado({ que: "quitada", s });
    scrollTo({ top: 0 });
  });
  function guarda() {
    const p = Number(precio), t = tipo.trim() || null;
    if (!tipoValido(tipo)) return document.getElementById(id + "t")?.focus();
    if (p < PRECIO_MINIMO) return setFalla("Escribe el precio completo, como 120.000.");
    manda({ accion: "cambiar", cantidad, precio: p, tipo: t }, () => {
      setEstado({ que: "ver", s: { ...s, cantidad, precio: p, tipo: t } });
      setEdita(false);
    });
  }

  return (
    <Marco evento={s.evento}>
      <div className="sube"><h1>Tu solicitud</h1><p>{s.fecha < hoyEnCali() ? "Este evento ya pasó, así que no se muestra." : "Está publicada. Se quita sola del sitio cuando pase el evento."}</p></div>
      <div className="deque sube">
        {s.flyer && <Image src={s.flyer} alt="" width={800} height={1000} sizes="72px" />}
        <span><b>{s.nombre}</b><small>{cuando(s.fecha, s.hora)}</small></span>
      </div>
      {edita ? (
        <form className="datos sube" noValidate onSubmit={(e) => { e.preventDefault(); guarda(); }}>
          <div className="fld">
            <span className="lb">Cantidad</span>
            <div className="step" role="group" aria-label="Cantidad de boletas">
              <button type="button" className="round tap" aria-label="Una menos" disabled={cantidad <= 1} onClick={() => setCantidad(cantidad - 1)}><Menos /></button>
              <span aria-live="polite">{cantidad}</span>
              <button type="button" className="round tap" aria-label="Una más" disabled={cantidad >= 10} onClick={() => setCantidad(cantidad + 1)}><Mas /></button>
            </div>
          </div>
          <div className="fld">
            <label htmlFor={id + "t"}>Tipo <span className="opt">(opcional)</span></label>
            <div className={"inp" + (tipoValido(tipo) ? "" : " mal")}>
              <input id={id + "t"} type="text" maxLength={40} placeholder="General, VIP…" value={tipo} aria-invalid={!tipoValido(tipo)} onChange={(e) => setTipo(e.target.value)} />
            </div>
            {!tipoValido(tipo) && <span className="err" role="alert">En el tipo no van teléfonos ni enlaces.</span>}
          </div>
          <div className="fld">
            <label htmlFor={id}>{vende ? "¿En cuánto la vendes?" : "¿Hasta cuánto pagarías?"}</label>
            <div className={"inp" + (falla ? " mal" : "")}>
              <span style={{ color: "#A9A9B2" }}>$</span>
              <input id={id} type="text" inputMode="numeric" autoFocus value={precio ? pesos(precio) : ""} onChange={(e) => setPrecio(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8))} />
              <span className="opt">por boleta</span>
            </div>
          </div>
          {falla && <span className="err" role="alert">{falla}</span>}
          <button type="submit" className="act a tap" aria-busy={ocupado}>Guardar cambios</button>
          <button type="button" className="act c tap" onClick={() => { setEdita(false); setFalla(""); }}>Cancelar</button>
        </form>
      ) : (
        <>
          <div className="datos sube">
            <div className="dato"><span>{vende ? "Vendes" : "Buscas"}</span><b>{boletas(s.cantidad)}{s.tipo ? ` · ${s.tipo}` : ""}</b></div>
            <div className="dato"><span>{vende ? "Precio" : "Pagarías hasta"}</span>{s.precio ? <Precio precio={s.precio} /> : <b>Sin precio</b>}</div>
            <div className="dato"><span>WhatsApp</span><b>{s.celular}</b></div>
          </div>
          <div className="botones sube">
            <button type="button" className="act a tap" aria-busy={ocupado} onClick={() => quita("logrado")}>{vende ? "Ya la vendí" : "Ya la conseguí"}</button>
            <button type="button" className="act c tap" onClick={() => { setCantidad(s.cantidad); setPrecio(String(s.precio ?? "")); setTipo(s.tipo ?? ""); setFalla(""); setEdita(true); }}>Cambiar solicitud</button>
            <button type="button" className="lk" onClick={() => quita("desiste")}>{vende ? "Ya no la quiero vender" : "Ya no la busco"}</button>
            {falla && <span className="err" role="alert">{falla}</span>}
          </div>
        </>
      )}
      <p className="nota sube">Este enlace es solo tuyo. Si lo pierdes, publica de nuevo con el mismo número o escríbenos a {CORREO}.</p>
    </Marco>
  );
}
