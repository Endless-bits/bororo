import Link from "next/link";
import { CORREO, INSTAGRAM, MARCA } from "@/lib/config";

export function Pie() {
  return (
    <footer className="wrap foot">
      <span>{MARCA} · Cali, Colombia</span>
      <nav aria-label="Contacto y legal">
        <a href={`https://www.instagram.com/${INSTAGRAM}/`} target="_blank" rel="noopener">Instagram</a>
        <a href={`mailto:${CORREO}`}>{CORREO}</a>
        <Link href="/terminos" prefetch={false}>Términos</Link>
        <Link href="/datos-personales" prefetch={false}>Datos personales</Link>
      </nav>
    </footer>
  );
}
