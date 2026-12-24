export type Evento = {
  slug: string;
  nombre: string;
  /** Fecha en Cali, AAAA-MM-DD */
  fecha: string;
  /** Hora en Cali, HH:MM en 24 horas */
  hora: string;
  lugar: string | null;
  direccion: string | null;
  /** Punto del lugar en el mapa. Sin él no hay mapa, solo el enlace. */
  latitud?: number | null;
  longitud?: number | null;
  /** Llega en null mientras MUESTRA_PRECIOS esté apagado */
  precio: number | null;
  /** Se marca en Supabase: tabla eventos, columna agotado */
  agotado?: boolean;
  categorias: string[];
  artistas: string[];
  descripcion: string;
  flyer: string | null;
  boleteria: string | null;
  /** Orden en "Destacados"; null si no va */
  destacado: number | null;
  /** Orden en la rueda del inicio; null para que se complete solo */
  rueda: number | null;
  buscan: number;
  venden: number;
};

export type Modo = "busco" | "tengo";
