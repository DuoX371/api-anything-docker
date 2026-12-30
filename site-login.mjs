#!/usr/bin/env node
// site-login <site> [cookie names...]: asks for a site's login cookies and gives them to api-anything.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const HELP = `Usage: site-login <site> [cookie names...]

Gives a site your login, for when its answers say "class":"auth".

1. On your own computer, open a private browser window and sign in to the site.
2. Press F12 and open Application > Cookies (Storage > Cookies in Firefox).
3. Here, run:  site-login facebook-marketplace
   For a site that doesn't list its cookies, name them:  site-login <site> <cookie> <cookie>
4. Paste each value it asks for. "loggedIn":true means the login was saved.
5. Close the private window without logging out.

See saved logins:  api-anything sessions
Remove a login:    api-anything logout <site>
Full guide:        https://github.com/DuoX371/api-anything-docker#log-in-to-a-site`;
const fail = message => { console.error(message); process.exit(1); };
const [site, ...named] = process.argv.slice(2);
if (['--help', '-h', 'help'].includes(site)) { console.log(HELP); process.exit(); }
if (!/^[a-z0-9][a-z0-9-]*$/.test(site ?? '')) fail(HELP);
if (!process.env.API_ANYTHING_KEY) fail('Nothing was saved: set API_ANYTHING_KEY to a long random text and restart the container first, so the login is kept encrypted.');

const home = process.env.API_ANYTHING_HOME || join(homedir(), '.api-anything');
const bundled = '/usr/local/lib/node_modules/api-anything/sites';
const file = [home + '/sites', bundled].map(dir => join(dir, `${site}.json`)).find(existsSync);
if (!file) fail(`No site called ${site} in this image.`);
const { baseUrl, loginCookies = [] } = JSON.parse(readFileSync(file, 'utf8'));
const names = named.length ? named : loginCookies;
if (!names.length) fail(`${site} doesn't say which cookies hold its login. Add their names: site-login ${site} <cookie> <cookie>`);

const domain = '.' + new URL(baseUrl).hostname.replace(/^www\./, '');
console.log(`Paste each cookie of ${domain.slice(1)} and press Enter. Nothing shows while you paste.`);
const echo = on => process.stdin.isTTY && spawnSync('stty', [on ? 'echo' : '-echo'], { stdio: 'inherit' });
process.on('exit', () => echo(true));
process.on('SIGINT', () => process.exit(130));
echo(false);
const lines = createInterface({ input: process.stdin, terminal: false })[Symbol.asyncIterator]();
const cookies = [];
for (const name of names) {
  process.stdout.write(`${name}: `);
  const value = ((await lines.next()).value ?? '').trim();
  console.log();
  if (!value) fail(`${name} was empty, so nothing was saved.`);
  cookies.push({ name, value, domain, path: '/', secure: true, httpOnly: true });
}

const dir = mkdtempSync(join(existsSync('/dev/shm') ? '/dev/shm' : tmpdir(), 'login-')); // in memory, so the plain values never reach the disk
try {
  writeFileSync(join(dir, 'cookies.json'), JSON.stringify(cookies), { mode: 0o600 });
  const { status } = spawnSync('api-anything', ['login', site, '--cookies', join(dir, 'cookies.json')], { stdio: ['ignore', 'inherit', 'inherit'] });
  process.exitCode = status ?? 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
process.exit();
