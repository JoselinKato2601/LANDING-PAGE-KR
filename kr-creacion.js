(async () => {
  'use strict';

  const { categories, templates } = KREvents;
  const [entryTools,mediaTools,builderTools] = await Promise.all([
    import('./kr-entradas.mjs?v=2'),import('./kr-media.mjs?v=1'),import('./kr-builder.mjs?v=1')
  ]);
  const {musicSource,musicInvitation,mediaFrameSources}=mediaTools;
  const byId = id => document.getElementById(id);
  const form = byId('client-request');
  const status = byId('client-submit-status');
  const gate = byId('client-access-status');
  const publish = byId('client-submit');
  const resultLink = byId('client-published');
  const phone = byId('phone-dialog');
  const screen = byId('phone-frame');
  const phoneAction = byId('phone-create');
  const query = new URLSearchParams(location.search);
  const token = new URLSearchParams(location.hash.slice(1)).get('acceso');
  const validToken = /^[a-f0-9]{64}$/.test(token ?? '');
  const local = ['127.0.0.1','localhost'].includes(location.hostname);
  const port = query.get('publicador');
  const localPort = /^[1-9]\d{0,4}$/.test(port || '') && Number(port) <= 65535 ? port : '8787';
  const publisher = location.pathname.startsWith('/pruebas/') ? location.origin : local ? 'http://127.0.0.1:' + localPort : 'https://kr-invitaciones.kr-publicador-invitaciones.workers.dev';
  window.KRPublisherOrigin = publisher;
  const base = 149;
  const publicDraft = 'kr-invitacion-draft-v3';
  const grantDigest = validToken ? new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))) : null;
  const storageKey = grantDigest ? publicDraft + '-' + [...grantDigest.slice(0,12)].map(byte => byte.toString(16).padStart(2,'0')).join('') : publicDraft;
  const albumHosts = new Set(['drive.google.com','photos.google.com','photos.app.goo.gl','1drv.ms','onedrive.live.com','www.dropbox.com','dropbox.com','icloud.com','www.icloud.com']);
  const linkTitles = {musicLinks:'Enlace de música',albumLinks:'Enlace de la carpeta compartida',giftLinks:'Enlace de la mesa de regalos'};
  const money = amount => '$' + amount.toLocaleString('es-MX');
  const dateFormat = new Intl.DateTimeFormat('es-MX',{dateStyle:'long',timeZone:'UTC'});
  const extras = [
    {id:'program',name:'Itinerario',fields:['itinerary'],markup:`
      <label>Detalle del itinerario<textarea name="itinerary" rows="3" maxlength="1000" placeholder="18:00 · Bienvenida"></textarea></label>`},
    {id:'reply',name:'Confirmación de asistencia',fields:['reply'],markup:`
      <label>Enlace a tu WhatsApp o formulario<input name="reply" type="url" maxlength="1000" placeholder="https://"></label>`},
    {id:'gallery',name:'Galería de fotos y video',fields:[],markup:`
      <div class="editor-media-grid"><div data-media-slot="gallery-1"></div><div data-media-slot="gallery-2"></div><div data-media-slot="gallery-3"></div><div data-media-slot="gallery-4"></div></div><div data-media-slot="video"></div>`},
    {id:'music',name:'Playlist o música',fields:['musicLinks'],markup:`<p class="editor-field-note">Pega el enlace completo de YouTube, Spotify, Apple Music o SoundCloud para escuchar desde la invitación.</p><div data-link-list="musicLinks"></div>`},
    {id:'album',name:'Álbum compartido',fields:['albumLinks'],markup:`<p class="editor-field-note">Pega el enlace de una carpeta compartida, como Drive o Google Fotos.</p><div data-link-list="albumLinks"></div>`},
    {id:'gifts',name:'Mesa de regalos',fields:['giftLinks'],markup:`<p class="editor-field-note">Pega un enlace o sube la imagen del QR que te dieron.</p><div data-link-list="giftLinks"></div>`}
  ];
  const extraPrice = 10;
  const definition = id => templates.find(template => template.id === id);
  const fields = form.elements;
  const editor = byId('editor');
  const draftChoice=byId('editor-draft-choice');
  const draftActions=editor.querySelector('.editor-top-actions');
  const workspace=byId('editor-workspace');
  const navigation = byId('editor-steps');
  const stepButtons = [...navigation.querySelectorAll('[data-step]')];
  const panes = [...form.querySelectorAll('[data-pane]')];
  const continueButton = byId('editor-next');
  const catalog = document.querySelectorAll('[data-catalog-view]');
  const largeScreen = matchMedia('(min-width: 64rem)');
  const previewSections = {info:'preview-welcome',location:'preview-location',reply:'preview-cover',gallery:'preview-gallery',music:'preview-music',extras:'preview-program'};
  let activeStep = query.get('modo')==='diy'||query.get('paso')==='entrada'?'look':'info';
  let previewTimer;
  let liveFrame;
  let phoneMode;
  let phoneTemplate;
  let phoneResize;
  let trigger;
  let authorized = false;
  let attempt;
  let completed = false;
  let checkout;
  let editingDraft=false;
  let workingMode=query.get('modo')==='diy'?'diy':'template';
  let draftCheck=0;
  let resettingDraft=false;
  let previewVersion = 0;

  for (const category of categories) {
    fields.eventType.append(new Option(templates.find(item=>item.event.id===category.id).event.label,category.id));
    const group = document.createElement('optgroup');
    group.label = category.plural;
    for (const template of templates.filter(item => item.event.id === category.id)) group.append(new Option(template.name,template.id));
    fields.template.append(group);
  }
  for (const extra of extras) {
    form.querySelector(`[data-feature-slot="${extra.id}"]`).innerHTML = `
      <div class="build-add-on">
        <label class="build-option" for="feature-${extra.id}">
          <input type="checkbox" id="feature-${extra.id}" data-extra="${extra.id}" aria-controls="fields-${extra.id}">
          <span>Agregar ${extra.name.toLocaleLowerCase('es-MX')}</span><span>+${money(extraPrice)} MXN</span>
        </label>
        <div class="client-extra" id="fields-${extra.id}" hidden>${extra.markup}</div>
      </div>`;
  }

  const lists = [...form.querySelectorAll('[data-link-list]')];
  const fileStore = KREditorMedia.connect(form,storageKey,() => {
    checkout?.drawPhotos(); checkout?.changed(); saveDraft(); queuePreview();
  },validToken ? publicDraft : null);
  const coordinateFields = [fields.latitude,fields.longitude];
  const mapFrame = byId('editor-map');
  const directionsLink = byId('editor-directions');

  function selectedExtra(id) {
    return byId('feature-' + id).checked;
  }

  function listValues(list) {
    return [...list.querySelectorAll('[data-link-value]')].map(field => field.value.trim());
  }

  function checkLink(field, key) {
    const link = httpsLink(field.value.trim());
    const allowed = key === 'albumLinks' ? albumHosts : null;
    const valid = !field.value.trim() || Boolean(link && link.length <= 1000 && (!allowed || allowed.has(new URL(link).hostname)) && (key !== 'musicLinks' || musicSource(link)));
    field.setCustomValidity(valid ? '' : 'Ingresa un enlace HTTPS del servicio indicado.');
    return valid;
  }

  function readMusicOptions(list, draft = false) {
    return [...list.querySelectorAll('.editor-link-row')].map(row=>{
      const url=row.querySelector('[data-link-value]').value.trim();
      const purpose=row.querySelector('[data-music-purpose]').value;
      const collabUrl=row.querySelector('[data-music-invite]').value.trim();
      return {url,purpose,collabUrl};
    }).filter(option=>draft || (option.url && option.purpose))
      .map(option=>!draft&&option.purpose!=='collaborate'?{...option,collabUrl:''}:option);
  }

  function configureMusicRow(row, field, saved = {}) {
    const purpose=row.querySelector('[data-music-purpose]');
    const invite=row.querySelector('[data-music-invite]');
    const preview=row.querySelector('[data-music-preview]');
    purpose.value=saved.purpose||'';
    invite.value=saved.collabUrl||'';
    function refresh() {
      const source=musicSource(field.value.trim());
      invite.closest('label').hidden=purpose.value!=='collaborate';
      row.querySelector('[data-music-guidance]').hidden=purpose.value!=='collaborate';
      invite.required=purpose.value==='collaborate' && !!source;
      invite.setCustomValidity(purpose.value==='collaborate' && invite.value.trim() && !musicSource(invite.value.trim())
        ? 'Pega un enlace de colaboración del servicio de música.' : '');
      const output=source?musicInvitation(source,{
        purpose:purpose.value,collabUrl:invite.value.trim()
      }):'';
      if (preview.dataset.markup===output) return;
      preview.dataset.markup=output;
      preview.hidden=!output;
      preview.querySelector('[data-music-result]').innerHTML=output;
      row.querySelector('[data-music-unavailable]').hidden=!source || !!source.player;
    }
    for (const input of [field,purpose,invite]) input.addEventListener('input',refresh);
    refresh();
  }

  function renderLinkRow(list, value = '', musicOption) {
    const key = list.dataset.linkList;
    const row = document.createElement('div');
    row.className = 'editor-link-row';
    row.innerHTML = `<label>${linkTitles[key]}<input data-link-value type="url" maxlength="1000" placeholder="https://"></label>
      ${key === 'giftLinks' ? '<label>Leer QR de una foto<input type="file" accept="image/png,image/jpeg,image/webp" data-qr-file></label><img class="editor-qr" data-qr-image width="110" height="110" alt="QR de la mesa de regalos" hidden><p class="invite-status" role="status" data-qr-status></p>' : ''}
      ${key === 'musicLinks' ? `<div class="editor-music-options">
        <label>Cómo quieres compartirla<select data-music-purpose>
          <option value="">Según el enlace</option><option value="song">Una canción para ambientar</option>
          <option value="playlist">Playlist para escuchar</option><option value="collaborate">Playlist para añadir canciones</option></select></label>
        <label hidden>Enlace para invitar a colaborar<input data-music-invite type="url" maxlength="1000" placeholder="https://"></label>
        <p class="editor-field-note" data-music-guidance hidden>Activa la colaboración en la plataforma y pega aquí el enlace para invitar a tus invitados. El enlace de arriba es para escuchar. Algunos enlaces de colaboración caducan.</p>
        <p class="editor-field-note" data-music-unavailable hidden>Este enlace abre en la plataforma. Pega el enlace completo de la canción o playlist para mostrar el reproductor.</p>
        <details data-music-preview class="editor-media-player" hidden><summary>Escuchar aquí</summary><div data-music-result></div></details>
      </div>` : ''}
      <button class="build-link" type="button" data-remove-link>Quitar enlace</button>`;
    const field = row.querySelector('[data-link-value]');
    field.value = value;
    list.insertBefore(row,list.querySelector('[data-add-link]'));
    if(key==='musicLinks')configureMusicRow(row,field,musicOption);
    function renderQR() {
      if (key !== 'giftLinks') return;
      const image = row.querySelector('[data-qr-image]');
      try {
        image.hidden = !field.value.trim() || !checkLink(field,key);
        if (!image.hidden) image.src = KRQR.encode(httpsLink(field.value.trim()));
      } catch { image.hidden = true; }
    }
    field.addEventListener('input',() => { checkLink(field,key); renderQR(); });
    row.querySelector('[data-remove-link]').addEventListener('click',() => {
      row.remove();
      if (!list.querySelector('[data-link-value]')) renderLinkRow(list);
      syncList(list);
      list.querySelector('[data-add-link]:not([hidden]), [data-link-value]')?.focus();
      updateEstimate();
      saveDraft();
      queuePreview();
    });
    const qr = row.querySelector('[data-qr-file]');
    qr?.addEventListener('change',async () => {
      const file = qr.files[0];
      if (!file) return;
      const message = row.querySelector('[data-qr-status]');
      qr.disabled = true;
      message.textContent = 'Leyendo el código QR…';
      try {
        if (file.size > 10 * 1024 * 1024) throw new Error('Elige una foto del QR de hasta 10 MB.');
        const link = httpsLink(await KREditorMedia.readQR(file));
        if (!link || link.length > 1000) throw new Error('No se encontró un enlace HTTPS en ese QR. Usa una imagen más clara o pega el enlace.');
        field.value = link;
        field.dispatchEvent(new Event('input',{bubbles:true}));
        message.textContent = 'Código leído. El enlace y el QR están listos.';
      } catch (error) {
        message.textContent = error.message || 'No se pudo leer el código QR.';
      } finally {
        qr.disabled = false;
        qr.value = '';
      }
    });
    checkLink(field,key);
    renderQR();
    return field;
  }

  function syncList(list) {
    const rows = [...list.querySelectorAll('.editor-link-row')];
    const add = list.querySelector('[data-add-link]');
    add.hidden = rows.length >= 4;
    for (const row of rows) row.querySelector('[data-remove-link]').hidden = rows.length === 1;
  }

  for (const list of lists) {
    list.innerHTML = '<button type="button" class="build-secondary" data-add-link>Agregar otro enlace</button>';
    const add = list.querySelector('[data-add-link]');
    add.addEventListener('click',() => {
      if (listValues(list).length >= 4) return;
      const field = renderLinkRow(list);
      syncList(list);
      field.focus();
      saveDraft();
    });
  }

  function locationData() {
    const [lat,lng] = coordinateFields.map(field => field.valueAsNumber);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    const point = lat + ',' + lng;
    const limit = (value,max) => Math.max(-max,Math.min(max,value));
    const bounds = [limit(lng-.004,180),limit(lat-.0027,85),limit(lng+.004,180),limit(lat+.0027,85)];
    return {
      coords:{lat,lng},
      embed:Math.abs(lat) < 85 ? 'https://www.openstreetmap.org/export/embed.html?' + new URLSearchParams({bbox:bounds.join(','),layer:'mapnik',marker:point}) : '',
      directions:'https://www.google.com/maps/dir/?' + new URLSearchParams({api:'1',destination:point})
    };
  }

  function refreshMap() {
    const place = locationData();
    directionsLink.hidden = !place;
    mapFrame.hidden = !place?.embed;
    if (place) directionsLink.href = place.directions;
    if (place?.embed && mapFrame.src !== place.embed) mapFrame.src = place.embed;
    if (!place?.embed) mapFrame.removeAttribute('src');
  }

  KRPlaces.connect(form,async term => {
    const url = new URL('/api/invitaciones/buscar-lugar',publisher);
    url.searchParams.set('q',term);
    const response = await fetch(url,{credentials:'omit'});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'No pudimos buscar el lugar. Intenta otra vez.');
    return result.places;
  });

  function readFields(includePrivate = false) {
    const values = Object.fromEntries(new FormData(form));
    delete values.latitude;
    delete values.longitude;
    const place = locationData();
    if (place) values.coordinates = place.coords;
    for (const list of lists) {
      const name = list.dataset.linkList;
      const extra = extras.find(option => option.fields.includes(name));
      if (selectedExtra(extra.id)) {
        values[name] = listValues(list).filter(Boolean);
        if (name==='musicLinks') values.musicOptions=readMusicOptions(list);
      }
    }
    if (!includePrivate) {
      delete values.email;
      delete values.notes;
    }
    return values;
  }

  function updateEstimate() {
    const selected = extras.filter(extra => byId('feature-' + extra.id).checked);
    const total = base + selected.length * extraPrice;
    for (const extra of extras) {
      const active = selected.includes(extra);
      byId('fields-' + extra.id).hidden = !active;
      for (const field of byId('fields-' + extra.id).querySelectorAll('input,select,textarea,button')) field.disabled = !active;
    }
    byId('editor-design').textContent = definition(fields.template.value).name;
    if (!token) { checkout?.changed(); return; }
    const cost = money(total) + ' MXN';
    if (byId('build-total').textContent !== cost) {
      byId('build-total').textContent = cost;
      byId('build-inline-total').textContent = cost;
    }
    const prices = [{name:'Invitación base',price:base},...selected.map(item => ({name:item.name,price:extraPrice}))];
    byId('build-price-details').innerHTML = prices.map(item => `<li><span>${item.name}</span><span>${money(item.price)}</span></li>`).join('');
  }

  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved && validToken) saved = JSON.parse(localStorage.getItem(publicDraft));
    if (!saved) saved = JSON.parse(localStorage.getItem('kr-invitacion-draft-v2'));
    for (const [name,value] of Object.entries(saved?.fields ?? {})) {
      const field = fields.namedItem(name);
      if (field && typeof value === 'string' && name !== 'template') field.value = value;
    }
    for (const extra of extras) byId('feature-' + extra.id).checked = saved?.extras?.includes(extra.id) ?? false;
    if (definition(saved?.fields?.template)) fields.template.value = saved.fields.template;
    if (saved?.fields?.coordinates) {
      fields.latitude.value = saved.fields.coordinates.lat;
      fields.longitude.value = saved.fields.coordinates.lng;
    }
  } catch { /* Browsers can disable storage. */ }
  for (const list of lists) {
    const previous = {musicLinks:'music',albumLinks:'album',giftLinks:'gifts'}[list.dataset.linkList];
    const values = saved?.links?.[list.dataset.linkList] || (saved?.fields?.[previous] ? [saved.fields[previous]] : ['']);
    values.slice(0,4).forEach((value,index)=>renderLinkRow(list,value,list.dataset.linkList==='musicLinks'?saved?.musicOptions?.[index]:undefined));
    syncList(list);
  }
  if (!definition(saved?.fields?.template) && definition(query.get('plantilla'))) fields.template.value = query.get('plantilla');
  if (!saved?.fields?.eventType) {
    fields.eventType.value=definition(fields.template.value).event.id;
  }
  if(saved?.mode)workingMode=saved.mode==='diy'?'diy':'template';
  updateEstimate();
  refreshMap();

  function saveDraft() {
    if(!editingDraft)return;
    try {
      const values = readFields(true);
      delete values.coordinates;
      if (coordinateFields.some(field => field.value)) {
        values.latitude = fields.latitude.value;
        values.longitude = fields.longitude.value;
      }
      for (const extra of extras) for (const name of extra.fields) {
        const field = fields.namedItem(name);
        if (field) values[name] = field.value;
      }
      const links = Object.fromEntries(lists.map(list => [list.dataset.linkList,listValues(list)]));
      const selected = extras.filter(extra => selectedExtra(extra.id)).map(extra => extra.id);
      localStorage.setItem(storageKey,JSON.stringify({fields:values,links,extras:selected,mode:workingMode,musicOptions:readMusicOptions(lists.find(list=>list.dataset.linkList==='musicLinks'),true)}));
      return true;
    } catch {
      byId('editor-save-status').textContent = 'El navegador no pudo guardar el borrador.';
    }
  }

  function changeForm(event) {
    if (event.target.matches?.('input[type="file"],[data-place-query]')) return;
    if (event.type === 'input' && (event.target.matches?.('[data-extra]') || event.target === fields.template)) return;
    if (event.type === 'change' && !event.target.matches?.('[data-extra]') && event.target !== fields.template) return;
    updateEstimate();
    if (event.target === fields.template) {
      const url = new URL(location.href);
      url.searchParams.set('plantilla',fields.template.value);
      history.replaceState(null,'',url);
    }
    byId('editor-save-status').textContent = '';
    refreshMap();
    saveDraft();
    queuePreview(event.target.name);
  }
  form.addEventListener('input',changeForm);
  form.addEventListener('change',changeForm);
  byId('save-draft').addEventListener('click',async()=>{
    const feedback=byId('editor-save-status');
    if(fileStore.isBusy()) {
      feedback.textContent='Espera a que terminen de prepararse los archivos.';
      return;
    }
    if(!saveDraft())return;
    try {
      await fileStore.save();
      feedback.textContent='Borrador guardado en este navegador.';
    } catch {
      feedback.textContent='El navegador no pudo guardar los archivos.';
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

  function draftPage(template, live = false) {
    const values = readFields();
    const [paper,ink,accent,soft,cover] = template.colors;
    const image = fileStore.urls.get('cover') || new URL(template.image,location.href).href;
    const date = fields.date.valueAsDate;
    const when = [date && dateFormat.format(date),values.time && values.time + ' h'].filter(Boolean).join(' · ');
    const names = values.names.trim() || 'Tu celebración';
    const initials = (names.match(/\p{L}+/gu) || []).filter(word => word.toLowerCase() !== 'y').slice(0,2).map(word => [...word][0].toUpperCase()).join('');
    const map = locationData()?.directions || httpsLink(values.map) || (values.address && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(values.address));
    const photoLinks = selectedExtra('gallery') ? fileStore.entries(true).filter(([slot]) => slot.startsWith('gallery-')).map(([slot]) => fileStore.urls.get(slot)) : [];
    const eventVideo = selectedExtra('gallery') && fileStore.urls.get('video');
    const giftPreview = (values.giftLinks || []).map(httpsLink).filter(Boolean).map(url => {
      try { return `<figure><img width="100" height="100" src="${KRQR.encode(url)}" alt="QR de mesa de regalos"><figcaption>Mesa de regalos</figcaption></figure>`; }
      catch { return ''; }
    }).join('');
    const info = value => value ? `<p class="preview-lines">${escaped(value)}</p>` : '';
    const action = (label,value) => value ? `<span class="event-button event-secondary">${label}</span>` : '';
    const musicOptions = new Map((values.musicOptions || []).map(option=>[option.url,option]));
    const musicPreview = (values.musicLinks || []).map(url=>musicInvitation(musicSource(url),musicOptions.get(url))).join('');
    const styles = ['kr-estudio.css','kr-plantillas.css','kr-diseno-eventos.css','kr-creacion.css?v=5','kr-media.css?v=1']
      .map(name => `<link rel="stylesheet" href="${escaped(new URL(name,location.href).href)}">`).join('');
    return `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>Vista previa de tu invitación</title>${styles}</head>
      <body class="event-page composition-${template.art[0]} published-preview${live ? ' live-draft' : ''}" style="--event-paper:${paper};--event-ink:${ink};--event-accent:${accent};--event-soft:${soft};--event-cover:${cover}">
        <main><section class="event-container event-hero" id="preview-cover">
          <div class="event-visual"><img src="${escaped(image)}" alt="Portada de la invitación"></div>
          <span class="event-emblem" aria-hidden="true">${escaped(initials)}</span>
          <div class="event-hero-copy"><p class="event-kicker">${escaped(template.event.label)}</p><div class="event-title-frame"><h1>${escaped(names)}</h1></div>
          ${when ? `<p class="event-date">${escaped(when)}</p>` : ''}
          <div class="event-actions">${action('Ver ubicación',values.venue || map)}${action('Confirmar asistencia',httpsLink(values.reply))}</div></div>
        </section>
        ${values.message || values.hosts ? `<section class="event-container event-section" id="preview-welcome"><h2>Nos dará gusto verte</h2>${info(values.hosts)}${info(values.message)}</section>` : ''}
        ${values.venue || map ? `<div class="event-band"><section class="event-container event-section" id="preview-location"><h2>Dónde nos vemos</h2>${info(values.venue)}${info(values.address)}${action('Cómo llegar',map)}</section></div>` : ''}
        ${values.itinerary || values.dress ? `<section class="event-container event-section" id="preview-program"><h2>Detalles de la celebración</h2>${values.itinerary ? '<h3>Itinerario</h3>' + info(values.itinerary) : ''}${values.dress ? '<h3>Vestimenta</h3>' + info(values.dress) : ''}</section>` : ''}
        ${photoLinks.length || eventVideo ? `<section class="event-container event-section" id="preview-gallery"><h2>Galería</h2>${eventVideo ? `<video src="${escaped(eventVideo)}" controls playsinline preload="metadata" aria-label="Video del evento"></video>` : ''}<div class="event-gallery">${photoLinks.map(src => `<img src="${escaped(src)}" alt="" loading="lazy">`).join('')}</div></section>` : ''}
        ${giftPreview || values.albumLinks?.length || musicPreview ? `<section class="event-container event-section" id="preview-links"><h2>Más del evento</h2><div class="event-actions">${giftPreview}${(values.albumLinks || []).map(link => action('Álbum compartido',httpsLink(link))).join('')}</div>${musicPreview ? `<div id="musica" class="event-panel kr-music-panel">${musicPreview}</div>` : ''}</section>` : ''}
        </main></body></html>`;
  }

  async function previewHtml(template) {
    if (checkout?.isPublic) {
      try { return playbackPolicy(await checkout.preview()); } catch { /* Keep an editable local preview while fields are incomplete. */ }
    }
    return playbackPolicy(draftPage(template,true));
  }

  function playbackPolicy(html) {
    const policy="script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src "+
      mediaFrameSources+" https://www.google.com https://www.openstreetmap.org";
    // The isolated invitation cannot execute scripts, while the allowed player frames can.
    return html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'')
      .replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="'+policy+'">');
  }

  function setPlaybackSandbox(frame) {
    frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation');
    frame.allow='encrypted-media; fullscreen; picture-in-picture';
  }

  async function renderLive(section) {
    if (editor.hidden || !largeScreen.matches) return;
    const revision = ++previewVersion;
    const html = await previewHtml(definition(fields.template.value));
    if (revision !== previewVersion || editor.hidden || !largeScreen.matches) return;
    if (!liveFrame) {
      liveFrame = document.createElement('iframe');
      liveFrame.title = 'Vista previa de tu invitación en tiempo real';
      liveFrame.referrerPolicy = 'no-referrer';
      setPlaybackSandbox(liveFrame);
      liveFrame.addEventListener('load',bindPreviewVideo);
      byId('editor-live').replaceChildren(liveFrame);
    }
    frameContent(liveFrame,html,section);
    bindPreviewVideo({currentTarget:liveFrame});
  }

  function frameContent(frame,html,section) {
    const doc = frame.contentDocument;
    if (doc?.URL !== 'about:srcdoc') { frame.srcdoc = html; return; }
    const parsed = new DOMParser().parseFromString(html,'text/html');
    const scroll = doc.scrollingElement.scrollTop;
    if (doc.body.classList.contains('published-invitation') !== parsed.body.classList.contains('published-invitation')) {
      frame.addEventListener('load',() => { if (frame.contentDocument?.scrollingElement) frame.contentDocument.scrollingElement.scrollTop = scroll; },{once:true});
      frame.srcdoc = html;
      return;
    }
    doc.body.replaceWith(doc.adoptNode(parsed.body));
    const targets = {'preview-welcome':'anfitriones','preview-location':'ubicacion','preview-program':'itinerario','preview-gallery':'recuerdos','preview-music':'musica','preview-links':'regalos-y-asistencia','preview-cover':'contenido'};
    const target = section && (doc.getElementById(section) || doc.getElementById(targets[section]));
    doc.scrollingElement.scrollTop = target ? target.offsetTop : scroll;
  }

  const previewDocuments=new WeakSet();
  function bindPreviewVideo({currentTarget:frame}) {
    const doc=frame.contentDocument;
    if (!doc||doc.URL!=='about:srcdoc') return;
    if(!previewDocuments.has(doc)) {
      previewDocuments.add(doc);
      doc.addEventListener('submit',event=>event.preventDefault());
      doc.addEventListener('click',event=>{
        const anchor=event.target.closest?.('a[href^="#"]');
        if(anchor) {
          event.preventDefault();
          const target=doc.getElementById(anchor.getAttribute('href').slice(1));
          target?.scrollIntoView({behavior:'smooth',block:'start'});
        }
        const step=event.target.closest?.('[data-carousel-step]');
        const track=step&&doc.getElementById('event-carousel');
        if(track)track.scrollBy({left:track.clientWidth*Number(step.dataset.carouselStep),behavior:'smooth'});
      });
    }
    const button=doc.getElementById('toggle-cover');
    const video=doc.getElementById('hero-video');
    if (!button||!video) return;
    button.onclick=async()=>{
      const poster=video.previousElementSibling;
      if (!video.paused) {
        video.pause();video.hidden=Boolean(poster);
        if(poster)poster.hidden=false;
        button.setAttribute('aria-pressed','false');
        return;
      }
      try {
        if(!video.getAttribute('src'))video.src=video.dataset.source;
        video.hidden=false;
        await video.play();
        if(poster)poster.hidden=true;
        button.setAttribute('aria-pressed','true');
      } catch {
        video.hidden=Boolean(poster);
        byId('editor-save-status').textContent='No se pudo reproducir el video.';
      }
    };
  }

  function queuePreview(field) {
    clearTimeout(previewTimer);
    const sectionForField = {message:'preview-welcome',hosts:'preview-welcome',dress:'preview-program',names:'preview-cover',date:'preview-cover',time:'preview-cover'};
    previewTimer = setTimeout(() => renderLive(sectionForField[field] || previewSections[activeStep]),140);
  }

  function showStep(step, focus = true) {
    activeStep = step;
    const active = panes.find(pane => pane.dataset.pane === step);
    for (const pane of panes) pane.hidden = pane !== active;
    for (const button of stepButtons) {
      if (button.dataset.step === step) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
    continueButton.hidden = step === 'review';
    if (focus) {
      active.querySelector('h1').focus({preventScroll:true});
      editor.scrollIntoView({block:'start',behavior:'instant'});
      const button = stepButtons.find(item => item.dataset.step === step);
      if (navigation.scrollWidth > navigation.clientWidth) {
        navigation.scrollLeft = button.offsetLeft - navigation.offsetLeft - 10;
      }
    }
    queuePreview();
  }

  function setFlow(diy) {
    const order=diy?['look','info','cover','location','reply','gallery','music','extras','sections','review']:stepButtons.map(button=>button.dataset.step);
    for (const name of order) navigation.append(stepButtons.find(button=>button.dataset.step===name));
  }

  function editorRequest() {
    const params=new URLSearchParams(location.search);
    return {mode:params.get('modo')==='diy'?'diy':'template',template:definition(params.get('plantilla'))};
  }

  function editorUrl(choice) {
    const url=new URL(location.href);
    url.searchParams.delete('vista');
    url.searchParams.delete('pedido');
    if(choice.mode==='diy') {
      url.searchParams.set('modo','diy');
      url.searchParams.delete('plantilla');
    } else {
      url.searchParams.delete('modo');
      if(choice.template)url.searchParams.set('plantilla',choice.template.id);
    }
    if(!token)url.hash=editor.id;
    return url;
  }

  function hasDraft() {
    if(fileStore.entries(true).length)return true;
    try {
      const baseDraft=JSON.parse(localStorage.getItem(storageKey))||saved;
      return Boolean(baseDraft?.fields||localStorage.getItem(checkout.preferenceKey));
    } catch { return Boolean(saved?.fields); }
  }

  function beginEditing(choice, focus) {
    const selected=choice?.template;
    if(selected&&selected.id!==fields.template.value) {
      fields.template.value=selected.id;
      fields.eventType.value=selected.event.id;
    }
    workingMode=choice?.mode||workingMode;
    const next=editorUrl({mode:workingMode,template:definition(fields.template.value)});
    if(next.href!==location.href)history.replaceState(null,'',next);
    checkout.setMode(workingMode);
    setFlow(workingMode==='diy');
    activeStep=workingMode==='diy'||next.searchParams.get('paso')==='entrada'?'look':'info';
    updateEstimate();
    refreshMap();
    draftChoice.hidden=true;
    draftActions.hidden=false;
    workspace.hidden=false;
    editingDraft=true;
    showStep(activeStep,focus);
  }

  function setEditor(open, focus = false) {
    const check=++draftCheck;
    byId('recibo').hidden=true;
    editor.hidden=!open;
    for(const section of catalog)section.hidden=open;
    if(!open){editingDraft=false;return;}
    if(editingDraft)return;
    draftActions.hidden=true;
    workspace.hidden=true;
    draftChoice.hidden=true;
    void fileStore.ready.then(()=>{
      if(check!==draftCheck||editor.hidden)return;
      if(!hasDraft()){beginEditing(editorRequest(),focus);return;}
      const name=fields.names.value.trim();
      byId('draft-choice-detail').textContent=name
        ?'Puedes retomar «'+name+'» con tus datos y archivos guardados en este navegador.'
        :'Puedes retomar tus datos y archivos guardados en este navegador.';
      draftChoice.hidden=false;
      byId('draft-choice-title').focus({preventScroll:true});
      editor.scrollIntoView({block:'start',behavior:'instant'});
    });
  }

  function openEditor(template, mode) {
    const next=editorUrl({mode,template:template||editorRequest().template||definition(fields.template.value)});
    if(next.href!==location.href)history.pushState(null,'',next);
    editingDraft=false;
    setEditor(true,true);
  }

  async function restartDraft() {
    if(resettingDraft)return;
    if(checkout.isOrdering()||(authorized&&publish.disabled&&!completed)) {
      byId('editor-save-status').textContent='Espera a que termine de guardarse el pedido.';
      return;
    }
    if(hasDraft()&&!window.confirm('¿Empezar de nuevo? Se borrarán los datos y archivos guardados en este borrador.'))return;
    const next=editorUrl(editorRequest());
    const wasEditing=editingDraft;
    const feedback=byId(wasEditing?'editor-save-status':'draft-choice-status');
    editingDraft=false;
    resettingDraft=true;
    workspace.inert=true;
    draftActions.inert=true;
    byId('continue-draft').disabled=true;
    byId('discard-draft').disabled=true;
    try {
      await fileStore.clear();
      // An explicit empty draft prevents older or shared defaults from being inherited again.
      localStorage.setItem(storageKey,'{}');
      localStorage.removeItem(checkout.preferenceKey);
      if(next.href!==location.href)history.replaceState(null,'',next);
      location.reload();
    } catch {
      workspace.inert=false;
      draftActions.inert=false;
      byId('continue-draft').disabled=false;
      byId('discard-draft').disabled=false;
      editingDraft=wasEditing;
      resettingDraft=false;
      feedback.textContent='No se pudo limpiar el borrador en este navegador.';
    }
  }

  byId('continue-draft').onclick=()=>beginEditing(null,true);
  byId('discard-draft').onclick=restartDraft;
  byId('restart-draft').onclick=restartDraft;

  function backToCatalog() {
    const url = new URL(location.href);
    url.searchParams.delete('pedido');
    if (token) url.searchParams.set('vista','plantillas');
    else url.hash = 'plantillas';
    history.pushState(null,'',url);
    setEditor(false);
    const target = byId('templates-title');
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    byId('plantillas').scrollIntoView({block:'start',behavior:'instant'});
  }

  function applyLocation() {
    const params = new URLSearchParams(location.search);
    if (params.has('pedido')) {
      setEditor(false);
      for (const section of catalog) section.hidden = true;
      byId('recibo').hidden = false;
      return;
    }
    setEditor(location.hash === '#'+editor.id || location.hash === '#cotizar-invitacion' || Boolean(token) && params.get('vista') !== 'plantillas');
  }

  navigation.addEventListener('click',event => {
    const button = event.target.closest('[data-step]');
    if (button) showStep(button.dataset.step);
  });
  continueButton.addEventListener('click',() => {
    const available = [...navigation.querySelectorAll('[data-step]:not([hidden])')];
    const index = available.findIndex(button => button.dataset.step === activeStep);
    if (index < available.length - 1) showStep(available[index + 1].dataset.step);
  });
  largeScreen.addEventListener('change',() => {
    if (largeScreen.matches) queuePreview();
    else {
      liveFrame?.remove();
      liveFrame = null;
    }
  });
  function followLocation() {
    const currentGrant = new URLSearchParams(location.hash.slice(1)).get('acceso');
    if (currentGrant && currentGrant !== token) {
      location.reload();
      return;
    }
    applyLocation();
  }
  window.addEventListener('popstate',followLocation);
  window.addEventListener('hashchange',followLocation);

  function openPhone(template, mode, opener, desktop = false) {
    if (!template || phone.open) return;
    trigger = opener;
    phoneMode = mode;
    phoneTemplate = template;
    byId('phone-title').textContent = desktop ? 'Vista como computadora' : 'Vista previa';
    phone.classList.toggle('wide-preview',desktop);
    byId('phone-template').textContent = template.name;
    const full = byId('phone-full');
    full.hidden = mode === 'draft';
    const sample = `invitacion.html?plantilla=${template.id}`;
    full.href = sample;
    const frame = document.createElement('iframe');
    frame.title = 'Invitación en tamaño de teléfono';
    frame.referrerPolicy = 'no-referrer';
    if (mode === 'draft') {
      setPlaybackSandbox(frame);
      frame.addEventListener('load',bindPreviewVideo);
      frame.srcdoc = playbackPolicy(draftPage(template));
      void previewHtml(template).then(html => { if (phone.open && frame.isConnected) frame.srcdoc = html; });
    } else {
      frame.src = sample + '&vista=telefono';
    }
    screen.replaceChildren(frame);
    phoneAction.textContent = mode === 'sample' ? 'Usar esta plantilla' : authorized ? 'Publicar mi invitación' : 'Seguir editando';
    phoneAction.disabled = completed && mode === 'draft';
    phone.showModal();
    if (desktop) {
      phoneResize = new ResizeObserver(() => {
        screen.style.setProperty('--desktop-scale',String(Math.min(1,screen.clientWidth / 1060)));
      });
      phoneResize.observe(screen);
    }
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-preview-template]');
    if (button) openPhone(definition(button.dataset.previewTemplate),'sample',button);
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (anchor.hash === '#' + editor.id) {
      event.preventDefault();
      openEditor(null,anchor.dataset.build || "template");
    } else if (anchor.matches('#editor-back, [data-editor-back]')) {
      event.preventDefault();
      backToCatalog();
    } else if (token) {
      // Keep the authorization fragment when jumping within the catalog.
      const target = byId(anchor.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView();
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
  });
  byId('draft-preview').addEventListener('click',event => openPhone(definition(fields.template.value),'draft',event.currentTarget));
  byId('desktop-preview').addEventListener('click',event => openPhone(definition(fields.template.value),'draft',event.currentTarget,true));
  byId('close-phone').addEventListener('click',() => phone.close());
  phone.addEventListener('close',() => {
    phoneResize?.disconnect();
    screen.style.removeProperty('--desktop-scale');
    screen.replaceChildren();
    trigger?.focus({preventScroll:true});
  });
  phoneAction.addEventListener('click',() => {
    const mode = phoneMode;
    const template = phoneTemplate;
    phone.close();
    requestAnimationFrame(() => {
      if (mode === 'sample') {
        openEditor(template,"template");
        fields.names.focus({preventScroll:true});
      } else if (authorized) {
        showStep('review');
        form.requestSubmit(publish);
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
    } catch (error) {
      gate.textContent = error instanceof TypeError ? 'No pudimos conectar con el publicador. Intenta recargar la página.' : error.message;
    }
  }

  function showField(field) {
    showStep(field.closest('[data-pane]').dataset.pane);
    const details = field.closest('details');
    if (details) details.open = true;
    field.focus();
  }

  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (!authorized || publish.disabled || completed || activeStep !== 'review') return;
    await fileStore.ready;
    if (publish.disabled || completed) return;
    if (fileStore.isBusy()) {
      status.textContent = 'Espera a que terminen de prepararse los archivos.';
      return;
    }
    const invalid = [...fields].find(field => field.willValidate && !field.validity.valid);
    if (invalid) {
      showField(invalid);
      invalid.reportValidity();
      return;
    }
    const values = readFields(true);
    const entryDesign = checkout?.entryDesign();
    if (entryDesign?.id !== 'none') values.entryDesign = entryDesign;
    if (!values.names.trim()) {
      status.textContent = 'Escribe los nombres o el título del evento.';
      showField(fields.names);
      return;
    }
    if (coordinateFields.some(field => field.value) && !locationData()) {
      showField(fields.latitude);
      status.textContent = 'Completa las dos coordenadas o elige un lugar del mapa.';
      return;
    }
    const media = fileStore.entries(selectedExtra('gallery')).filter(([slot])=>slot!=='detail');
    const incomplete = extras.find(extra => selectedExtra(extra.id) && (extra.id === 'gallery'
      ? !media.some(([slot]) => slot !== 'cover')
      : !extra.fields.some(name => Array.isArray(values[name]) ? values[name].length : values[name]?.trim())));
    if (incomplete) {
      showStep(byId('feature-' + incomplete.id).closest('[data-pane]').dataset.pane);
      byId('feature-' + incomplete.id).focus();
      status.textContent = 'Completa ' + incomplete.name.toLowerCase() + ' o desmarca ese complemento.';
      return;
    }
    const payload = JSON.stringify(values);
    if (attempt?.payload !== payload || !attempt.media.every(([slot,file],index) => media[index]?.[0] === slot && media[index]?.[1] === file) || attempt.media.length !== media.length) {
      attempt = {payload,media,key:crypto.randomUUID()};
    }
    const headers = {Authorization:'Bearer ' + token,'Idempotency-Key':attempt.key};
    let body = payload;
    if (media.length) {
      body = new FormData();
      body.set('invitation',payload);
      for (const [slot,file] of media) body.set(slot,file);
    } else headers['Content-Type'] = 'application/json';
    publish.disabled = true;
    status.textContent = 'Publicando tu invitación…';
    try {
      const response = await fetch(publisher + '/api/invitaciones',{
        method:'POST',credentials:'omit',cache:'no-store',
        headers,body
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
  if (token) stepButtons.find(button=>button.dataset.step==='sections').hidden = true;
  checkout = KRAutoservicio.setup({form,templates,publisher,readFields,fileStore,privateMode:Boolean(token),entryTools,draftScope:storageKey,mediaTools,builderTools,
    template:()=>definition(fields.template.value),refreshPreview:()=>queuePreview(),canSaveDraft:()=>editingDraft});
  applyLocation();
  void confirmAccess();
  fileStore.ready.then(() => queuePreview());
})();
