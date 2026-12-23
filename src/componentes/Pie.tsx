import Link from "next/link";
import { MARCA } from "@/lib/config";

export function Pie() {
  return (
    <footer className="wrap foot">
      <span>{MARCA} · Cali, Colombia</span>
      <nav aria-label="Legal">
        <Link href="/terminos" prefetch={false}>Términos</Link>
        <Link href="/datos-personales" prefetch={false}>Datos personales</Link>
      </nav>
    </footer>
  );
}
