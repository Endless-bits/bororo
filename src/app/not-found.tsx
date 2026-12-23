import Link from "next/link";
import { Texto } from "@/componentes/Texto";

export default function NoExiste() {
  return (
    <Texto titulo="Esta página no existe.">
      <p style={{ padding: "8px 0 22px" }}>Puede que el evento haya cambiado de dirección o ya no esté publicado.</p>
      <Link href="/" className="chip tap" style={{ textDecoration: "none" }}>Ver los eventos de Cali</Link>
    </Texto>
  );
}
