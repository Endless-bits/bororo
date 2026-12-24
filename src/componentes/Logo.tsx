import Link from "next/link";
import type { MouseEvent } from "react";
import { MARCA } from "@/lib/config";

/** El logo siempre lleva al inicio. `alInicio` reemplaza la navegación cuando ya se está en la home. */
export function Logo({ alInicio }: { alInicio?: () => void }) {
  const toca = alInicio && ((e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    alInicio();
  });
  return (
    <Link href="/" className="brand tap" aria-label={`${MARCA}, ir al inicio`} onClick={toca}>
      {/* eslint-disable-next-line @next/next/no-img-element -- es un SVG: no hay nada que optimizar */}
      <img src="/logo.svg" alt="" width={348} height={84} />
    </Link>
  );
}
