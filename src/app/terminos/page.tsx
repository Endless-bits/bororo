import type { Metadata } from "next";
import { Texto } from "@/componentes/Texto";
import { CORREO, INSTAGRAM, MARCA } from "@/lib/config";

export const metadata: Metadata = { title: "Términos de uso", alternates: { canonical: "/terminos" } };

export default function Terminos() {
  return (
    <Texto titulo="Términos de uso">
      <h2>Qué hacemos</h2>
      <p>{MARCA} reúne información de eventos en Cali y te deja publicar si buscas o tienes una boleta y en qué precio. No vendemos boletas, no manejamos pagos y no intermediamos entre personas.</p>
      <h2>Información de los eventos</h2>
      <p>Tomamos fechas, lugares y precios de los organizadores y las boleterías. Pueden cambiar sin que nos enteremos a tiempo: antes de comprar o de salir, confírmalos en la boletería oficial.</p>
      <h2>Compras</h2>
      <p>La compra se hace en la boletería oficial, con sus propias condiciones. No respondemos por esa compra, por cambios ni por cancelaciones del evento.</p>
      <h2>Solicitudes de “Busco” y “Tengo boleta”</h2>
      <p>Publicar una solicitud no aparta ni te obliga a comprar o vender nada. Escribe un número que sea tuyo y un precio real. Cada persona pone su precio: no lo verificamos, y podemos quitar solicitudes falsas u ofensivas.</p>
      <h2>Flyers y marcas</h2>
      <p>Los flyers y nombres pertenecen a sus dueños y se usan para informar sobre el evento. Si eres el organizador y quieres corregir o retirar algo, escríbenos a <a href={`mailto:${CORREO}`}>{CORREO}</a> y lo hacemos el mismo día.</p>
      <h2>Contacto</h2>
      <p>Correo: <a href={`mailto:${CORREO}`}>{CORREO}</a>. Instagram: <a href={`https://www.instagram.com/${INSTAGRAM}/`} target="_blank" rel="noopener">@{INSTAGRAM}</a>.</p>
    </Texto>
  );
}
