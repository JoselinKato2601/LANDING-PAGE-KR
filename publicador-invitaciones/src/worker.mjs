import { InvalidInput, makeSlug, normalize, renderInvitation, requestId, slugPattern } from './invitations.mjs';
import { adminPage, createPage, missingPage } from './pages.mjs';

const htmlPolicy = "default-src 'none'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'; connect-src 'self'; frame-src 'self' about:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
const headers = {
  'cache-control': 'no-store',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-robots-tag': 'noindex, nofollow'
};
const tokenName = 'kr_studio';
const sessionAge = 8 * 60 * 60;
const encoder = new TextEncoder();

function json(data, status = 200, extra = {}) {
  return Response.json(data, { status, headers: { ...headers, ...extra } });
}

function html(body, status = 200) {
  return new Response(body, { status, headers: { ...headers, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': htmlPolicy } });
}

async function readJson(request, maxBytes) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json' || !request.body) {
    throw new InvalidInput('Envía los datos como JSON.');
  }
  const reader = request.body.getReader();
  let size = 0;
  let text = '';
  const decoder = new TextDecoder();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new InvalidInput('Los datos superan el tamaño permitido.');
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(text + decoder.decode());
  } catch {
    throw new InvalidInput('El JSON de la invitación no es válido.');
  }
}

