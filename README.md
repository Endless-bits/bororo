# Bororó

Sitio web con los eventos de Cali y el aviso "Busco / Tengo boleta". Next.js, Supabase y CSS propio; las animaciones usan la API nativa del navegador (Web Animations).

## Correrlo en tu computador

```bash
pnpm install
cp .env.example .env.local   # y llena los valores
pnpm dev
```

Sin las variables de Supabase el sitio muestra los eventos de ejemplo, pero el formulario no guarda.

## Publicar un evento

En Supabase → Table Editor:

1. **lugares**: crea el lugar si no existe. Para que salga el mapa, llena `latitud` y `longitud`: en Google Maps, clic derecho sobre el sitio y clic en los números para copiarlos (el primero es la latitud). Sin ellos queda solo el enlace.
2. **Storage → flyers**: sube el flyer en JPG o PNG (máximo 5 MB, ideal 4:5 y 1080 px de ancho).
3. **eventos**: crea la fila. `slug` es el final de la dirección, sin tildes ni espacios (`noche-de-salsa-25-dic`); en `flyer` va el nombre del archivo. Déjalo en `borrador` mientras lo revisas y pásalo a `publicado`.

El cambio aparece en el sitio en unos cinco minutos, sin volver a publicar. Los campos tienen su explicación en la propia tabla.

## Ver quién busca y quién tiene

Tabla **interesados**. Contiene números de WhatsApp: solo se ve desde el panel de Supabase; el sitio no puede leerla. Con `RESEND_API_KEY` cada formulario llega también a info@bororo.co.

## Antes de publicarlo de verdad

- Llena `NEXT_PUBLIC_RESPONSABLE`: el nombre sale en el aviso de datos. Marca, correo, dominio e Instagram ya están en `src/lib/config.ts`.
- Pon `NEXT_PUBLIC_INDEXAR=1`: permite que Google lo indexe y oculta los eventos inventados (`es_ejemplo`).

## Dónde está cada cosa

| Carpeta | Qué hay |
|---|---|
| `src/componentes/Vitrina.tsx` | Home, filtros y la capa del evento |
| `src/lib/movimiento.ts` | El vuelo del flyer, ida y vuelta |
| `src/app/estilos.css` | Todos los estilos; el color de acento es `--ac` |
| `supabase/migrations` | Tablas, permisos y funciones |
