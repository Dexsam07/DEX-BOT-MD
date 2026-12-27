const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const https = require('https');
const settings = require('../settings');
const { isOwnerOnly } = require('../lib/isOwner');

// Safe updater (v5.1.0):
// - Sirf bot owner (sudo nahi). `.update` = sirf check, `.update confirm` = apply.
// - Git: origin verify + fast-forward only. reset --hard / clean kabhi nahi.
//   Working tree dirty ho to update rok deta hai, user data/settings/session safe.
// - ZIP: sirf fixed official repo URL (settings.updateZipUrl), user ka diya
//   URL kabhi nahi liya jata. https + size limit + timeout + zip-slip check,
//   .env/session/data/settings/config overwrite nahi hote, backup se rollback.

const OFFICIAL_REPO = 'Dexsam07/DEX-BOT-MD';
const MAX_ZIP_BYTES = 50 * 1024 * 1024;
const PRESERVE = ['node_modules', '.git', 'session', 'tmp', 'temp', 'data',
  'baileys_store.json', '.env', 'settings.js', 'config.js'];

function getNewsletterInfo() {
  return {
    forwardingScore: 1,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: '120363406449026172@newsletter',
      newsletterName: 'DEX SHYAM TECH',
      serverMessageId: -1
    }
  };
}

function run(file, args, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    execFile(file, args, { windowsHide: true, timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) return reject(new Error(String(stderr || stdout || err.message || '').trim()));
        resolve(String(stdout || ''));
      });
  });
}

async function gitInfo() {
  if (!fs.existsSync(path.join(process.cwd(), '.git'))) return null;
  const origin = (await run('git', ['remote', 'get-url', 'origin']).catch(() => '')).trim();
  if (!origin.includes(OFFICIAL_REPO)) {
    throw new Error('Git origin official repo se match nahi karta, update roka gaya.');
  }
  const head = (await run('git', ['rev-parse', 'HEAD'])).trim();
  await run('git', ['fetch', 'origin', 'main', '--prune']);
  const remote = (await run('git', ['rev-parse', 'origin/main'])).trim();
  const dirty = (await run('git', ['status', '--porcelain'])).trim();
  let commits = '';
  if (head !== remote) {
    commits = (await run('git', ['log', '--pretty=format:%h %s', `${head}..${remote}`]).catch(() => '')).trim();
  }
  return { head, remote, dirty, commits, upToDate: head === remote };
}

async function updateViaGit(info) {
  if (info.dirty) {
    throw new Error('Local files me badlav hain (settings/data). Pehle unka backup lo, phir update karo — main kuch delete nahi karunga.');
  }
  await run('git', ['merge', '--ff-only', 'origin/main']);
  await run(process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['install', '--ignore-scripts', '--no-audit', '--no-fund'], 300000);
}

function downloadFile(url, dest, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error('Bahut zyada redirects'));
    const u = new URL(url);
    if (u.protocol !== 'https:') return reject(new Error('Sirf https ZIP chalega'));
    const req = https.get(url, { headers: { 'User-Agent': 'DEX-BOT-MD-Updater/5.1' }, timeout: 60000 }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode)) {
        const loc = res.headers.location;
        res.resume();
        if (!loc) return reject(new Error(`HTTP ${res.statusCode} bina Location`));
        return downloadFile(new URL(loc, url).toString(), dest, redirects + 1).then(resolve, reject);
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error(`HTTP ${res.statusCode}`)); }
      let size = 0;
      const file = fs.createWriteStream(dest);
      res.on('data', chunk => {
        size += chunk.length;
        if (size > MAX_ZIP_BYTES) { req.destroy(); file.destroy(); reject(new Error('ZIP bahut bada hai')); }
      });
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
      file.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('Download timeout')));
    req.on('error', reject);
  });
}

async function extractZipSafe(zipPath, outDir) {
  // Pehle listing se zip-slip / absolute path check, phir bina shell ke extract.
  const listing = await run('unzip', ['-Z1', zipPath]).catch(() => null);
  if (listing === null) throw new Error('unzip tool nahi mila. Git mode use karo.');
  for (const name of listing.split('\n').map(s => s.trim()).filter(Boolean)) {
    if (name.startsWith('/') || name.split('/').includes('..')) {
      throw new Error('ZIP me khatarnak path mila, update roka gaya.');
    }
  }
  fs.mkdirSync(outDir, { recursive: true });
  await run('unzip', ['-o', zipPath, '-d', outDir]);
}

function copyWithBackup(src, dest, backupDir, relative = '', copied = []) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src)) {
    if (relative === '' && PRESERVE.includes(entry)) continue;
    const s = path.join(src, entry);
    const d = path.join(dest, entry);
    const rel = path.join(relative, entry);
    const stat = fs.lstatSync(s);
    if (stat.isSymbolicLink()) continue;
    if (stat.isDirectory()) {
      copyWithBackup(s, d, backupDir, rel, copied);
    } else {
      if (fs.existsSync(d)) {
        const b = path.join(backupDir, rel);
        fs.mkdirSync(path.dirname(b), { recursive: true });
        fs.copyFileSync(d, b);
      }
      fs.copyFileSync(s, d);
      copied.push(rel.replace(/\\/g, '/'));
    }
  }
  return copied;
}

