import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createConnection, createServer as createNetServer } from 'node:net';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parse } from 'dotenv';
import { MongoClient } from 'mongodb';
import { createServer } from 'vite';

const backend = fileURLToPath(new URL('../../', import.meta.url));
const root = fileURLToPath(new URL('../../../', import.meta.url));
const host = '127.0.0.1';
const mongoPort = 27027;
const localUri = `mongodb://${host}:${mongoPort}/parksmart`;
const home = process.platform === 'win32' ? join(homedir(), 'AppData', 'Local', 'ParkSmart') : join(homedir(), '.parksmart');
const envFile = join(backend, '.env');
let api, mongo, frontend, closing = false;

async function settings() {
  let source;
  try {
    source = await readFile(envFile, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    source = await readFile(join(backend, '.env.example'), 'utf8');
  }
  const values = parse(source);
  for (const [key, fallback] of Object.entries({MONGODB_URI:localUri, JWT_SECRET:randomBytes(48).toString('hex')})) {
    if (values[key]?.trim()) continue;
    if (process.env[key]) { values[key] = process.env[key]; continue; }
    const line = new RegExp('^' + key + '=[^\\r\\n]*', 'm');
    const value = key + '=' + fallback;
    source = line.test(source) ? source.replace(line, value) : source + '\n' + value + '\n';
    values[key] = fallback;
  }
  const current = await readFile(envFile, 'utf8').catch(() => null);
  if (current !== source) await writeFile(envFile, source, {mode: 0o600});
  return { ...values, ...process.env };
}

function isListening(port) {
  return new Promise(resolve => {
    const socket = createConnection({ host, port });
    socket.setTimeout(800);
    const done = value => { socket.destroy(); resolve(value); };
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
    socket.once('timeout', () => done(false));
  });
}

async function availablePort(preferred) {
  for (let port = preferred; port < preferred + 25; port++) {
    const available = await new Promise(resolve => {
      const server = createNetServer();
      server.once('error', () => resolve(false));
      server.listen(port, host, () => server.close(() => resolve(true)));
    });
    if (available) return port;
  }
  throw new Error('No hay puertos locales disponibles para ParkSmart.');
}

async function seedLocalAdmin(env) {
  if (!env.ADMIN_USERNAME || !env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    console.log('Cuenta administradora sin configurar. Completa ADMIN_USERNAME, ADMIN_EMAIL y ADMIN_PASSWORD en backend/.env.');
    return;
  }
  await new Promise((resolve, reject) => {
    const seed = spawn(process.execPath, ['src/scripts/seedAdmin.js'], {cwd:backend,env,stdio:'inherit',windowsHide:true});
    seed.once('error', reject);
    seed.once('exit', code => code === 0 ? resolve() : reject(new Error('No se pudo preparar la cuenta administradora local.')));
  });
}
async function seedLocalParking(env) {
  await new Promise((resolve, reject) => {
    const seed = spawn(process.execPath, ['src/scripts/seedParking.js'], {cwd:backend,env,stdio:'inherit',windowsHide:true});
    seed.once('error', reject);
    seed.once('exit', code => code === 0 ? resolve() : reject(new Error('No se pudo preparar el estacionamiento local de simulación.')));
  });
}
async function ready(port, child) {
  for (let i = 0; i < 150; i++) {
    if (child.exitCode !== null || child.signalCode) break;
    if (await isListening(port)) return;
    await delay(200);
  }
  throw new Error('El servicio no inició en el puerto ' + port + '. Revisa la configuración.');
}

async function stop(code = 0) {
  if (closing) return;
  closing = true;
  await frontend?.close();
  if (api?.exitCode === null) api.kill();
  if (mongo?.exitCode === null) {
    const client = new MongoClient(localUri, { serverSelectionTimeoutMS: 2000 });
    try {
      const info = await client.db('admin').command({ serverStatus: 1 });
      if (info.pid === mongo.pid) await client.db('admin').command({ shutdown: 1, timeoutSecs: 3 });
    } catch { /* MongoDB cierra la conexión al detenerse. */ }
    finally { await client.close(); }
  }
  process.exitCode = code;
}

process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());

async function start() {
  const env = await settings();
  const port = await availablePort(Number(env.PORT || 4000));
  env.PORT = String(port);
  const frontendPort = await availablePort(Number(env.VITE_PORT || 5173));
  const origins = String(env.FRONTEND_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
  origins.push(`http://${host}:${frontendPort}`);
  env.FRONTEND_ORIGINS = [...new Set(origins)].join(',');
  process.env.VITE_GRAPHQL_URL = `http://${host}:${port}/graphql`;
  if (env.MONGODB_URI === localUri) {
    const db = join(home, 'db');
    await mkdir(db, { recursive: true });
    if (!await isListening(mongoPort)) {
      // Solo se obtiene el ejecutable. mongod conserva sus archivos en el perfil del usuario.
      const { MongoBinary } = await import('mongodb-memory-server-core');
      const binary = await MongoBinary.getPath({version:'8.0.12', ...(process.platform === 'win32' && {downloadDir:join(homedir(),'.cache','mongodb-binaries')}), checkMD5:true});
      mongo = spawn(binary, ['--dbpath',db,'--bind_ip',host,'--port',String(mongoPort),'--logpath',join(home,'mongodb.log'),'--logappend'], {windowsHide:true,stdio:'inherit'});
      mongo.on('exit', () => { if (!closing) stop(1); });
      await ready(mongoPort,mongo);
    }
    const dbClient = new MongoClient(localUri, { serverSelectionTimeoutMS: 4000 });
    try {
      const args = await dbClient.db('admin').command({getCmdLineOpts:1});
      if (args.parsed.storage?.dbPath !== db) throw new Error('El puerto local de MongoDB corresponde a otra base.');
      await dbClient.db().command({ping:1});
    } finally { await dbClient.close(); }
    console.log('MongoDB persistente en',db);
    await seedLocalAdmin(env);
    await seedLocalParking(env);
  }
  api = spawn(process.execPath,['src/index.js'],{cwd:backend,env:{...env,PARKSMART_HOST:host},stdio:'inherit',windowsHide:true});
  api.on('exit', () => { if (!closing) stop(1); });
  await ready(port,api);
  if (await isListening(frontendPort)) {
    const html = await fetch(`http://${host}:${frontendPort}/`,{signal:AbortSignal.timeout(3000)}).then(r=>r.text());
    if (!html.includes('ParkSmart')) throw new Error('El puerto de la interfaz está ocupado por otra aplicación.');
    console.log(`ParkSmart ya está abierto en http://${host}:${frontendPort}/`);
  } else {
    frontend = await createServer({root,server:{host,port:frontendPort,strictPort:true,open:process.argv.includes('--open')}});
    await frontend.listen();
    frontend.printUrls();
  }
}
start().catch(async error => { console.error(error.message); await stop(1); });
