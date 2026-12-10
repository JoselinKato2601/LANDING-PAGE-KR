(() => {
  'use strict';

  const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
  const port = new URLSearchParams(location.search).get('publicador');
  const localPort = /^[1-9]\d{0,4}$/.test(port || '') && Number(port) <= 65535 ? port : '8787';
  const origin = local ? 'http://127.0.0.1:' + localPort : 'https://kr-invitaciones.kr-publicador-invitaciones.workers.dev';
  window.KRPublisherOrigin = origin;
  const token = new URLSearchParams(location.hash.slice(1)).get('acceso');
  const selected = new URLSearchParams(location.search).get('plantilla');
  const { categories, templates } = KREvents;
  const byId = id => document.getElementById(id);
  const form = byId('client-request');
  const quotation = byId('invitation-form');
  const gateStatus = byId('client-access-status');
  const status = byId('client-submit-status');
  const publish = form.querySelector('button[type="submit"]');
  const publishedLink = byId('client-published');
  if (!token) return;
  gateStatus.hidden = false;
  if (!/^[a-f0-9]{64}$/.test(token)) {
    gateStatus.textContent = 'Este enlace es inválido. Pide uno nuevo a KR.';
    return;
  }

  let attempt;
  let completed = false;
  const authorization = `Bearer ${token}`;

  KRPlaces.connect(form, async term => {
    const response = await fetch(`${origin}/api/invitaciones/lugares?q=${encodeURIComponent(term)}`, {
      headers: { Authorization: authorization }, credentials: 'omit', cache: 'no-store'
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No se pudo buscar el lugar.');
    return data.places;
  });

  function renderTemplate() {
    const template = templates.find(item => item.id === form.elements.template.value);
    if (!template) return;
    const image = byId('client-cover');
    image.src = template.image;
    image.alt = template.alt;
    byId('client-design-name').textContent = template.name;
  }

  async function confirmAccess() {
    gateStatus.textContent = 'Comprobando tu enlace…';
    byId('cotizar-invitacion').scrollIntoView();
    try {
      const response = await fetch(`${origin}/api/invitaciones/acceso`, {
        headers: { Authorization: authorization }, credentials: 'omit', cache: 'no-store'
      });
      if (response.status === 403) throw new Error('Este enlace venció, se usó o es inválido. Pide uno nuevo a KR.');
      if (!response.ok) throw new Error('No se pudo comprobar el enlace. Intenta recargar la página.');
      for (const category of categories) {
        const group = document.createElement('optgroup');
        group.label = category.plural;
        for (const template of templates.filter(item => item.event.id === category.id)) {
          group.append(new Option(template.name, template.id, false, template.id === selected));
        }
        form.elements.template.append(group);
      }
      renderTemplate();
      quotation.hidden = true;
      gateStatus.hidden = true;
      byId('invite-quote-title').textContent = 'Completa tu invitación';
      byId('client-quote-description').textContent = 'Elige una plantilla y agrega los datos de tu evento. Al publicar recibirás el enlace para tus invitados.';
      byId('client-direct-quote').hidden = true;
      form.hidden = false;
      byId('client-design').hidden = false;
    } catch (error) {
      gateStatus.textContent = error instanceof TypeError ? 'No encontramos conexión con el publicador. Vuelve a intentar en un momento.' : error.message;
    }
  }

  form.elements.template.addEventListener('change', renderTemplate);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (publish.disabled || completed) return;
    const values = Object.fromEntries(new FormData(form));
    values.gallery = values.gallery.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    KRPlaces.includeCoordinates(form, values);
    const payload = JSON.stringify(values);
    if (attempt?.payload !== payload) attempt = { payload, key: crypto.randomUUID() };
    publish.disabled = true;
    status.textContent = 'Publicando tu invitación…';
    try {
      const response = await fetch(`${origin}/api/invitaciones`, {
        method: 'POST', credentials: 'omit', cache: 'no-store',
        headers: { Authorization: authorization, 'Content-Type': 'application/json', 'Idempotency-Key': attempt.key },
        body: payload
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo publicar la invitación.');
      completed = true;
      if (result.url) {
        publishedLink.href = result.url;
        byId('client-result').hidden = false;
        status.textContent = 'Tu invitación ya está publicada.';
        publishedLink.focus();
      } else {
        status.textContent = 'Esta invitación fue retirada. Contacta a KR para volver a publicarla.';
      }
    } catch (error) {
      status.textContent = error instanceof TypeError ? 'No se pudo conectar. Vuelve a intentar con los mismos datos.' : error.message;
    } finally {
      publish.disabled = completed;
    }
  });

  byId('client-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(publishedLink.href);
      status.textContent = 'Enlace copiado.';
    } catch {
      status.textContent = 'Abre la invitación y copia el enlace desde la barra de direcciones.';
    }
  });

  void confirmAccess();
})();
