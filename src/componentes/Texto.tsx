import Link from "next/link";
import type { ReactNode } from "react";
import { Atras } from "./Iconos";
import { Logo } from "./Logo";
import { Pie } from "./Pie";

/** Marco de las páginas de solo texto. */
export function Texto({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="app pagina">
      <div className="bar">
        <div className="wrap"><Link href="/" className="vol tap" style={{ textDecoration: "none" }}><Atras />Volver</Link><Logo /></div>
      </div>
      <main className="wrap texto"><h1>{titulo}</h1>{children}</main>
      <Pie />
    </div>
  );
}
