/* La dirección manda: /evento/x abre el evento, /evento/x/boletas abre además sus solicitudes. */
export const CAMBIO = "vitrina:direccion";

export const escucha = (f: () => void) => {
  addEventListener("popstate", f);
  addEventListener(CAMBIO, f);
  return () => {
    removeEventListener("popstate", f);
    removeEventListener(CAMBIO, f);
  };
};

const partes = () => location.pathname.match(/^\/evento\/([^/]+)(\/boletas)?$/);
export const slugActual = () => {
  const m = partes();
  return m ? decodeURIComponent(m[1]) : null;
};
export const enSolicitudes = () => !!partes()?.[2];
