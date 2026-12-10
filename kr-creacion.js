(() => {
  'use strict';

  const { categories, templates } = KREvents;
  const byId = id => document.getElementById(id);
  const form = byId('client-request');
  const status = byId('client-submit-status');
  const gate = byId('client-access-status');
  const publish = byId('client-submit');
  const quote = byId('client-quote');
  const resultLink = byId('client-published');
  const phone = byId('phone-dialog');
  const screen = byId('phone-frame');
  const phoneAction = byId('phone-create');
  const query = new URLSearchParams(location.search);
  const token = new URLSearchParams(location.hash.slice(1)).get('acceso');
  const validToken = /^[a-f0-9]{64}$/.test(token ?? '');
  const local = ['127.0.0.1','localhost'].includes(location.hostname);
  const publisher = local ? 'http://127.0.0.1:8787' : 'https://kr-invitaciones.kr-publicador-invitaciones.workers.dev';
  const base = 149;
  const storageKey = 'kr-invitacion-draft-v2';
  const money = amount => '$' + amount.toLocaleString('es-MX');
  const dateFormat = new Intl.DateTimeFormat('es-MX',{dateStyle:'long',timeZone:'UTC'});
  const extras = [
    {id:'program',name:'Itinerario y vestimenta',price:25,fields:['itinerary','dress'],markup:`
      <label>Itinerario<textarea name="itinerary" rows="3" maxlength="1000" placeholder="18:00 · Bienvenida"></textarea></label>
      <label>Vestimenta<input name="dress" maxlength="160" placeholder="Ej. Formal, tonos claros"></label>`},
    {id:'reply',name:'Confirmación de asistencia',price:25,fields:['reply'],markup:`
      <label>Enlace a tu WhatsApp o formulario<input name="reply" type="url" maxlength="1000" placeholder="https://"></label>`},
    {id:'gallery',name:'Galería de fotos',price:35,fields:['gallery'],markup:`
      <label>Enlaces a tus fotos<textarea name="gallery" rows="3" maxlength="4010" placeholder="Hasta cuatro enlaces HTTPS, uno por línea"></textarea></label>`},
    {id:'music',name:'Playlist o música',price:20,fields:['music'],markup:`
      <label>Enlace de tu playlist<input name="music" type="url" maxlength="1000" placeholder="https://open.spotify.com/…"></label>`},
    {id:'album',name:'Álbum compartido',price:20,fields:['album'],markup:`
      <label>Enlace de tu carpeta compartida<input name="album" type="url" maxlength="1000" placeholder="https://drive.google.com/…"></label>`},
    {id:'gifts',name:'Mesa de regalos',price:15,fields:['gifts'],markup:`
      <label>Enlace a la mesa de regalos<input name="gifts" type="url" maxlength="1000" placeholder="https://"></label>`}
  ];
  const definition = id => templates.find(template => template.id === id);
  const fields = form.elements;
  let phoneMode;
  let phoneTemplate;
  let trigger;
  let authorized = false;
  let attempt;
  let completed = false;

  for (const category of categories) {
    const group = document.createElement('optgroup');
    group.label = category.plural;
    for (const template of templates.filter(item => item.event.id === category.id)) group.append(new Option(template.name,template.id));
    fields.template.append(group);
  }
  byId('build-features').innerHTML = extras.map(extra => `
    <div class="build-add-on">
      <label class="build-option" for="feature-${extra.id}">
        <input type="checkbox" id="feature-${extra.id}" data-extra="${extra.id}" aria-controls="fields-${extra.id}">
        <span>${extra.name}</span><span>+${money(extra.price)}</span>
      </label>
      <div class="client-extra" id="fields-${extra.id}" hidden>${extra.markup}</div>
    </div>`).join('');

  function readFields(includePrivate = false) {
    const values = Object.fromEntries(new FormData(form));
    values.gallery = (values.gallery || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (!includePrivate) {
      delete values.email;
      delete values.notes;
    }
    return values;
  }

  function prepareQuote(selected, total) {
    const values = readFields();
    const date = fields.date.valueAsDate;
    const notes = fields.notes.value.trim();
    const lines = [
      'Hola, KR. Quiero cotizar una invitación.',
      'Plantilla: ' + definition(values.template).name,
      values.names.trim() ? 'Evento: ' + values.names.trim() : '',
      date ? 'Fecha: ' + dateFormat.format(date) : '',
      selected.length ? 'Complementos: ' + selected.map(x => x.name).join(', ') : 'Invitación base',
      'Estimado: ' + money(total) + ' MXN',
      notes && 'Notas: ' + notes
    ];
    quote.href = 'https://wa.me/529618578982?text=' + encodeURIComponent(lines.filter(Boolean).join('\n'));
  }

  function updateEstimate() {
    const selected = extras.filter(extra => byId('feature-' + extra.id).checked);
    const total = selected.reduce((sum, extra) => sum + extra.price, base);
    for (const extra of extras) {
      const active = selected.includes(extra);
      byId('fields-' + extra.id).hidden = !active;
      for (const name of extra.fields) fields[name].disabled = !active;
    }
    byId('build-total').textContent = money(total) + ' MXN';
    byId('build-inline-total').textContent = money(total) + ' MXN';
    const prices = [{name:'Invitación base',price:base},...selected];
    byId('build-price-details').innerHTML = prices.map(item => `<li><span>${item.name}</span><span>${money(item.price)}</span></li>`).join('');
    prepareQuote(selected,total);
  }

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    for (const [name,value] of Object.entries(saved?.fields ?? {})) {
      const field = fields.namedItem(name);
      if (field && typeof value === 'string' && name !== 'template') field.value = value;
    }
    for (const extra of extras) byId('feature-' + extra.id).checked = saved?.extras?.includes(extra.id) ?? false;
    if (definition(saved?.fields?.template)) fields.template.value = saved.fields.template;
  } catch { /* The editor also works when browser storage is disabled. */ }
  if (definition(query.get('plantilla'))) fields.template.value = query.get('plantilla');
  updateEstimate();

  form.addEventListener('input',updateEstimate);
  form.addEventListener('change',updateEstimate);
  form.addEventListener('invalid',event => {
    const group = event.target.closest('details');
    if (group) group.open = true;
  },true);

  byId('save-draft').addEventListener('click',() => {
    const values = readFields();
    values.gallery = values.gallery.join('\n');
    try {
      localStorage.setItem(storageKey, JSON.stringify({fields:values,extras:extras.filter(extra => byId('feature-' + extra.id).checked).map(extra => extra.id)}));
      status.textContent = 'Borrador guardado en este navegador. Tu correo y tus notas quedan fuera del borrador.';
    } catch {
      status.textContent = 'El navegador no permitió guardar el borrador.';
    }
  });

  function escaped(value = '') {
    const entities = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
    return String(value).replace(/[&<>"']/g, letter => entities[letter]);
  }

  function httpsLink(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }

  function draftPage(template) {
    const values = readFields();
    const [paper,ink,accent,soft,cover] = template.colors;
    const image = httpsLink(values.image) || new URL(template.image, location.href).href;
    const date = fields.date.valueAsDate;
    const when = [date && dateFormat.format(date),values.time && values.time + ' h'].filter(Boolean).join(' · ');
    const names = values.names.trim() || 'Tu celebración';
    const initials = (names.match(/\p{L}+/gu) || []).filter(word => word.toLowerCase() !== 'y').slice(0,2).map(word => [...word][0].toUpperCase()).join('');
    const map = httpsLink(values.map) || (values.address && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(values.address));
    const photoLinks = values.gallery.map(httpsLink).filter(Boolean).slice(0,4);
    const info = value => value ? `<p class="preview-lines">${escaped(value)}</p>` : '';
    const action = (label,value) => value ? `<span class="event-button event-secondary">${label}</span>` : '';
    const styles = ['kr-estudio.css','kr-plantillas.css','kr-diseno-eventos.css','kr-creacion.css']
      .map(name => `<link rel="stylesheet" href="${escaped(new URL(name,location.href).href)}">`).join('');
    return `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>Vista previa de tu invitación</title>${styles}</head>
      <body class="event-page composition-${template.art[0]} published-preview" style="--event-paper:${paper};--event-ink:${ink};--event-accent:${accent};--event-soft:${soft};--event-cover:${cover}">
        <main><section class="event-container event-hero">
          <div class="event-visual"><img src="${escaped(image)}" alt="Portada de la invitación"></div>
          <span class="event-emblem" aria-hidden="true">${escaped(initials)}</span>
          <div class="event-hero-copy"><p class="event-kicker">${escaped(template.event.label)}</p><div class="event-title-frame"><h1>${escaped(names)}</h1></div>
          ${when ? `<p class="event-date">${escaped(when)}</p>` : ''}
          <div class="event-actions">${action('Ver ubicación',values.venue || map || values.mapEmbed)}${action('Confirmar asistencia',httpsLink(values.reply))}</div></div>
        </section>
        ${values.message || values.hosts ? `<section class="event-container event-section"><h2>Nos dará gusto verte</h2>${info(values.hosts)}${info(values.message)}</section>` : ''}
        ${values.venue || map || values.mapEmbed ? `<div class="event-band"><section class="event-container event-section"><h2>Dónde nos vemos</h2>${info(values.venue)}${info(values.address)}${action('Cómo llegar',map)}</section></div>` : ''}
        ${values.itinerary || values.dress ? `<section class="event-container event-section"><h2>Detalles de la celebración</h2>${values.itinerary ? '<h3>Itinerario</h3>' + info(values.itinerary) : ''}${values.dress ? '<h3>Vestimenta</h3>' + info(values.dress) : ''}</section>` : ''}
        ${photoLinks.length ? `<section class="event-container event-section"><h2>Galería</h2><div class="event-gallery">${photoLinks.map(src => `<img src="${escaped(src)}" alt="" loading="lazy">`).join('')}</div></section>` : ''}
        ${values.gifts || values.album || values.music ? `<section class="event-container event-section"><h2>Más del evento</h2><div class="event-actions">${action('Mesa de regalos',httpsLink(values.gifts))}${action('Álbum compartido',httpsLink(values.album))}${action('Escuchar música',httpsLink(values.music))}</div></section>` : ''}
        </main></body></html>`;
  }

  function openPhone(template, mode, opener) {
    if (!template || phone.open) return;
    trigger = opener;
    phoneMode = mode;
    phoneTemplate = template;
    byId('phone-template').textContent = template.name;
    const full = byId('phone-full');
    full.hidden = mode === 'draft';
    const sample = `invitacion.html?plantilla=${template.id}`;
    full.href = sample;
    const frame = document.createElement('iframe');
    frame.title = 'Invitación en tamaño de teléfono';
    frame.referrerPolicy = 'no-referrer';
    if (mode === 'draft') {
      frame.setAttribute('sandbox','');
      frame.srcdoc = draftPage(template);
    } else {
      frame.src = sample + '&vista=telefono';
    }
    screen.replaceChildren(frame);
    phoneAction.textContent = mode === 'sample' ? 'Crear con esta plantilla' : authorized ? 'Publicar mi invitación' : 'Cotizar esta invitación';
    phoneAction.disabled = completed && mode === 'draft';
    phone.showModal();
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-preview-template]');
    if (button) openPhone(definition(button.dataset.previewTemplate),'sample',button);
    // The private link uses the fragment, so in-page navigation must preserve it.
    const anchor = event.target.closest('a[href^="#"]');
    if (validToken && anchor && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      const target = byId(anchor.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView();
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
  });
  byId('draft-preview').addEventListener('click',event => openPhone(definition(fields.template.value),'draft',event.currentTarget));
  byId('close-phone').addEventListener('click',() => phone.close());
  phone.addEventListener('close',() => {
    screen.replaceChildren();
    trigger?.focus({preventScroll:true});
  });
  phoneAction.addEventListener('click',() => {
    const mode = phoneMode;
    const template = phoneTemplate;
    phone.close();
    requestAnimationFrame(() => {
      if (mode === 'sample') {
        fields.template.value = template.id;
        updateEstimate();
        const url = new URL(location.href);
        url.searchParams.set('plantilla',template.id);
        if (!validToken) url.hash = 'cotizar-invitacion';
        history.replaceState(null,'',url);
        form.scrollIntoView({block:'start'});
        fields.names.focus({preventScroll:true});
      } else if (authorized) {
        publish.focus({preventScroll:true});
        form.requestSubmit(publish);
      } else {
        quote.click();
      }
    });
  });

  async function confirmAccess() {
    if (!token) return;
    if (!validToken) {
      gate.textContent = 'El enlace privado es inválido. Pide uno nuevo a KR.';
      return;
    }
    gate.textContent = 'Comprobando tu enlace privado…';
    byId('cotizar-invitacion').scrollIntoView();
    try {
      const response = await fetch(publisher + '/api/invitaciones/acceso',{
        headers:{Authorization:'Bearer ' + token},credentials:'omit',cache:'no-store'
      });
      if (response.status === 403) throw new Error('Este enlace venció, se usó o es inválido. Pide uno nuevo a KR.');
      if (!response.ok) throw new Error('No se pudo comprobar el enlace. Vuelve a cargar esta página.');
      authorized = true;
      gate.textContent = 'Enlace autorizado. Puedes publicar tu invitación.';
      publish.hidden = false;
      byId('client-visibility').hidden = false;
      quote.hidden = true;
    } catch (error) {
      gate.textContent = error instanceof TypeError ? 'No pudimos conectar con el publicador. Intenta recargar la página.' : error.message;
    }
  }

  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (!authorized || publish.disabled || completed) return;
    const values = readFields(true);
    if (!values.names.trim()) {
      status.textContent = 'Escribe los nombres o el título del evento.';
      fields.names.focus();
      return;
    }
    const incomplete = extras.find(extra => byId('feature-' + extra.id).checked &&
      !extra.fields.some(name => name === 'gallery' ? values.gallery.length : values[name]?.trim()));
    if (incomplete) {
      status.textContent = 'Completa ' + incomplete.name.toLowerCase() + ' o desmarca ese complemento.';
      fields[incomplete.fields[0]].focus();
      return;
    }
    if (values.gallery.length > 4) {
      status.textContent = 'Agrega hasta cuatro enlaces para la galería.';
      fields.gallery.focus();
      return;
    }
    const payload = JSON.stringify(values);
    if (attempt?.payload !== payload) attempt = {payload,key:crypto.randomUUID()};
    publish.disabled = true;
    status.textContent = 'Publicando tu invitación…';
    try {
      const response = await fetch(publisher + '/api/invitaciones',{
        method:'POST',credentials:'omit',cache:'no-store',
        headers:{Authorization:'Bearer ' + token,'Content-Type':'application/json','Idempotency-Key':attempt.key},
        body:payload
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo publicar la invitación.');
      completed = true;
      if (result.url) {
        const publishedUrl = new URL(result.url);
        if (publishedUrl.origin !== new URL(publisher).origin || !publishedUrl.pathname.startsWith('/i/')) {
          throw new Error('La invitación se publicó. Pide a KR el enlace de tu evento.');
        }
        resultLink.href = publishedUrl.href;
        byId('client-result').hidden = false;
        status.textContent = 'Tu invitación ya está publicada.';
        resultLink.focus();
      } else {
        status.textContent = 'Esta invitación fue retirada. Contacta a KR para volver a publicarla.';
      }
    } catch (error) {
      status.textContent = error instanceof TypeError ? 'No se pudo conectar. Vuelve a intentar con los mismos datos.' : error.message;
    } finally {
      publish.disabled = completed;
    }
  });

  byId('client-copy').addEventListener('click',async () => {
    try {
      await navigator.clipboard.writeText(resultLink.href);
      status.textContent = 'Enlace copiado.';
    } catch {
      status.textContent = 'Abre la invitación y copia el enlace desde la barra de direcciones.';
    }
  });
  void confirmAccess();
})();
