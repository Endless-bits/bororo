"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ALTO, ANCHO, mapaListo, pideMapa } from "@/lib/mapas";

/**
 * Mapa quieto con el lugar en el centro. Al tocarlo abre lo mismo que "Ver en el mapa".
 * Ese enlace llega como `children` y comparte renglón con los créditos.
 * Si el mapa no carga, desaparece con sus créditos y queda solo el enlace.
 */
export function Mapa({ latitud, longitud, href, children }: {
  latitud: number; longitud: number; href: string; children: ReactNode;
}) {
  const [imagen, setImagen] = useState(() => mapaListo({ latitud, longitud }));
  // Si ya estaba dibujado sale de una; si hubo que esperarlo, entra con un fundido.
  const [espero] = useState(!imagen);
  const [falla, setFalla] = useState(false);

  useEffect(() => {
    let vivo = true;
    pideMapa({ latitud, longitud }).then(
      (url) => { if (vivo) setImagen(url); },
      () => { if (vivo) setFalla(true); },
    );
    return () => { vivo = false; };
  }, [latitud, longitud]);

  return (
    <>
      {!falla && (
        <div className={"mapa" + (espero ? " espero" : "")}>
          {imagen && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- la imagen se dibuja en el navegador */}
              <img src={imagen} width={ANCHO} height={ALTO} alt="" decoding="sync" draggable={false} />
              <svg className="alfiler" width="30" height="38" viewBox="0 0 30 38" aria-hidden="true">
                <path d="M15 36.500S28 24 28 14.500a13 13 0 0 0-26 0C2 24 15 36.500 15 36.500z" fill="var(--ac)" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
                <circle cx="15" cy="14.500" r="4.500" fill="#fff" />
              </svg>
            </>
          )}
          {/* El enlace de texto de abajo hace lo mismo: este no se repite para teclado ni lectores */}
          <a className="toca" href={href} target="_blank" rel="noopener" tabIndex={-1} aria-hidden="true" />
        </div>
      )}
      <div className="bajomapa">
        {children}
        {/* Obligatorio por licencia: a la vista y junto al mapa, sin tener que tocar nada */}
        {!falla && (
          <p className="creditos">
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>
            {" · "}<a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>
          </p>
        )}
      </div>
    </>
  );
}
