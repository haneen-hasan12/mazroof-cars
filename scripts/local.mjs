// Runs the whole project on this computer with its own temporary PostgreSQL: no account, no setup.
// Every start loads fresh demo data, so one auction always closes 15 minutes after the start.
import { execSync, exec } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PG_PACKAGE = 'embedded-postgres@19.0.0-beta.20';
const DB_PORT = 55432;
const LOCK_PORT = 55431;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, '.local-db');
process.chdir(root);

// asks for a connection: on Windows, only trying to listen does not notice a program that listens on 127.0.0.1
const answers = (port, host) => new Promise((resolve) => {
  const c = connect({ port, host }).once('connect', () => { c.destroy(); resolve(true); }).once('error', () => resolve(false));
});
const isFree = async (port) => !(await answers(port, '127.0.0.1')) && !(await answers(port, '::1'));

// This port is held from the first moment until the window closes, so two starts can never share the database files.
const onlyOne = createServer();
const first = await new Promise((resolve) => {
  onlyOne.once('error', () => resolve(false)).listen(LOCK_PORT, '127.0.0.1', () => resolve(true));
});
if (!first || !(await isFree(DB_PORT))) {
  console.error('The project is already running in another window. Use that one, or close it and try again.');
  process.exit(1);
}

if (!existsSync(path.join(root, 'node_modules', 'embedded-postgres', 'dist'))) {   // checked on disk: Node remembers a failed import
  console.log('First run: downloading PostgreSQL (about 100 MB, one time only)...');
  execSync(`npm install --no-save --no-audit --no-fund --loglevel=error ${PG_PACKAGE}`, { stdio: 'inherit' });
}
const { default: EmbeddedPostgres } = await import('embedded-postgres');

console.log('Starting the database...');
rmSync(dataDir, { recursive: true, force: true });
const pg = new EmbeddedPostgres({ databaseDir: dataDir, user: 'postgres', password: 'local', port: DB_PORT, persistent: false,
  initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog() {}, onError() {} });
await pg.initialise();
await pg.start();
await pg.createDatabase('mazroof');

let port = 3000;
while (!(await isFree(port))) port += 1;
process.env.DATABASE_URL = `postgresql://postgres:local@localhost:${DB_PORT}/mazroof`;
process.env.PORT = String(port);
createRequire(import.meta.url)('../server.js');

const url = `http://localhost:${port}`;
for (let i = 0; i < 60; i += 1) {
  if (await fetch(`${url}/api/time`).then((r) => r.ok, () => false)) break;
  await new Promise((r) => setTimeout(r, 250));
}
console.log(`\n  Website:  ${url}\n  Admin:    ${url}/admin/login   (admin / admin123)\n  Bidders:  01000000001, 01000000002, 01000000003\n\n  Keep this window open. Close it to stop the website.\n`);
if (!process.env.NO_OPEN) exec(process.platform === 'win32' ? `start "" ${url}` : process.platform === 'darwin' ? `open ${url}` : `xdg-open ${url}`);