function toHex(bytes) {
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

function keyFor(password) {
  return crypto.subtle.importKey('raw', encoder.encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function signature(key, value) {
  return crypto.subtle.sign('HMAC', await key, encoder.encode(value));
}

function checkSignature(key, bytes, value) {
  return crypto.subtle.verify('HMAC', key, bytes, encoder.encode(value));
}

function seconds() {
  return Math.floor(Date.now() / 1000);
}

function sessionCookie(url, value, age) {
  const secure = url.protocol === 'https:';
  return `${secure ? '__Host-' : ''}${tokenName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`;
}

async function hasSession(request, url, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const name = url.protocol === 'https:' ? `__Host-${tokenName}` : tokenName;
  const raw = request.headers.get('cookie')?.split(';').map(item => item.trim()).find(item => item.startsWith(`${name}=`));
  const token = /^(\d{10})\.([a-f0-9]{64})$/.exec(raw?.slice(name.length + 1) || '');
  if (!token || Number(token[1]) <= seconds() || Number(token[1]) > seconds() + sessionAge) return false;
  const bytes = Uint8Array.from(token[2].match(/../g), value => Number.parseInt(value, 16));
  return checkSignature(await keyFor(env.ADMIN_PASSWORD), bytes, `session:${token[1]}`);
}

async function rateAllowed(limiter, request) {
  const address = request.headers.get('CF-Connecting-IP') || 'local';
  return (await limiter.limit({ key: address })).success;
}

async function login(request, url, env) {
  if (!env.ADMIN_PASSWORD) return json({ error: 'El acceso privado todavía requiere configuración.' }, 503);
  if (!await rateAllowed(env.LOGIN_LIMIT, request)) return json({ error: 'Espera un minuto antes de volver a intentar.' }, 429);
  const { password } = await readJson(request, 1024) || {};
  if (typeof password !== 'string' || password.length > 256) return json({ error: 'Código de acceso incorrecto.' }, 401);
  const key = await keyFor(env.ADMIN_PASSWORD);
  const sample = await signature(key, 'kr-studio-login');
  if (!await checkSignature(await keyFor(password || ' '), sample, 'kr-studio-login')) {
    return json({ error: 'Código de acceso incorrecto.' }, 401);
  }
  const expiry = seconds() + sessionAge;
  const signed = toHex(await signature(key, `session:${expiry}`));
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(url, `${expiry}.${signed}`, sessionAge) });
}

function publicLink(url, slug) {
  return new URL(`/i/${slug}`, url).href;
}

async function publish(request, url, env, admin) {
  const id = requestId(request.headers.get('idempotency-key'));
  const invitation = normalize(await readJson(request, admin ? 400_000 : 25_000), admin);
  const payload = JSON.stringify(invitation);
  const fingerprint = toHex(await crypto.subtle.digest('SHA-256', encoder.encode(payload)));
  const slug = makeSlug(invitation);
  const created = await env.DB.prepare(`
    INSERT INTO invitations (slug, request_id, request_hash, payload) VALUES (?, ?, ?, ?)
    ON CONFLICT(request_id) DO NOTHING
    RETURNING slug
  `).bind(slug, id, fingerprint, payload).first();
  if (created) return json({ slug, published: true, url: publicLink(url, slug), revision: 1 }, 201);

  const existing = await env.DB.prepare('SELECT slug, request_hash, published FROM invitations WHERE request_id = ?').bind(id).first();
  if (existing?.request_hash !== fingerprint) return json({ error: 'La solicitud ya existe con datos diferentes.' }, 409);
  return json({ slug: existing.slug, published: Boolean(existing.published), url: existing.published ? publicLink(url, existing.slug) : null });
}

async function listInvitations(url, env) {
  const cursor = url.searchParams.get('antes');
  const columns = `slug, published, created_at, updated_at, json_extract(payload, '$.names') AS names, json_extract(payload, '$.template') AS template`;
  let query = env.DB.prepare(`SELECT ${columns} FROM invitations ORDER BY created_at DESC, slug DESC LIMIT 31`);
  if (cursor) {
    if (!slugPattern.test(cursor)) throw new InvalidInput('La página solicitada no es válida.');
    query = env.DB.prepare(`SELECT ${columns} FROM invitations WHERE (created_at, slug) <
      (SELECT created_at, slug FROM invitations WHERE slug = ?) ORDER BY created_at DESC, slug DESC LIMIT 31`).bind(cursor);
  }
  const { results } = await query.all();
  const next = results.length > 30 ? results[29].slug : null;
  return json({ items: results.slice(0, 30), next });
}

async function getInvitation(slug, env) {
  const row = await env.DB.prepare('SELECT payload, revision, published FROM invitations WHERE slug = ?').bind(slug).first();
  return row && { ...row, slug, published: Boolean(row.published), invitation: JSON.parse(row.payload) };
}

async function updateInvitation(request, url, slug, env) {
  const data = await readJson(request, 400_000);
  if (!Number.isInteger(data?.revision) || data.revision < 1 || typeof data.published !== 'boolean') {
    throw new InvalidInput('Falta la versión o el estado de la invitación.');
  }
  const invitation = normalize(data.invitation, true);
  const updated = await env.DB.prepare(`UPDATE invitations SET payload = ?, published = ?, revision = revision + 1,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE slug = ? AND revision = ? RETURNING revision`)
    .bind(JSON.stringify(invitation), Number(data.published), slug, data.revision).first();
  if (!updated) return json({ error: 'La invitación cambió en otra sesión. Vuelve a abrirla antes de guardar.' }, 409);
  return json({ slug, revision: updated.revision, published: data.published, url: data.published ? publicLink(url, slug) : null });
}

async function api(request, url, env) {
  const { pathname } = url;
  const method = request.method;
  const origin = request.headers.get('origin');
  if (method !== 'GET' && origin && origin !== url.origin) return json({ error: 'Origen no permitido.' }, 403);
  if (pathname === '/api/invitaciones' && method === 'POST') {
    if (!await rateAllowed(env.PUBLISH_LIMIT, request)) return json({ error: 'Espera un momento antes de generar otra invitación.' }, 429);
    return publish(request, url, env, false);
  }
  if (!pathname.startsWith('/api/admin/')) return json({ error: 'Ruta no encontrada.' }, 404);
  if (method === 'POST' && pathname === '/api/admin/login') return login(request, url, env);
  if (!await hasSession(request, url, env)) return json({ error: 'Inicia sesión para usar el editor.' }, 401);
  if (method === 'POST' && pathname === '/api/admin/logout') {
    return json({ ok: true }, 200, { 'set-cookie': sessionCookie(url, '', 0) });
  }
  if (method === 'POST' && pathname === '/api/admin/preview') {
    const invitation = normalize(await readJson(request, 400_000), true, true);
    return html(renderInvitation(invitation));
  }
  if (pathname === '/api/admin/invitaciones') {
    if (method === 'GET') return listInvitations(url, env);
    if (method === 'POST') return publish(request, url, env, true);
  }
  const slug = pathname.slice('/api/admin/invitaciones/'.length);
  if (pathname.startsWith('/api/admin/invitaciones/') && slug.length <= 72 && slugPattern.test(slug)) {
    if (method === 'GET') {
      const row = await getInvitation(slug, env);
      if (row) return json({ slug, revision: row.revision, published: row.published, invitation: row.invitation });
    }
    if (method === 'PUT') return updateInvitation(request, url, slug, env);
  }
  return json({ error: 'Ruta no encontrada.' }, 404);
}

async function route(request, env) {
  const url = new URL(request.url);
  const { pathname } = url;
  if (pathname.startsWith('/api/')) return api(request, url, env);
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'Método no permitido.' }, 405, { allow: 'GET, HEAD' });
  if (pathname === '/') return Response.redirect(new URL('/crear', url), 302);
  if (pathname === '/crear') return html(createPage(url.searchParams.get('plantilla')));
  if (pathname === '/admin') return html(adminPage(await hasSession(request, url, env)));
  if (pathname.startsWith('/i/')) {
    const slug = pathname.slice(3);
    if (slug.length <= 72 && slugPattern.test(slug)) {
      const row = await getInvitation(slug, env);
      if (row?.published) return html(renderInvitation(row.invitation));
    }
    return html(missingPage(), 404);
  }
  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env) {
    try {
      const response = await route(request, env);
      return request.method === 'HEAD' ? new Response(null, response) : response;
    } catch (error) {
      if (error instanceof InvalidInput) return json({ error: error.message }, 400);
      console.error('KR invitation request failed', error.name);
      return json({ error: 'Ocurrió un problema al procesar la solicitud. Intenta de nuevo.' }, 500);
    }
  }
};
