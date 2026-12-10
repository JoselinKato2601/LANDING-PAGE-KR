import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, readFile, unlink, rmdir, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const cli = join(project, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const configPath = join(project, 'wrangler.deploy.json');
const config = JSON.parse(await readFile(join(project, 'wrangler.jsonc'), 'utf8'));
const environment = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
if (environment.CLOUDFLARE_ACCOUNT_ID) config.account_id = environment.CLOUDFLARE_ACCOUNT_ID;

function wrangler(args, capture = false) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd: project, env: environment, encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit'
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Wrangler no pudo completar ${args.slice(0, 2).join(' ')}.`);
  return result.stdout;
}

let privateCode = environment.KR_EDITOR_PASSWORD;
if (privateCode && privateCode.length < 24) throw new Error('KR_EDITOR_PASSWORD debe tener al menos 24 caracteres.');
const codeDirectory = join(environment.LOCALAPPDATA || homedir(), 'KRInvitaciones');
const codePath = join(codeDirectory, 'codigo-editor-cloudflare.txt');
if (!privateCode) {
  await mkdir(codeDirectory, { recursive: true, mode: 0o700 });
  try {
    await writeFile(codePath, `${randomBytes(32).toString('base64url')}\n`, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  privateCode = (await readFile(codePath, 'utf8')).trim();
  if (privateCode.length < 24 || privateCode.length > 256) throw new Error('El código del editor de Cloudflare debe tener entre 24 y 256 caracteres.');
}
delete environment.KR_EDITOR_PASSWORD;

const binding = config.d1_databases[0];
function findDatabase() {
  const list = JSON.parse(wrangler(['d1', 'list', '--json'], true));
  return list.find(database => database.name === binding.database_name);
}
let database = findDatabase();
if (!database) {
  wrangler(['d1', 'create', binding.database_name, '--location', 'wnam', '--update-config=false']);
  database = findDatabase();
}
if (!database?.uuid) throw new Error('No se pudo confirmar el identificador de D1.');
binding.database_id = database.uuid;
await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`);
wrangler(['d1', 'migrations', 'apply', binding.binding, '--remote', '--config', configPath]);

const secretDirectory = await mkdtemp(join(tmpdir(), 'kr-deploy-'));
const secretFile = join(secretDirectory, 'secrets.json');
try {
  await writeFile(secretFile, JSON.stringify({ ADMIN_PASSWORD: privateCode }), { flag: 'wx', mode: 0o600 });
  wrangler(['deploy', '--config', configPath, '--secrets-file', secretFile, '--strict']);
  if (!process.env.KR_EDITOR_PASSWORD) console.log(`Código del editor guardado en ${codePath}`);
} finally {
  await unlink(secretFile).catch(error => { if (error.code !== 'ENOENT') throw error; });
  await rmdir(secretDirectory);
}
