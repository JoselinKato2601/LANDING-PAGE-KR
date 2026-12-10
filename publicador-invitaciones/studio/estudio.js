const byId = id => document.getElementById(id);
const section = document.body.dataset.section;
const statusText = byId('status');

async function api(path, { method = 'GET', payload, key, signal } = {}) {
  const headers = {};
  if (payload !== undefined) headers['content-type'] = 'application/json';
  if (key) headers['idempotency-key'] = key;
  const response = await fetch(path, { method, headers, body: payload === undefined ? undefined : JSON.stringify(payload), signal });
  const data = response.headers.get('content-type')?.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    if (response.status === 401 && section === 'admin') location.reload();
    throw new Error(data.error || 'No se pudo completar la solicitud.');
  }
  return data;
}

if (section === 'login') {
  const form = byId('login-form');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      await api('/api/admin/login', { method: 'POST', payload: { password: form.elements.password.value } });
      location.reload();
    } catch (error) {
      statusText.textContent = error.message;
      button.disabled = false;
    }
  });
}

const form = byId('invitation-form');
const admin = section === 'admin';
const colorInputs = admin ? Array.from({ length: 5 }, (_, index) => byId(`color-${index}`)) : [];
let current = null;
let coverUpload = '';
let attempt = null;
let baseline = '';
let busy = false;
let loading = false;
let uploading = false;
let uploadVersion = 0;
let previewTimer;
let previewRequest;
let listCursor;

function template() {
  return KREvents.templates.find(item => item.id === form.elements.template.value);
}

function payload() {
  const values = Object.fromEntries(new FormData(form));
  values.gallery = values.gallery.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (admin) {
    const colors = colorInputs.map(input => input.value);
    values.colors = colors.every((color, index) => color === template().colors[index]) ? null : colors;
    values.coverUpload = coverUpload;
  }
  return values;
}

function status(message) {
  statusText.textContent = message;
}

function showLink(url) {
  byId('result').hidden = !url;
  if (url) byId('published-link').href = url;
  else byId('published-link').removeAttribute('href');
}

function setDefaultColors() {
  colorInputs.forEach((input, index) => { input.value = template().colors[index]; });
}

function showSample() {
  const item = template();
  byId('template-image').src = `/${item.image}`;
  byId('template-image').alt = item.alt;
  byId('template-name').textContent = item.name;
}

function updateEditorState() {
  const heading = current ? `Editando ${current.invitation.names}` : 'Nueva invitación';
  byId('editing-title').textContent = heading;
  byId('save-invite').textContent = current ? 'Guardar cambios' : 'Publicar invitación';
  const toggle = byId('toggle-publication');
  toggle.hidden = !current;
  toggle.textContent = current?.published ? 'Retirar del público' : 'Volver a publicar';
  showLink(current?.published ? `${location.origin}/i/${current.slug}` : null);
}

async function save(published = current?.published ?? true) {
  if (busy || loading || uploading || !form.reportValidity()) return;
  busy = true;
  const controls = form.querySelectorAll('button[type="submit"], #toggle-publication');
  controls.forEach(button => { button.disabled = true; });
  const values = payload();
  const fingerprint = JSON.stringify(values);
  try {
    status(current ? 'Guardando…' : 'Publicando…');
    if (current) {
      const result = await api(`/api/admin/invitaciones/${current.slug}`, {
        method: 'PUT', payload: { invitation: values, revision: current.revision, published }
      });
      current = { ...result, invitation: values };
    } else {
      if (attempt?.fingerprint !== fingerprint) attempt = { fingerprint, key: crypto.randomUUID() };
      const endpoint = admin ? '/api/admin/invitaciones' : '/api/invitaciones';
      const result = await api(endpoint, { method: 'POST', payload: values, key: attempt.key });
      if (admin) {
        // A retry can return an earlier success. Reload its current revision before editing it.
        current = result.revision ? { ...result, invitation: values } : await api(`/api/admin/invitaciones/${result.slug}`);
      } else {
        showLink(result.url);
        status(result.published ? 'Tu invitación está publicada.' : 'Esta invitación fue retirada.');
      }
    }
    if (admin) {
      baseline = fingerprint;
      updateEditorState();
      status(current.published ? 'Invitación publicada. Puedes compartir el enlace.' : 'Cambios guardados. La invitación está retirada.');
      if (document.activeElement === byId('toggle-publication') && !current.published) byId('save-invite').focus();
      if (!listLoading) await refreshList();
    }
  } catch (error) {
    status(error.message);
  } finally {
    busy = false;
    controls.forEach(button => { button.disabled = false; });
  }
}

if (form) {
  form.addEventListener('submit', event => { event.preventDefault(); void save(); });
  byId('copy-link').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(byId('published-link').href);
      status('Enlace copiado.');
    } catch {
      status('Abre la invitación y copia el enlace desde la barra de direcciones.');
    }
  });
}

