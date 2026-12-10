# LANDING PAGE KR

Página de presentación de **KR**, un estudio independiente. Presenta servicios para negocios con lenguaje sencillo, contacto directo y once ejemplos interactivos en páginas independientes.

## Abrir el sitio

Abre `inicio.html` en tu navegador. `index.html` contiene la misma presentación y funciona como entrada principal para un alojamiento web.

También puedes iniciar un servidor local desde esta carpeta:

```sh
python -m http.server 5500 --bind 127.0.0.1
```

Después abre `http://127.0.0.1:5500/inicio.html`.

## Ejemplos incluidos

- **Café Miga Pedidos:** catálogo de comida con fotos y carrito para recoger, pedir a domicilio o comer en el local, con pago simulado, borrador de WhatsApp y vista del negocio.
- **Casa Laurel:** pedidos desde la mesa y entre meseros y cocina, con seguimiento de cada comanda.
- **Óptica Clara:** servicios, sucursales, indicaciones y cita de ejemplo.
- **Vivero Raíz:** actividades por sede y solicitud de visita.
- **Cortes por turnos:** efectivo esperado, faltantes o sobrantes e historial descargable.

- **Café Miga Sucursales:** página de cafetería con horarios, menú, filtros y pedido para recoger de muestra.
- **Plásticos Punto:** catálogo, precios por volumen y cotización descargable.

- **Ferre Norte:** inventario de ferretería, entradas y salidas, bitácora y reportes.
- **Forma:** tienda de ropa, tallas, colores, bolsa de compra y pedido simulado.
- **Café Miga:** conteo de billetes y monedas, diferencias y cierre de caja.
- **Estudio Oliva:** servicios, horarios, reservas de prueba y cancelaciones.

Los negocios, productos e importes son ficticios. Las demostraciones conservan sus cambios en el navegador y no realizan cobros, envíos ni reservas reales.

## Archivos

```text
inicio.html / index.html   Presentación de KR
kr-estudio.css            Diseño adaptable
kr-estudio.js             Menú, filtros y contacto
examples/                 Páginas completas de los negocios
assets/                   Tipografías locales, licencias, dibujo de portada y símbolo KR
LEEME.txt                 Instrucciones y detalles del proyecto
```

No requiere instalar paquetes ni configurar una base de datos. Las imágenes de producto se usan en los catálogos de muestra.

## Invitaciones

`invitaciones.html` contiene el catálogo y la cotización. Un enlace privado abre el formulario de datos en esa misma página. El formulario envía la solicitud autorizada al publicador de Cloudflare, que reside en un proyecto independiente.

## Contacto

- Teléfono y WhatsApp: **961 857 8982**
- Correo: **kato2601@outlook.com**

El formulario prepara un mensaje para WhatsApp. La persona puede revisarlo antes de enviarlo.

## Tipografías

Manrope y Space Grotesk incluyen sus licencias SIL Open Font License en `assets/`.
