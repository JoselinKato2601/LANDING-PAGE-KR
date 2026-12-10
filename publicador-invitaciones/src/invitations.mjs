import '../../eventos-datos.js';

export const { templates } = globalThis.KREvents;
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*-[a-f0-9]{16}$/;
const idPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const colorPattern = /^#[a-f0-9]{6}$/i;
const imagePattern = /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;
const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeZone: 'UTC' });

export class InvalidInput extends Error {}

function textValue(input, length, label) {
  if (input == null) return '';
  if (typeof input !== 'string' || input.length > length) throw new InvalidInput(`Revisa el campo ${label}.`);
  return input.trim();
}

function httpsLink(input, label) {
  const value = textValue(input, 1000, label);
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {
    // Report malformed URLs the same way as unsupported URL schemes.
  }
  throw new InvalidInput(`Usa un enlace HTTPS válido en ${label}.`);
}

export function requestId(value) {
  if (typeof value !== 'string' || !idPattern.test(value)) {
    throw new InvalidInput('Envía un UUID válido en Idempotency-Key.');
  }
  return value.toLowerCase();
}

export function normalize(input, admin = false, preview = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new InvalidInput('Envía los datos de la invitación.');
  const template = templates.find(item => item.id === input.template);
  if (!template) throw new InvalidInput('Elige una plantilla del catálogo.');
  const names = textValue(input.names, 100, 'nombres');
  if (!names && !preview) throw new InvalidInput('Escribe los nombres o el título del evento.');
  const date = textValue(input.date, 10, 'fecha');
  if (date) {
    const instant = new Date(`${date}T12:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(+instant) || instant.toISOString().slice(0, 10) !== date) {
      throw new InvalidInput('Selecciona una fecha válida.');
    }
  }
  const time = textValue(input.time, 5, 'hora');
  if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new InvalidInput('Selecciona una hora válida.');
  const gallery = input.gallery ?? [];
  if (!Array.isArray(gallery) || gallery.length > 4) throw new InvalidInput('Agrega hasta cuatro enlaces para la galería.');

  const invitation = {
    template: template.id, names, date, time,
    hosts: textValue(input.hosts, 160, 'anfitriones'),
    message: textValue(input.message, 1500, 'mensaje'),
    venue: textValue(input.venue, 160, 'lugar'),
    address: textValue(input.address, 300, 'dirección'),
    map: httpsLink(input.map, 'mapa'),
    dress: textValue(input.dress, 160, 'vestimenta'),
    itinerary: textValue(input.itinerary, 1000, 'itinerario'),
    reply: httpsLink(input.reply, 'confirmación'),
    gifts: httpsLink(input.gifts, 'regalos'),
    album: httpsLink(input.album, 'álbum'),
    music: httpsLink(input.music, 'música'),
    image: httpsLink(input.image, 'portada'),
    gallery: gallery.map((url, index) => httpsLink(url, `foto ${index + 1}`)).filter(Boolean),
    notes: textValue(input.notes, 1500, 'notas privadas'),
    email: textValue(input.email, 254, 'correo'),
    colors: null, coverUpload: '', customCss: ''
  };
  if (invitation.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invitation.email)) throw new InvalidInput('Escribe un correo válido.');

  if (admin) {
    if (input.colors != null) {
      if (!Array.isArray(input.colors) || input.colors.length !== 5 || !input.colors.every(color => typeof color === 'string' && colorPattern.test(color))) {
        throw new InvalidInput('La paleta requiere cinco colores hexadecimales.');
      }
      invitation.colors = input.colors;
    }
    invitation.coverUpload = textValue(input.coverUpload, 320_000, 'archivo de portada');
    if (invitation.coverUpload && !imagePattern.test(invitation.coverUpload)) throw new InvalidInput('Usa una portada JPEG, PNG o WebP.');
    invitation.customCss = textValue(input.customCss, 12_000, 'CSS');
    if (/<\/style/i.test(invitation.customCss)) throw new InvalidInput('Escribe reglas CSS sin etiquetas HTML.');
  }
  return invitation;
}

export function makeSlug(invitation) {
  const title = invitation.names.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 55).replace(/-+$/, '');
  return `${title || 'evento'}-${crypto.randomUUID().replaceAll('-', '').slice(0, 16)}`;
}

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

function link(label, url, primary = false) {
  return url ? `<a class="event-button${primary ? '' : ' event-secondary'}" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${label}</a>` : '';
}

export function renderInvitation(invitation) {
  const template = templates.find(item => item.id === invitation.template);
  const [composition] = template.art;
  const names = escape(invitation.names || 'Tu celebración');
  const initials = (invitation.names.match(/\p{L}+/gu) || []).filter(word => word.toLowerCase() !== 'y')
    .slice(0, 2).map(word => [...word][0].toUpperCase()).join('');
  const label = escape(template.event.label);
  const colors = invitation.colors || template.colors;
  const [paper, ink, accent, soft, cover] = colors;
  const image = invitation.coverUpload || invitation.image || `/${template.image}`;
  const date = invitation.date ? dateFormat.format(new Date(`${invitation.date}T12:00:00Z`)) : '';
  const timing = [date, invitation.time && `${invitation.time} h`].filter(Boolean).join(' · ');
  const map = invitation.map || (invitation.address && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(invitation.address)}`);
  const heroActions = `${map ? '<a class="event-button event-secondary" href="#ubicacion">Ver ubicación</a>' : ''}${link('Confirmar asistencia', invitation.reply, true)}`;
  const extraLinks = `${link('Mesa de regalos', invitation.gifts)}${link('Álbum compartido', invitation.album)}${link('Escuchar música', invitation.music)}`;
  return `<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><meta name="referrer" content="no-referrer">
<title>${names} · ${label}</title><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="/kr-estudio.css"><link rel="stylesheet" href="/kr-plantillas.css"><link rel="stylesheet" href="/kr-diseno-eventos.css"><link rel="stylesheet" href="/studio/invitacion.css">
${invitation.customCss ? `<style>${invitation.customCss}</style>` : ''}</head>
<body class="event-page composition-${composition} published-invitation" data-design="${template.id}" style="--event-paper:${paper};--event-ink:${ink};--event-accent:${accent};--event-soft:${soft};--event-cover:${cover}">
<main id="contenido">
  <section class="event-container event-hero" aria-labelledby="nombre">
    <div class="event-visual"><img src="${escape(image)}" alt="${invitation.coverUpload || invitation.image ? 'Foto de portada del evento' : escape(template.alt)}" fetchpriority="high"></div>
    ${initials ? `<span class="event-emblem" aria-hidden="true">${escape(initials)}</span>` : ''}
    <div class="event-hero-copy"><p class="event-kicker">${label}</p><h1 id="nombre">${names}</h1>
    ${timing ? `<p class="event-date">${escape(timing)}</p>` : ''}${heroActions ? `<div class="event-actions">${heroActions}</div>` : ''}</div>
  </section>
  ${invitation.hosts || invitation.message ? `<section class="event-container event-section"><h2>Nos dará gusto verte</h2>${invitation.hosts ? `<p class="event-hosts">${escape(invitation.hosts)}</p>` : ''}<p class="preserve-lines">${escape(invitation.message)}</p></section>` : ''}
  ${invitation.venue || invitation.address || map ? `<div class="event-band"><section class="event-container event-section" id="ubicacion"><h2>Dónde nos vemos</h2>${invitation.venue ? `<p class="event-hosts">${escape(invitation.venue)}</p>` : ''}${invitation.address ? `<p>${escape(invitation.address)}</p>` : ''}${link('Cómo llegar', map)}</section></div>` : ''}
  ${invitation.itinerary || invitation.dress ? `<section class="event-container event-section"><h2>Detalles de la celebración</h2>${invitation.itinerary ? `<h3>Itinerario</h3><p class="preserve-lines">${escape(invitation.itinerary)}</p>` : ''}${invitation.dress ? `<h3>Vestimenta</h3><p>${escape(invitation.dress)}</p>` : ''}</section>` : ''}
  ${invitation.gallery.length ? `<section class="event-container event-section"><h2>Galería</h2><div class="event-gallery">${invitation.gallery.map((src, index) => `<img src="${escape(src)}" alt="Foto ${index + 1} del evento" loading="lazy">`).join('')}</div></section>` : ''}
  ${extraLinks ? `<section class="event-container event-section"><h2>Más del evento</h2><div class="event-actions">${extraLinks}</div></section>` : ''}
</main><footer class="event-foot"><div class="event-container"><p>KR Invitaciones</p></div></footer></body></html>`;
}