if (section === 'create') {
  form.addEventListener('input', () => {
    showLink(null);
    status('');
  });
  form.elements.template.addEventListener('change', showSample);
}

function showCoverStatus() {
  byId('remove-cover').hidden = !coverUpload;
  byId('cover-status').textContent = coverUpload ? 'Foto de portada seleccionada.' : '';
}

function loadEditor(record) {
  uploadVersion++;
  uploading = false;
  current = record;
  attempt = null;
  coverUpload = record?.invitation.coverUpload || '';
  form.reset();
  if (record) {
    for (const [key, value] of Object.entries(record.invitation)) {
      const control = form.elements.namedItem(key);
      if (control) control.value = Array.isArray(value) ? value.join('\n') : value ?? '';
    }
  }
  const colors = record?.invitation.colors || template().colors;
  colorInputs.forEach((input, index) => { input.value = colors[index]; });
  baseline = JSON.stringify(payload());
  status('');
  updateEditorState();
  showCoverStatus();
  queuePreview(0);
}

function canSwitch() {
  return !busy && !loading && (JSON.stringify(payload()) === baseline || window.confirm('¿Descartar los cambios sin guardar?'));
}

async function openInvitation(slug) {
  if (!canSwitch()) return;
  loading = true;
  try {
    loadEditor(await api(`/api/admin/invitaciones/${slug}`));
    form.elements.names.focus();
  } catch (error) {
    status(error.message);
  } finally {
    loading = false;
  }
}

let listLoading = false;
async function refreshList(cursor) {
  listLoading = true;
  const list = byId('invite-list');
  const info = byId('list-status');
  const more = byId('load-more');
  more.disabled = true;
  try {
    const page = await api(`/api/admin/invitaciones${cursor ? `?antes=${encodeURIComponent(cursor)}` : ''}`);
    if (!cursor) list.replaceChildren();
    for (const item of page.items) {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'plain';
      button.textContent = item.names;
      button.addEventListener('click', () => openInvitation(item.slug));
      const state = document.createElement('small');
      state.textContent = item.published ? 'Publicada' : 'Retirada';
      row.append(button, state);
      list.append(row);
    }
    info.textContent = list.children.length ? '' : 'Aún no hay invitaciones.';
    listCursor = page.next;
    more.hidden = !listCursor;
  } catch (error) {
    info.textContent = error.message;
  } finally {
    more.disabled = false;
    listLoading = false;
  }
}

function queuePreview(delay = 340) {
  clearTimeout(previewTimer);
  previewRequest?.abort();
  previewTimer = setTimeout(async () => {
    previewRequest = new AbortController();
    const { signal } = previewRequest;
    const info = byId('preview-status');
    try {
      const content = await api('/api/admin/preview', { method: 'POST', payload: payload(), signal });
      if (signal.aborted) return;
      byId('live-preview').srcdoc = content;
      info.textContent = '';
    } catch (error) {
      if (!signal.aborted) info.textContent = error.message;
    }
  }, delay);
}

async function resizeCover(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12_000_000) {
    throw new Error('Elige una imagen JPEG, PNG o WebP de hasta 12 MB.');
  }
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  try {
    const context = canvas.getContext('2d');
    for (const size of [1280, 960, 640, 440]) {
      const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/webp', .77);
      if (data.length <= 320_000) return data;
    }
  } finally {
    bitmap.close();
  }
  throw new Error('No se pudo reducir la foto. Intenta con una imagen más pequeña.');
}

if (admin) {
  byId('logout').addEventListener('click', async () => {
    if (!canSwitch()) return;
    try {
      await api('/api/admin/logout', { method: 'POST' });
      location.reload();
    } catch (error) { status(error.message); }
  });
  byId('new-invite').addEventListener('click', () => {
    if (canSwitch()) { loadEditor(null); form.elements.names.focus(); }
  });
  byId('refresh-preview').addEventListener('click', () => queuePreview(0));
  byId('load-more').addEventListener('click', () => { if (listCursor && !listLoading) void refreshList(listCursor); });
  byId('toggle-publication').addEventListener('click', () => { if (current) void save(!current.published); });
  byId('reset-colors').addEventListener('click', () => { setDefaultColors(); queuePreview(0); });
  form.elements.template.addEventListener('change', () => { setDefaultColors(); queuePreview(0); });
  form.addEventListener('input', () => queuePreview());
  byId('remove-cover').addEventListener('click', () => {
    coverUpload = '';
    showCoverStatus();
    queuePreview(0);
  });
  byId('cover-upload').addEventListener('change', async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const version = ++uploadVersion;
    uploading = true;
    byId('cover-status').textContent = 'Preparando foto…';
    try {
      const image = await resizeCover(file);
      if (version !== uploadVersion) return;
      coverUpload = image;
      showCoverStatus();
      queuePreview(0);
    } catch (error) {
      if (version === uploadVersion) byId('cover-status').textContent = error.message;
    } finally {
      if (version === uploadVersion) uploading = false;
    }
  });
  loadEditor(null);
  void refreshList();
}
