const DOW = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const utc = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
};

/** Fecha de hoy en Cali, sin depender del reloj ni la zona del dispositivo. */
export const hoyEnCali = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });

export const suma = (iso: string, dias: number) => {
  const d = utc(iso);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};

export const diasEntre = (a: string, b: string) => Math.round((utc(b).getTime() - utc(a).getTime()) / 864e5);

export const partes = (iso: string) => {
  const d = utc(iso);
  return { n: d.getUTCDate(), mes: MES[d.getUTCMonth()], dia: DOW[d.getUTCDay()] };
};

/** "Sáb 26 dic" */
export const fechaCorta = (iso: string) => {
  const p = partes(iso);
  return `${p.dia} ${p.n} ${p.mes}`;
};

/** "18:00" → "6:00 p. m." con espacios que no se parten */
export const hora12 = (h: string) => {
  const [hh, mm] = h.split(":").map(Number);
  return `${hh % 12 || 12}:${String(mm).padStart(2, "0")}\u00a0${hh < 12 ? "a" : "p"}.\u00a0m.`;
};

export const cuando = (fecha: string, hora: string) => `${fechaCorta(fecha)} · ${hora12(hora)}`;

/** Viernes a domingo próximos; si ya empezó, desde hoy hasta el domingo. */
export const finDeSemana = (hoy: string): [string, string] => {
  const dia = utc(hoy).getUTCDay();
  if (dia === 0) return [hoy, hoy];
  const viernes = suma(hoy, 5 - dia);
  return [dia === 6 ? hoy : viernes, suma(viernes, 2)];
};

export const pesos = (v: number | string) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Sin tildes ni mayúsculas, para buscar */
export const llano = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
