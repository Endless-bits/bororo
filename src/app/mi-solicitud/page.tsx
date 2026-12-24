import type { Metadata } from "next";
import { VistaMiSolicitud } from "@/componentes/VistaMiSolicitud";

export const metadata: Metadata = { title: "Tu solicitud", robots: { index: false, follow: false } };

export default function MiSolicitud() {
  return <VistaMiSolicitud />;
}
