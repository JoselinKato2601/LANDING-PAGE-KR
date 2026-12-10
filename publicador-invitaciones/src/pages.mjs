import { escape, templates } from './invitations.mjs';

function shell(title, body, section = '', script = true) {
  return `<!doctype html><html lang="es-MX"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
  <title>${title} | KR Invitaciones</title><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="/studio/estudio.css">
  ${script ? '<script defer src="/eventos-datos.js"></script><script defer src="/studio/estudio.js"></script>' : ''}</head>
  <body data-section="${section}"><a class="skip" href="#principal">Ir al contenido</a>
  <header class="top"><a class="brand" href="/crear"><strong>KR</strong><span>Invitaciones</span></a><nav aria-label="Navegación"><a href="/invitaciones.html#plantillas">Plantillas</a>${section === 'admin' ? '<button type="button" id="logout" class="plain">Cerrar sesión</button>' : ''}</nav></header>
  ${body}</body></html>`;
}

function field(label, name, options = {}) {
  const { type = 'text', max = 160, required = false, multiline = false, placeholder = '' } = options;
  const attributes = `id="field-${name}" name="${name}"${required ? ' required' : ''}${placeholder ? ` placeholder="${placeholder}"` : ''}`;
  return `<label for="field-${name}">${label}${required ? ' <span aria-hidden="true">*</span>' : ''}${multiline ? `<textarea ${attributes} rows="3" maxlength="${max}"></textarea>` : `<input ${attributes} type="${type}" maxlength="${max}">`}</label>`;
}

