# KR Invitaciones

El publicador reutiliza las plantillas que están en la raíz del repositorio `LANDING-PAGE-KR`. Cada solicitud crea un registro en Cloudflare D1 y un enlace público `/i/<identificador>`. Un solo Cloudflare Worker sirve el catálogo, el formulario, el editor privado y todas las invitaciones. Las invitaciones recién recibidas aparecen en el editor.

## Probar el despliegue

- [Formulario público](https://kr-invitaciones.kr-publicador-invitaciones.workers.dev/crear)
- [Catálogo de plantillas](https://kr-invitaciones.kr-publicador-invitaciones.workers.dev/invitaciones.html)
- [Editor privado](https://kr-invitaciones.kr-publicador-invitaciones.workers.dev/admin)

El editor de Cloudflare usa el código guardado en `%LOCALAPPDATA%\KRInvitaciones\codigo-editor-cloudflare.txt`. Prueba con un evento ficticio, abre el enlace creado y retíralo desde el editor cuando termines.

## Pruebas locales

Desde esta carpeta, ejecuta `npm run dev` con Node 24 o superior. El formulario está en `http://127.0.0.1:8787/crear` y el editor en `http://127.0.0.1:8787/admin`. El código local se genera en `.local/codigo-editor-local.txt`. `npm test` comprueba publicación, reintentos, validación, privacidad y edición con SQLite.

## Publicación en Cloudflare

1. En la cuenta donde se alojarán las invitaciones, activa el subdominio `workers.dev` si aún no existe y usa el plan Workers Free.
2. Ejecuta `npm ci` si Wrangler aún no está instalado. Autoriza Wrangler en esa cuenta con `npx wrangler login --scopes account:read user:read workers_scripts:write d1:write`. Si tienes varias cuentas, define `CLOUDFLARE_ACCOUNT_ID` con la cuenta de destino antes de publicar.
3. Ejecuta `npm run deploy`. El script instala el esquema de D1, publica el Worker con sus archivos y configura el secreto del editor. El código generado para Cloudflare queda en `%LOCALAPPDATA%\KRInvitaciones\codigo-editor-cloudflare.txt` en Windows. Se puede definir otro mediante `KR_EDITOR_PASSWORD` antes de ejecutar el despliegue.
4. Abre la URL que devuelve Wrangler, prueba el formulario con datos ficticios y comprueba el enlace desde una ventana privada. Abre `/admin` para revisar, editar o retirar la invitación de prueba.

## Recepción desde otro sistema

Envía `POST /api/invitaciones` con `Content-Type: application/json`, un UUID en `Idempotency-Key` y los campos `template` y `names`. El servidor responde `201` con `url`, `slug`, `published` y `revision`. Si no recibes respuesta, repite la solicitud con el mismo UUID y contenido para obtener el mismo enlace. El formulario público ya usa esta API. Si otra web está en un dominio distinto, integra la API desde su servidor o envía a sus usuarios al formulario alojado.

```json
{
  "template": "boda-hacienda",
  "names": "Boda de prueba",
  "date": "2027-06-12",
  "time": "18:00",
  "venue": "Jardín de prueba",
  "message": "Te esperamos."
}
```

También admite `hosts`, `address`, `map`, `dress`, `itinerary`, `reply`, `gifts`, `album`, `music`, `image` y `gallery` como arreglo de hasta cuatro enlaces HTTPS. `email` y `notes` se muestran únicamente en el editor privado. Publicar hace visibles los datos del evento para cualquiera que tenga el enlace.

En el editor puedes cambiar imágenes, elegir colores, añadir CSS por invitación y editar los datos después de publicar. Las fotos de portada subidas se reducen en el navegador. Confirmación de asistencia, música, álbum y mesa de regalos se configuran mediante enlaces.
