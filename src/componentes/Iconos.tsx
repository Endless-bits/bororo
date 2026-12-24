import type { ReactNode } from "react";

const I = ({ t, children }: { t: number; children: ReactNode }) => (
  <svg className="ic" width={t} height={t} viewBox="0 0 24 24" aria-hidden="true">{children}</svg>
);

export const Lupa = () => <I t={20}><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5L21 21" /></I>;
export const Equis = ({ t = 20 }: { t?: number }) => <I t={t}><path d="M6 6l12 12M18 6L6 18" /></I>;
export const Abajo = () => <I t={16}><path d="M6 9l6 6 6-6" /></I>;
export const Chulo = () => <I t={18}><path d="M5 12.5l4.5 4.5L19 7.5" /></I>;
export const Atras = () => <I t={20}><path d="M15 5l-7 7 7 7" /></I>;
export const Compartir = () => <I t={20}><path d="M12 15V3M7.500 7.500L12 3l4.500 4.500M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></I>;
export const Pin = () => <I t={18}><path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z" /><circle cx="12" cy="9.500" r="2.500" /></I>;
export const Sale = () => (
  <svg className="ic fle" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg>
);
export const Menos = () => <I t={18}><path d="M5 12h14" /></I>;
export const Mas = () => <I t={18}><path d="M5 12h14M12 5v14" /></I>;
