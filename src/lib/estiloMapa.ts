import type { ExpressionSpecification, StyleSpecification } from "maplibre-gl";

/* Estilo propio y mínimo del mapa, con los colores del sitio. Los datos son de
   OpenStreetMap y los sirve OpenFreeMap: gratis y sin llave. */

const clase = (...c: string[]): ExpressionSpecification => ["match", ["get", "class"], c, true, false];
const ancho = (z13: number, z17: number): ExpressionSpecification => ["interpolate", ["exponential", 1.4], ["zoom"], 13, z13, 17, z17];
const redondo = { "line-cap": "round", "line-join": "round" } as const;
const datos = { source: "calles" } as const;

export const ESTILO: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: { calles: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
  layers: [
    { id: "fondo", type: "background", paint: { "background-color": "#0B0B0D" } },
    { id: "verde", type: "fill", ...datos, "source-layer": "landcover", filter: clase("grass", "wood"), paint: { "fill-color": "#131714" } },
    { id: "parques", type: "fill", ...datos, "source-layer": "park", paint: { "fill-color": "#131714" } },
    { id: "agua", type: "fill", ...datos, "source-layer": "water", paint: { "fill-color": "#26323B" } },
    { id: "rios", type: "line", ...datos, "source-layer": "waterway", paint: { "line-color": "#26323B", "line-width": ancho(1.5, 5) } },
    { id: "edificios", type: "fill", ...datos, "source-layer": "building", paint: { "fill-color": "#27272B", "fill-outline-color": "#151518" } },
    { id: "calles", type: "line", ...datos, "source-layer": "transportation", filter: clase("minor", "service"), layout: redondo, paint: { "line-color": "#3B3D4B", "line-width": ancho(1, 6) } },
    { id: "avenidas", type: "line", ...datos, "source-layer": "transportation", filter: clase("motorway", "trunk", "primary", "secondary", "tertiary"), layout: redondo, paint: { "line-color": "#565867", "line-width": ancho(2, 11) } },
    {
      id: "nombres", type: "symbol", ...datos, "source-layer": "transportation_name",
      layout: {
        "symbol-placement": "line", "symbol-spacing": 220, "text-field": ["get", "name"],
        "text-font": ["Noto Sans Regular"], "text-size": 11, "text-max-angle": 30,
      },
      paint: { "text-color": "#C9C9D0", "text-halo-color": "#0B0B0D", "text-halo-width": 1.4 },
    },
  ],
};
