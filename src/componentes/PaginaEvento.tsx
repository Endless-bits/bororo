"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { hoyEnCali } from "@/lib/fechas";
import type { Evento } from "@/lib/tipos";
import { useAcerca } from "@/lib/useAcerca";
import { Atras } from "./Iconos";
import { VistaEvento } from "./VistaEvento";

const nada = () => () => {};

/** Página completa: la que abren Google y los enlaces compartidos. */
export function PaginaEvento({ ev, eventos, hoy: hoyServidor, fijo }: {
  ev: Evento; eventos: Evento[]; hoy: string; fijo: boolean;
}) {
  const router = useRouter();
  const hoy = useSyncExternalStore(nada, () => (fijo ? hoyServidor : hoyEnCali()), () => hoyServidor);
  const acerca = useAcerca(eventos, hoy);
  return (
    <div className="app pagina" {...acerca}>
      <div className="lay">
        <VistaEvento
          ev={ev} eventos={eventos} hoy={hoy} onVerMas={() => router.push("/")}
          volver={<Link href="/" className="vol tap" data-back style={{ textDecoration: "none" }}><Atras />Volver</Link>}
        />
      </div>
    </div>
  );
}