function templatePicker(selected) {
  const groups = Map.groupBy(templates, item => item.event.label);
  return `<label for="field-template">Plantilla <span aria-hidden="true">*</span><select id="field-template" name="template" required>${[...groups].map(([label, items]) =>
    `<optgroup label="${escape(label)}">${items.map(item => `<option value="${item.id}"${item.id === selected ? ' selected' : ''}>${escape(item.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
}

function details(admin, selected) {
  return `<div class="fields"><div class="pair">${templatePicker(selected)}${field('Nombres o título del evento', 'names', { required: true, max: 100, placeholder: 'Ej. Ana y Luis' })}</div>
    <div class="pair">${field('Fecha', 'date', { type: 'date' })}${field('Hora local', 'time', { type: 'time' })}</div>
    <div class="pair">${field('Lugar', 'venue')}${field('Dirección', 'address', { max: 300 })}</div>
    ${field('Mensaje de bienvenida', 'message', { multiline: true, max: 1500 })}</div>
    <details${admin ? ' open' : ''}><summary>Fotos, enlaces y detalles</summary><div class="fields">
    <div class="pair">${field('Anfitriones', 'hosts')}${field('Vestimenta', 'dress')}</div>
    ${field('Itinerario', 'itinerary', { multiline: true, max: 1000 })}
    <div class="pair">${field('Enlace del mapa', 'map', { type: 'url', max: 1000, placeholder: 'https://' })}${field('Enlace para confirmar asistencia', 'reply', { type: 'url', max: 1000, placeholder: 'https://' })}</div>
    <div class="pair">${field('Enlace de regalos', 'gifts', { type: 'url', max: 1000, placeholder: 'https://' })}${field('Enlace del álbum', 'album', { type: 'url', max: 1000, placeholder: 'https://' })}</div>
    <div class="pair">${field('Enlace de música', 'music', { type: 'url', max: 1000, placeholder: 'https://' })}${field('Enlace de la foto de portada', 'image', { type: 'url', max: 1000, placeholder: 'https://' })}</div>
    ${field('Galería de fotos', 'gallery', { multiline: true, max: 4010, placeholder: 'Hasta cuatro enlaces HTTPS, uno por línea' })}</div></details>
    <details><summary>Contacto y notas para KR</summary><div class="fields"><p class="hint">Estos datos son privados.</p>${field('Correo de contacto', 'email', { type: 'email', max: 254 })}${field('Notas para el equipo', 'notes', { multiline: true, max: 1500 })}</div></details>`;
}

function publishResult() {
  return `<div class="result" id="result" hidden><a id="published-link" target="_blank" rel="noopener noreferrer">Abrir invitación</a><button class="secondary" id="copy-link" type="button">Copiar enlace</button></div><p class="status" id="status" role="status" aria-live="polite"></p>`;
}

export function createPage(selected) {
  const template = templates.find(item => item.id === selected) || templates[0];
  return shell('Crear invitación', `<main id="principal" class="create-layout">
  <aside class="intro"><h1>Crea tu<br><em>invitación digital.</em></h1><p>Elige un diseño, agrega los datos de tu evento y obtén un enlace para compartir con tus invitados.</p>
    <figure class="template-preview"><img id="template-image" src="/${template.image}" alt="${escape(template.alt)}" width="640" height="640"><figcaption id="template-name">${escape(template.name)}</figcaption></figure></aside>
  <section class="panel" aria-label="Datos de la invitación"><form method="post" id="invitation-form">
    ${details(false, template.id)}<p class="hint">Al publicar, los datos del evento serán visibles para quien tenga el enlace.</p>
    <button type="submit">Publicar invitación</button>${publishResult()}
  </form></section></main>`, 'create');
}

export function adminPage(authenticated) {
  if (!authenticated) return shell('Acceso privado', `<main id="principal" class="login-layout"><section class="panel login">
    <h1>Editor de KR</h1><p>Ingresa el código de acceso del equipo.</p>
    <form method="post" id="login-form"><label for="access">Código de acceso<input id="access" type="password" name="password" autocomplete="current-password" maxlength="256" required></label>
    <button type="submit">Entrar al editor</button><p id="status" role="status"></p></form></section></main>`, 'login');

  const colors = ['Fondo', 'Texto', 'Botón', 'Paneles', 'Portada'];
  return shell('Editor privado', `<main id="principal" class="studio-layout"><div class="studio-heading"><h1>Editor de invitaciones</h1><button class="secondary" id="new-invite" type="button">Nueva invitación</button></div>
    <div class="workbench"><aside class="panel library"><h2>Invitaciones</h2><ul id="invite-list"></ul><p class="hint" id="list-status" role="status"></p><button class="plain" type="button" id="load-more" hidden>Mostrar más</button></aside>
    <section class="panel editing" aria-label="Editar invitación"><h2 id="editing-title">Nueva invitación</h2><form method="post" id="invitation-form">
      ${details(true, templates[0].id)}
      <details open><summary>Diseño</summary><div class="fields">
        <fieldset><legend>Colores</legend><div class="colors">${colors.map((label, index) => `<label>${label}<input id="color-${index}" type="color"></label>`).join('')}</div><button class="plain" type="button" id="reset-colors">Restablecer paleta</button></fieldset>
        <label for="cover-upload">Subir foto de portada<input id="cover-upload" type="file" accept="image/jpeg,image/png,image/webp"></label>
        <p id="cover-status" class="hint" role="status"></p><button type="button" class="plain" id="remove-cover" hidden>Quitar foto subida</button>
        ${field('CSS personalizado', 'customCss', { multiline: true, max: 12000, placeholder: '.event-hero-copy { text-align: center; }' })}
      </div></details>
      <div class="actions"><button type="submit" id="save-invite">Publicar invitación</button><button type="button" id="toggle-publication" class="secondary" hidden></button></div>${publishResult()}
    </form></section>
    <section class="panel preview" aria-label="Vista previa"><div class="preview-heading"><h2>Vista previa</h2><button class="plain" id="refresh-preview" type="button">Actualizar</button></div><iframe title="Vista previa de la invitación" id="live-preview" sandbox="allow-same-origin"></iframe><p class="hint" id="preview-status" role="status"></p></section></div></main>`, 'admin');
}

export function missingPage() {
  return shell('Invitación no disponible', '<main id="principal" class="login-layout"><section class="panel"><h1>Esta invitación no está disponible</h1><p>Comprueba el enlace o solicita uno nuevo a quien organiza el evento.</p><a href="/invitaciones.html#plantillas">Ver plantillas</a></section></main>', '', false);
}
