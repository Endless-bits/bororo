import type { Metadata } from "next";
import { Vitrina } from "@/componentes/Vitrina";
import { traeEventos } from "@/lib/eventos";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Inicio() {
  return <Vitrina {...await traeEventos()} />;
}
