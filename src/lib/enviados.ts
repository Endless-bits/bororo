const LLAVE = "bororo:enviados";

/** Solicitudes por las que ya preguntó desde este dispositivo. Solo guarda identificadores, sin el número. */
export function leeEnviados(): Set<string> {
  try {
    const xs: unknown = JSON.parse(localStorage.getItem(LLAVE) ?? "[]");
    return new Set(Array.isArray(xs) ? xs.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function guardaEnviado(id: string) {
  try {
    localStorage.setItem(LLAVE, JSON.stringify([...leeEnviados().add(id)].slice(-200)));
  } catch {
    /* sin almacenamiento: se recuerda solo durante esta visita */
  }
}
