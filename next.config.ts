import type { NextConfig } from "next";

const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).hostname : null;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // Un solo ancho: los flyers se comprimen pero no se reescalan, así se ven como en el prototipo
    deviceSizes: [828],
    imageSizes: [],
    // 31 días: con las 4 horas por defecto se podría pasar el límite mensual de Vercel.
    // Para cambiar un flyer, lo más simple es subirlo con otro nombre; si no, hay que borrar la copia en Vercel.
    minimumCacheTTL: 2678400,
    // Los flyers pueden venir de Supabase; de ningún otro lado.
    remotePatterns: supabase ? [{ protocol: "https", hostname: supabase, pathname: "/storage/v1/object/public/flyers/**" }] : [],
    // Solo para comparar con el prototipo sin recomprimir los flyers
    unoptimized: process.env.IMAGENES_ORIGINALES === "1",
  },
  outputFileTracingIncludes: { "/evento/[slug]/opengraph-image": ["./assets/*.ttf", "./public/flyers/*"] },
  async headers() {
    return [
      {
        source: "/:ruta*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
