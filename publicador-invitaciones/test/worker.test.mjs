import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.mjs';
import { localAssets, localRateLimit, openLocalDatabase } from '../scripts/local-runtime.mjs';

const origin = 'https://invitaciones.example';
const password = 'solo-un-codigo-para-la-prueba-local';

async function fixture(t) {
  const database = await openLocalDatabase();
  t.after(() => database.close());
  const env = { DB: database, ADMIN_PASSWORD: password, ASSETS: localAssets, LOGIN_LIMIT: localRateLimit(5), PUBLISH_LIMIT: localRateLimit(8) };
  return async (url, { method = 'GET', payload, key, cookie, origin: requestOrigin } = {}) => {
    const headers = new Headers();
    if (cookie) headers.set('cookie', cookie);
    if (key) headers.set('idempotency-key', key);
    if (requestOrigin) headers.set('origin', requestOrigin);
    if (payload) headers.set('content-type', 'application/json');
    return worker.fetch(new Request(new URL(url, origin), { method, headers, body: payload && JSON.stringify(payload) }), env);
  };
}

async function login(request) {
  const response = await request('/api/admin/login', { method: 'POST', payload: { password } });
  assert.equal(response.status, 200);
  const setCookie = response.headers.get('set-cookie');
  assert.match(setCookie, /__Host-kr_studio=.*HttpOnly; SameSite=Strict.*Secure/);
  return setCookie.split(';')[0];
}

const invite = {
  template: 'boda-hacienda', names: 'Óscar y Luisa <script>alert(1)</script>', date: '2027-06-12', time: '18:30',
  address: 'Jardín de prueba', reply: 'https://example.com/responder', email: 'privado@example.com', notes: 'nota interna de prueba'
};

test('publica enlaces únicos y una repetición de la solicitud conserva el mismo enlace', async t => {
  const request = await fixture(t);
  const page = await request('/crear?plantilla=boda-luna');
  assert.match(await page.text(), /value="boda-luna" selected/);
  const key = crypto.randomUUID();
  const payload = { ...invite, customCss: 'una regla que el cliente no puede insertar' };
  const first = await request('/api/invitaciones', { method: 'POST', payload, key });
  assert.equal(first.status, 201);
  const created = await first.json();
  const retry = await request('/api/invitaciones', { method: 'POST', payload, key });
  assert.equal(retry.status, 200);
  assert.equal((await retry.json()).url, created.url);
  const second = await request('/api/invitaciones', { method: 'POST', payload, key: crypto.randomUUID() });
  assert.notEqual((await second.json()).slug, created.slug);
  const pageResponse = await request(created.url);
  assert.equal(pageResponse.status, 200);
  assert.match(pageResponse.headers.get('x-robots-tag'), /noindex/);
  const html = await pageResponse.text();
  assert.match(html, /composition-arch/);
  assert.match(html, /Óscar y Luisa &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /12 de junio de 2027 · 18:30 h/);
  assert.match(html, /https:\/\/example\.com\/responder/);
  assert.doesNotMatch(html, /<script>|privado@example.com|nota interna|una regla|Elena y Mateo/);
  const catalogue = await request('/invitaciones.html');
  assert.match(await catalogue.text(), /href="\/crear" data-create-invitation/);
  assert.equal((await request('/kr-diseno-eventos.css')).status, 200);
});

test('valida datos y orígenes al recibir una solicitud', async t => {
  const request = await fixture(t);
  for (const payload of [{ ...invite, date: '2027-02-30' }, { ...invite, map: 'javascript:alert(1)' }, { ...invite, names: '   ' }]) {
    const response = await request('/api/invitaciones', { method: 'POST', key: crypto.randomUUID(), payload });
    assert.equal(response.status, 400);
  }
  const key = crypto.randomUUID();
  const denied = await request('/api/invitaciones', { method: 'POST', key, payload: invite, origin: 'https://otro.example' });
  assert.equal(denied.status, 403);
  assert.equal((await request('/api/invitaciones', { method: 'POST', key, payload: invite })).status, 201);
  assert.equal((await request('/api/invitaciones', { method: 'POST', key, payload: { ...invite, names: 'Otra invitación' } })).status, 409);
});

test('el editor requiere sesión, previsualiza, guarda cambios y retira o republica el mismo enlace', async t => {
  const request = await fixture(t);
  assert.equal((await request('/api/admin/invitaciones')).status, 401);
  assert.match(await (await request('/admin')).text(), /Código de acceso/);
  assert.equal((await request('/api/admin/login', { method: 'POST', payload: { password: 'incorrecto' } })).status, 401);
  const cookie = await login(request);
  assert.match(await (await request('/admin', { cookie })).text(), /Editor de invitaciones/);

  const custom = { ...invite, names: 'Diana y Miguel', colors: ['#ffffff', '#333333', '#444444', '#dddddd', '#222222'], customCss: '.event-date { font-size: 20px; }' };
  const preview = await request('/api/admin/preview', { method: 'POST', payload: custom, cookie });
  assert.match(await preview.text(), /<style>\.event-date/);
  assert.equal((await request('/api/admin/preview', { method: 'POST', payload: { ...custom, customCss: '</style><script></script>' }, cookie })).status, 400);
  const created = await request('/api/admin/invitaciones', { method: 'POST', key: crypto.randomUUID(), payload: custom, cookie });
  assert.equal(created.status, 201);
  const { slug, url, revision } = await created.json();
  const endpoint = `/api/admin/invitaciones/${slug}`;
  const edit = await request(endpoint, { cookie });
  assert.equal((await edit.json()).invitation.notes, invite.notes);
  const all = await request('/api/admin/invitaciones', { cookie });
  assert.deepEqual((await all.json()).items.map(item => item.names), ['Diana y Miguel']);
  const removed = await request(endpoint, { method: 'PUT', cookie, payload: { revision, invitation: custom, published: false } });
  assert.equal((await removed.json()).revision, 2);
  assert.equal((await request(url)).status, 404);
  assert.equal((await request(endpoint, { method: 'PUT', cookie, payload: { revision, invitation: custom, published: true } })).status, 409);
  const republished = await request(endpoint, { method: 'PUT', cookie, payload: { revision: 2, invitation: { ...custom, names: 'Diana y Miguel · Versión final' }, published: true } });
  assert.equal((await republished.json()).url, url);
  assert.match(await (await request(url)).text(), /Versión final/);
});
