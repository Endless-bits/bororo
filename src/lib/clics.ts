export type Accion = "boleteria" | "compartir";

/** Cuenta un clic sin datos personales. Nunca bloquea ni falla de cara a la persona. */
export function registraClic(evento: string, accion: Accion) {
  try {
    navigator.sendBeacon("/api/clic", new Blob([JSON.stringify({ evento, accion })], { type: "application/json" }));
  } catch {
    /* la medición es opcional */
  }
}
