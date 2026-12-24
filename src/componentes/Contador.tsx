import type { Modo } from "@/lib/tipos";

const BORDE = "M6 2H58a4 4 0 0 1 4 4V15a6 6 0 0 0 0 12V36a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V27a6 6 0 0 0 0-12V6a4 4 0 0 1 4-4z";
const CARA = "M20 18q3.500 4 7 0M37 18q3.500 4 7 0M29 28h6";

/** Boleta dormida: todavía no hay nadie de ese lado. */
export const Dormida = ({ color }: { color: string }) => (
  <svg className="tk" width="64" height="42" viewBox="0 0 64 42" style={{ color }} aria-hidden="true">
    <path d={BORDE} strokeDasharray="5 4" /><path d={CARA} />
  </svg>
);

/** Un total. Si tiene solicitudes para mostrar, se toca para verlas. */
function Total({ modo, n, texto, elegido, onElegir }: { modo: Modo; n: number; texto: string; elegido: boolean; onElegir?: (m: Modo) => void }) {
  const cifra = <b style={modo === "busco" ? { color: "var(--ac)" } : undefined}>{n}</b>;
  return onElegir
    ? <button type="button" className={"sel tap " + modo} aria-pressed={elegido} onClick={() => onElegir(modo)}>{cifra} {texto}</button>
    : <p>{cifra} {texto}</p>;
}

/** Cuántas personas buscan y cuántas venden boleta para un evento. */
export function Contador({ buscan, venden, ver, hay, onElegir }: {
  buscan: number; venden: number; ver: Modo; hay: Record<Modo, boolean>; onElegir: (m: Modo) => void;
}) {
  if (!buscan && !venden) {
    return (
      <div className="cont">
        <div className="cero duo">
          <svg width="112" height="78" viewBox="0 0 112 78" aria-hidden="true">
            <g transform="translate(40 6) rotate(9 32 21)" style={{ color: "var(--tx)" }}><path d={BORDE} strokeDasharray="5 4" /></g>
            <g transform="translate(6 26) rotate(-8 32 21)">
              <path d={BORDE} style={{ fill: "var(--ac)", stroke: "var(--s1)" }} />
              <g style={{ color: "#0B0B0D" }}><path d={CARA} /></g>
            </g>
          </svg>
          <div><strong>Aún no hay reventa</strong><span>Si buscas o te sobra una, estrena la lista.</span></div>
        </div>
      </div>
    );
  }
  return (
    <div className="cont">
      {buscan ? (
        <Total modo="busco" n={buscan} texto={buscan === 1 ? "persona busca boleta" : "personas buscan boleta"} elegido={ver === "busco"} onElegir={hay.busco ? onElegir : undefined} />
      ) : (
        <p className="cero"><Dormida color="var(--ac)" />Aún nadie busca boleta</p>
      )}
      {venden ? (
        <Total modo="tengo" n={venden} texto={venden === 1 ? "tiene para vender" : "tienen para vender"} elegido={ver === "tengo"} onElegir={hay.tengo ? onElegir : undefined} />
      ) : (
        <p className="cero"><Dormida color="var(--tx)" />Aún nadie vende la suya</p>
      )}
    </div>
  );
}
