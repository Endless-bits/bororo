import type { Metadata } from "next";
import { Texto } from "@/componentes/Texto";
import { CORREO, MARCA, RESPONSABLE } from "@/lib/config";

export const metadata: Metadata = { title: "Tratamiento de datos personales", alternates: { canonical: "/datos-personales" } };

export default function DatosPersonales() {
  return (
    <Texto titulo="Tratamiento de datos personales">
      <h2>Quién responde por tus datos</h2>
      <p>{RESPONSABLE ? `${RESPONSABLE}, responsable de ${MARCA}` : MARCA}. Correo: <a href={`mailto:${CORREO}`}>{CORREO}</a>.</p>
      <h2>Qué guardamos</h2>
      <ul>
        <li>Tu número de WhatsApp, solo si lo dejas en “Busco boleta”, “Tengo boleta” o al preguntar por una solicitud.</li>
        <li>El evento, la cantidad, el precio y, si lo escribes, el tipo de boleta.</li>
        <li>La fecha en que aceptaste.</li>
      </ul>
      <h2>Qué se publica</h2>
      <p>Tu solicitud se ve en la página del evento: si buscas o vendes, cuántas boletas, el precio, el tipo y hace cuánto la publicaste. No mostramos tu nombre ni tu número. Con tu enlace privado puedes cambiarla o quitarla cuando quieras; al quitarla, deja de verse, pero la guardamos sin publicar durante el plazo que explicamos abajo.</p>
      <h2>Para qué lo usamos</h2>
      <p>Para escribirte por WhatsApp sobre ese evento. Si preguntas por una solicitud, o alguien pregunta por la tuya, les escribimos a los dos y solo le pasamos tu número a la otra persona si ambos aceptan. Guardamos las solicitudes que quitas para atender reclamos y conocer el historial de precios. Fuera de ese caso, no mostramos tu número ni se lo entregamos a otras personas o empresas para sus propios fines.</p>
      <h2>Dónde se guarda</h2>
      <p>En los servidores de nuestros proveedores de base de datos, alojamiento y correo, que pueden estar fuera de Colombia y lo guardan por encargo nuestro. Nuestro equipo recibe una copia por correo para poder escribirte.</p>
      <h2>Por cuánto tiempo</h2>
      <p>Borramos tu número y lo que escribiste a más tardar 6 meses después del evento, también si quitaste tu solicitud o preguntaste por la de otra persona, o antes si nos lo pides.</p>
      <h2>Tus derechos</h2>
      <p>Puedes conocer, corregir o borrar tus datos, pedir prueba de tu autorización y retirarla cuando quieras. Escríbenos a <a href={`mailto:${CORREO}`}>{CORREO}</a>. Si crees que no cumplimos, puedes quejarte ante la Superintendencia de Industria y Comercio.</p>
      <h2>Medición</h2>
      <p>Contamos las visitas con Vercel Web Analytics, sin cookies y de forma anónima: la página, el sitio desde donde llegas, la ubicación aproximada (país y ciudad) y el tipo de dispositivo y navegador. No enviamos lo que escribes en el buscador.</p>
      <p>Contamos cuántas veces se toca “Ver boletería oficial” y “Compartir” en cada evento, sin saber quién lo hizo. Para evitar abusos guardamos temporalmente una huella cifrada del origen del envío, no tu dirección IP.</p>
    </Texto>
  );
}
