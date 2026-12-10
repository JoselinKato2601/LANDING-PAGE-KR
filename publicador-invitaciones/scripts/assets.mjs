import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
await mkdir(dist, { recursive: true });

const shared = [
  'assets', 'eventos-datos.js', 'kr-estudio.css', 'kr-evento.js', 'kr-diseno-eventos.css',
  'kr-invitaciones.css', 'kr-invitaciones.js', 'kr-plantillas.css'
];
await Promise.all(shared.map(file => cp(new URL(file, root), new URL(file, dist), { recursive: true })));
await cp(new URL('../studio/', import.meta.url), new URL('studio/', dist), { recursive: true });

const catalogue = await readFile(new URL('invitaciones.html', root), 'utf8');
const linkedCatalogue = catalogue
  .replaceAll('<a href="index.html">Proyectos a medida</a>', '<a href="/crear">Crear invitación</a>')
  .replace(/href="[^"]+" data-create-invitation/, 'href="/crear" data-create-invitation')
  .replace('<a href="index.html" class="invite-text-link">Volver a Proyectos a medida</a>', '<a href="/crear" class="invite-text-link">Crear invitación</a>');
await writeFile(new URL('invitaciones.html', dist), linkedCatalogue);

const sample = await readFile(new URL('invitacion.html', root), 'utf8');
await writeFile(new URL('invitacion.html', dist), sample.replace('</body>', '  <script defer src="/studio/sample.js"></script>\n</body>'));
