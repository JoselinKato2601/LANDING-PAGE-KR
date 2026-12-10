import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { randomBytes } from 'node:crypto';
import worker from '../src/worker.mjs';
import { localAssets, localRateLimit, openLocalDatabase } from './local-runtime.mjs';

const local = new URL('../.local/', import.meta.url);
const keyFile = new URL('codigo-editor-local.txt', local);
await mkdir(local, { recursive: true });
try {
  await writeFile(keyFile, `${randomBytes(24).toString('base64url')}\n`, { flag: 'wx', mode: 0o600 });
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
}
const env = {
  DB: await openLocalDatabase(fileURLToPath(new URL('invitaciones.sqlite', local))),
  ADMIN_PASSWORD: (await readFile(keyFile, 'utf8')).trim(),
  PUBLISH_LIMIT: localRateLimit(8), LOGIN_LIMIT: localRateLimit(5), ASSETS: localAssets
};
const port = Number(process.env.KR_LOCAL_PORT || 8787);
const origin = `http://127.0.0.1:${port}`;

const server = createServer(async (incoming, outgoing) => {
  try {
    if (incoming.headers.host !== `127.0.0.1:${port}` && incoming.headers.host !== `localhost:${port}`) {
      outgoing.writeHead(400).end();
      return;
    }
    const options = { method: incoming.method, headers: incoming.headers };
    if (incoming.method !== 'GET' && incoming.method !== 'HEAD') {
      options.body = Readable.toWeb(incoming);
      options.duplex = 'half';
    }
    const response = await worker.fetch(new Request(`http://${incoming.headers.host}${incoming.url}`, options), env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(outgoing);
    else outgoing.end();
  } catch (error) {
    console.error(error.name);
    if (!outgoing.headersSent) outgoing.writeHead(500);
    outgoing.end();
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Formulario ${origin}/crear\nEditor ${origin}/admin\nCódigo local ${fileURLToPath(keyFile)}`);
});