function rollback(backupDir) {
  if (!fs.existsSync(backupDir)) return;
  const walk = (dir, rel = '') => {
    for (const entry of fs.readdirSync(dir)) {
      const s = path.join(dir, entry);
      const r = path.join(rel, entry);
      if (fs.lstatSync(s).isDirectory()) walk(s, r);
      else fs.copyFileSync(s, path.join(process.cwd(), r));
    }
  };
  walk(backupDir);
}

async function updateViaZip() {
  const zipUrl = String(settings.updateZipUrl || '').trim();
  if (!zipUrl.startsWith(`https://github.com/${OFFICIAL_REPO}/`)) {
    throw new Error('Official update URL set nahi hai.');
  }
  const tmpDir = path.join(process.cwd(), 'tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const zipPath = path.join(tmpDir, 'update.zip');
  const extractTo = path.join(tmpDir, 'update_extract');
  const backupDir = path.join(tmpDir, `backup-${Date.now()}`);
  await downloadFile(zipUrl, zipPath);
  fs.rmSync(extractTo, { recursive: true, force: true });
  await extractZipSafe(zipPath, extractTo);
  const entries = fs.readdirSync(extractTo);
  const srcRoot = entries.length === 1 && fs.lstatSync(path.join(extractTo, entries[0])).isDirectory()
    ? path.join(extractTo, entries[0]) : extractTo;
  try {
    const copied = copyWithBackup(srcRoot, process.cwd(), backupDir);
    return { copiedFiles: copied, backupDir };
  } catch (e) {
    rollback(backupDir);
    throw new Error(`Copy fail hua, purani files wapas rakh di gayi. (${e.message})`);
  } finally {
    fs.rmSync(extractTo, { recursive: true, force: true });
    fs.rmSync(zipPath, { force: true });
  }
}

async function updateCommand(sock, chatId, message, argText) {
  const senderId = message.key.participant || message.key.remoteJid;
  const reply = text => sock.sendMessage(chatId, { text, contextInfo: getNewsletterInfo() }, { quoted: message });

  if (!message.key.fromMe && !isOwnerOnly(senderId)) {
    return reply('❌ `.update` sirf bot owner ke liye hai (sudo ke liye nahi).');
  }
  // User ka diya URL kabhi nahi liya jata — sirf check / confirm samjha jata hai.
  const confirm = String(argText || '').trim().toLowerCase() === 'confirm'
    || /\bconfirm\b/i.test(String(message.message?.conversation || message.message?.extendedTextMessage?.text || ''));

  const lockPath = path.join(process.cwd(), 'tmp', 'update.lock');
  try {
    const info = await gitInfo().catch(e => { throw e; });
    if (info) {
      if (info.upToDate) return reply(`✅ Bot pehle se up to date hai (${info.head.slice(0, 7)}). Kuch change nahi kiya.`);
      if (!confirm) {
        return reply(`🔄 Naya update mila hai.\n\n${info.commits || '(commits list nahi mili)'}\n\nApply karne ke liye bhejo: \`.update confirm\`\nSettings, session aur data safe rahenge.`);
      }
      if (fs.existsSync(lockPath)) return reply('⏳ Ek update pehle se chal raha hai.');
      fs.mkdirSync(path.dirname(lockPath), { recursive: true });
      fs.writeFileSync(lockPath, String(Date.now()));
      try {
        await reply('🔄 Update lag raha hai, thoda wait karo…');
        await updateViaGit(info);
      } finally { fs.rmSync(lockPath, { force: true }); }
      return reply(`✅ Update ho gaya: ${info.head.slice(0, 7)} → ${info.remote.slice(0, 7)}\n⚠️ Naya code chalane ke liye bot restart karo.`);
    }
    // Git repo nahi hai — fixed official ZIP wala rasta.
    if (!confirm) {
      return reply('🔄 Official ZIP se update check: apply karne ke liye bhejo `.update confirm`\nSettings, session, data aur .env overwrite nahi honge.');
    }
    if (fs.existsSync(lockPath)) return reply('⏳ Ek update pehle se chal raha hai.');
    fs.mkdirSync(path.dirname(lockPath), { recursive: true });
    fs.writeFileSync(lockPath, String(Date.now()));
    try {
      await reply('🔄 Update lag raha hai, thoda wait karo…');
      const { copiedFiles } = await updateViaZip();
      return reply(`✅ ZIP update ho gaya (${copiedFiles.length} files).\n⚠️ Naya code chalane ke liye bot restart karo.`);
    } finally { fs.rmSync(lockPath, { force: true }); }
  } catch (err) {
    console.error('Update failed:', err);
    return reply(`❌ Update fail:\n${String(err.message || err)}`);
  }
}

module.exports = updateCommand;
module.exports.command = 'update';
module.exports.aliases = [];
module.exports.category = 'owner';
module.exports.description = 'Bot update check/apply (owner only, safe)';
module.exports.ownerOnly = true;
module.exports.handler = async (sock, message, args, context = {}) =>
  updateCommand(sock, context.chatId || message.key.remoteJid, message, (args || []).join(' '));
