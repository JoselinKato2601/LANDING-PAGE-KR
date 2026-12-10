(() => {
  'use strict';

  const endpoint = window.KRPublisherOrigin + '/api/compra';
  const byId = id => document.getElementById(id);
  const form = byId('purchase-request');
  const fields = form.elements;
  const review = byId('purchase-review');
  const area = byId('purchase-preview-area');
  const frame = byId('purchase-preview-frame');
  const frameSize = byId('purchase-preview-size');
  const pay = byId('purchase-pay');
  const formStatus = byId('purchase-form-status');
  const payStatus = byId('purchase-pay-status');
  const refresh = byId('purchase-refresh');
  const query = new URLSearchParams(location.search);
  const orderId = query.get('pedido');
  const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', currencyDisplay: 'code' });
  const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeZone: 'UTC' });
  const exactTime = new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Mexico_City', hourCycle: 'h23'
  });
  let width = 390;
  let slideCount = 0;
  let currentReview;
  let sequence = 0;
  let statusChecks = 0;

  async function api(path, { body, headers } = {}) {
    const response = await fetch(endpoint + path, {
      credentials: 'omit', cache: 'no-store',
      method: body ? 'POST' : 'GET',
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body && JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) {
      const error = new Error(data.error || 'El publicador no pudo completar la solicitud.');
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function report(error) {
    return error instanceof TypeError ? 'No se pudo conectar con el publicador. Intenta de nuevo.' : error.message;
  }

  function formatDate(date) {
    return dateFormat.format(new Date(date + 'T12:00:00Z'));
  }

  function readStored(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }

  function randomToken() {
    return Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  function orderKey(id) { return 'kr-invitaciones-pedido-' + id; }

  function syncVideo() {
    const slot = fields.videoSlot.value;
    byId('purchase-video-url').hidden = !slot;
    fields.video.disabled = !slot;
    fields.video.required = Boolean(slot);
    byId('purchase-video-position').hidden = slot !== 'gallery';
    fields.videoPosition.disabled = slot !== 'gallery';
    for (let index = 1; index <= slideCount; index++) {
      const usedByVideo = slot === 'gallery' && Number(fields.videoPosition.value) === index;
      byId('purchase-photo-' + index).hidden = usedByVideo;
      fields['photoFile' + index].disabled = usedByVideo;
      fields['photoUrl' + index].disabled = usedByVideo;
    }
  }

  function setTemplate() {
    const template = KREvents.templates.find(item => item.id === fields.template.value);
    const wedding = template.event.id === 'boda';
    const before = wedding ? 6 : 2;
    const after = wedding ? 2 : 1;
    fields.monthsBefore.value = before;
    fields.monthsAfter.value = after;
    byId('purchase-included').textContent = `Incluye hasta ${before} meses antes y ${after} después. Cada mes adicional cuesta $20 MXN.`;
    slideCount = template.art[2].includes('m') ? 4 : 0;
    fields.videoSlot.querySelector('[value="gallery"]').disabled = !slideCount;
    if (!slideCount && fields.videoSlot.value === 'gallery') fields.videoSlot.value = '';
    const position = fields.videoPosition.value;
    fields.videoPosition.replaceChildren(...Array.from({ length: slideCount }, (_, index) =>
      new Option(`Espacio ${index + 1}`, index + 1, false, position === String(index + 1))));
    const photos = byId('purchase-photos');
    if (photos.childElementCount === slideCount + 1) {
      syncVideo();
      return;
    }
    const options = [];
    for (let index = 0; index <= slideCount; index++) {
      const row = document.createElement('fieldset');
      const label = index ? `Foto del carrusel ${index}` : 'Foto de portada o respaldo del video';
      row.id = 'purchase-photo-' + index;
      row.innerHTML = `<legend>${label}</legend><div class="invite-form-row">
        <label>Subir ${index ? `foto del carrusel ${index}` : 'foto de portada'}<input type="file" name="photoFile${index}" accept="image/jpeg,image/png,image/webp"></label>
        <label>Enlace HTTPS de ${index ? `foto del carrusel ${index}` : 'foto de portada'}<input type="url" name="photoUrl${index}" maxlength="1000"></label>
      </div>`;
      options.push(row);
    }
    photos.replaceChildren(...options);
    syncVideo();
  }

  const compressed = new WeakMap();
  async function photoSource(index) {
    const file = fields['photoFile' + index].files[0];
    if (!file) return fields['photoUrl' + index].value.trim();
    if (compressed.has(file)) return compressed.get(file);
    if (file.size > 16_000_000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      throw new Error('Elige una foto JPEG, PNG o WebP de hasta 16 MB.');
    }
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    try {
      image.src = objectUrl;
      await image.decode();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      for (const side of [900, 720, 560, 420]) {
        const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL('image/webp', .77);
        if (data.length <= 145_000) {
          compressed.set(file, data);
          return data;
        }
      }
      throw new Error('No se pudo comprimir la foto. Elige una imagen más pequeña.');
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function choices() {
    const { monthsBefore, monthsAfter, video, videoSlot, videoPosition, ...values } = Object.fromEntries(new FormData(form));
    const invitation = Object.fromEntries(Object.entries(values).filter(([name]) => !name.startsWith('photo')));
    KRPlaces.includeCoordinates(form, invitation);
    const slides = await Promise.all(Array.from({ length: slideCount }, (_, offset) => {
      const index = offset + 1;
      return fields['photoFile' + index].disabled ? '' : photoSource(index);
    }));
    return {
      invitation, monthsBefore: Number(monthsBefore), monthsAfter: Number(monthsAfter),
      media: { cover: await photoSource(0), slides, videoSlot, video, videoPosition: Number(videoPosition) || 0 }
    };
  }

  function sizePreview() {
    if (review.hidden) return;
    const height = width === 390 ? 650 : 600;
    const scale = Math.min(1, area.clientWidth / width);
    frameSize.style.width = width * scale + 'px';
    frameSize.style.height = height * scale + 'px';
    frame.style.width = width + 'px';
    frame.style.height = height + 'px';
    frame.style.transform = `scale(${scale})`;
  }

  function loadPreview(payload) {
    const post = document.createElement('form');
    post.hidden = true;
    post.method = 'POST';
    post.target = frame.name;
    post.action = endpoint + '/vista-previa';
    const field = document.createElement('input');
    field.type = 'hidden';
    field.name = 'payload';
    field.value = JSON.stringify(payload);
    post.append(field);
    document.body.append(post);
    post.submit();
    post.remove();
  }

  function showQuote({ quote, activatesOnPayment }) {
    const start = activatesOnPayment ? `Se activará al confirmarse el pago. El inicio elegido fue el ${formatDate(quote.startDate)}.`
      : `Inicio el ${formatDate(quote.startDate)} a las 00:00.`;
    byId('purchase-dates').textContent = `${start} Último día activo el ${formatDate(quote.endDate)}. Vence el ${exactTime.format(quote.expiresAt)} (hora de Ciudad de México).`;
    const items = [
      ['Precio base', quote.base], [`Meses extra antes (${quote.extraBefore})`, quote.beforeCharge],
      [`Meses extra después (${quote.extraAfter})`, quote.afterCharge],
      ['Video adicional', quote.video], ['Total a pagar una vez', quote.total]
    ];
    byId('purchase-prices').replaceChildren(...items.map(([label, amount]) => {
      const row = document.createElement('div');
      const title = document.createElement('dt');
      const value = document.createElement('dd');
      title.textContent = label;
      value.textContent = money.format(amount / 100);
      row.append(title, value);
      return row;
    }));
  }

  function invalidate() {
    sequence++;
    if (!currentReview) return;
    currentReview = undefined;
    review.hidden = true;
    frame.src = 'about:blank';
    formStatus.textContent = 'Actualiza la vista previa y el precio para incluir tus cambios.';
  }

  form.addEventListener('input', invalidate);
  form.addEventListener('change', invalidate);
  fields.template.addEventListener('change', setTemplate);
  fields.videoSlot.addEventListener('change', syncVideo);
  fields.videoPosition.addEventListener('change', syncVideo);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const version = ++sequence;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    pay.disabled = true;
    formStatus.textContent = 'Preparando la vista previa y el precio…';
    try {
      const payload = await choices();
      const data = await api('/cotizar', { body: payload });
      if (version !== sequence) {
        formStatus.textContent = 'Actualiza la vista previa y el precio para incluir tus cambios.';
        return;
      }
      currentReview = { ...payload, quoteId: data.quoteId };
      showQuote(data);
      review.hidden = false;
      payStatus.textContent = '';
      sizePreview();
      loadPreview(payload);
      formStatus.textContent = 'La vista previa y el precio están listos.';
      if (matchMedia('(max-width: 850px)').matches) review.scrollIntoView({ block: 'start' });
    } catch (error) {
      formStatus.textContent = report(error);
    } finally {
      button.disabled = false;
      pay.disabled = !currentReview;
    }
  });

  document.querySelectorAll('[data-preview-width]').forEach(button => {
    button.addEventListener('click', () => {
      width = Number(button.dataset.previewWidth);
      button.parentElement.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      sizePreview();
    });
  });
  new ResizeObserver(sizePreview).observe(area);

  pay.addEventListener('click', async () => {
    if (!currentReview || pay.disabled) return;
    pay.disabled = true;
    form.inert = true;
    payStatus.textContent = 'Preparando el checkout…';
    const { quoteId } = currentReview;
    const attemptKey = 'kr-invitaciones-intento';
    try {
      const prior = readStored(attemptKey);
      const attempt = prior?.quoteId === quoteId ? prior : { quoteId, key: crypto.randomUUID(), token: randomToken() };
      localStorage.setItem(attemptKey, JSON.stringify(attempt));
      const order = await api('/pedidos', {
        body: currentReview, headers: { Authorization: 'Bearer ' + attempt.token, 'Idempotency-Key': attempt.key }
      });
      localStorage.setItem(orderKey(order.id), JSON.stringify({ token: attempt.token, checkoutUrl: order.checkoutUrl }));
      const destination = new URL(location.href);
      destination.searchParams.set('pedido', order.id);
      destination.hash = 'compra';
      location.assign(order.checkoutUrl || destination.href);
    } catch (error) {
      payStatus.textContent = report(error);
      if (error.status === 409) {
        invalidate();
        formStatus.textContent = error.message;
      }
    } finally {
      form.inert = false;
      pay.disabled = !currentReview;
    }
  });

  async function checkOrder() {
    const saved = readStored(orderKey(orderId));
    const status = byId('purchase-order-status');
    const open = byId('purchase-open');
    const resume = byId('purchase-resume');
    open.hidden = true;
    resume.hidden = true;
    if (!saved?.token) {
      status.textContent = 'Abre el estado de la compra en el navegador donde iniciaste el pago.';
      return;
    }
    refresh.disabled = true;
    try {
      const order = await api('/pedidos/' + orderId, { headers: { Authorization: 'Bearer ' + saved.token } });
      const messages = {
        pending: order.activatesOnPayment ? 'Pago pendiente. Tu invitación se activará cuando se confirme.' : 'Pago pendiente de confirmación.',
        scheduled: `Pago confirmado. La invitación está programada para el ${exactTime.format(order.activeFrom)} (hora de Ciudad de México).`,
        published: `Tu invitación está publicada. El último día activo es el ${formatDate(order.quote.endDate)}.`,
        expired: 'La vigencia de esta invitación terminó.'
      };
      status.textContent = messages[order.state];
      open.hidden = !order.url;
      if (order.url) open.href = order.url;
      if (order.state === 'pending' && saved.checkoutUrl) {
        resume.hidden = false;
        resume.href = saved.checkoutUrl;
      }
      if (order.state === 'pending' && statusChecks++ < 10) setTimeout(() => { if (!refresh.disabled) void checkOrder(); }, 6000);
    } catch (error) {
      status.textContent = report(error);
    } finally {
      refresh.disabled = false;
    }
  }

  async function load() {
    if (orderId && /^[a-f0-9-]{36}$/.test(orderId)) {
      byId('purchase-availability').hidden = true;
      byId('purchase-result').hidden = false;
      byId('purchase-result-title').focus();
      byId('purchase-order-status').textContent = 'Consultando el estado de tu compra…';
      return checkOrder();
    }
    const config = await api('/config');
    if (!config.enabled) return;
    for (const category of KREvents.categories) {
      const group = document.createElement('optgroup');
      group.label = category.plural;
      for (const template of KREvents.templates.filter(item => item.event.id === category.id)) {
        group.append(new Option(template.name, template.id, false, template.id === query.get('plantilla')));
      }
      fields.template.append(group);
    }
    fields.monthsBefore.max = config.monthLimit;
    fields.monthsAfter.max = config.monthLimit;
    setTemplate();
    KRPlaces.connect(form, async term => (await api('/lugares?q=' + encodeURIComponent(term))).places);
    byId('purchase-availability').hidden = true;
    byId('purchase-test').hidden = !config.test;
    byId('purchase-builder').hidden = false;
  }

  refresh.addEventListener('click', () => { void checkOrder(); });
  void load().catch(() => {});
})();
