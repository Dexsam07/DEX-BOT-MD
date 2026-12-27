const settings = require('../settings');
const os = require('os');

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

function formatUptime(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return [d && `${d}d`, h && `${h}h`, m && `${m}m`, `${s}s`].filter(Boolean).join(' ');
}

function formatMemory(bytes) {
  const mb = bytes / (1024 * 1024);
  return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(2)} MB`;
}

async function aliveCommand(sock, chatId, message) {
  try {
    const totalMem = os.totalmem();
    const usedMem = totalMem - os.freemem();
    const aliveText = `
╔══════════════════════════════════════╗
║        🤖  DEX-BOT-MD  🤖            ║
║        DEX SHYAM TECH                ║
╠══════════════════════════════════════╣
║  📌 Version   : ${settings.version || '5.1.0'}
║  📡 Status    : 🟢 Online & Ready
║  ⏱️ Uptime    : ${formatUptime(process.uptime())}
║  💾 RAM       : ${formatMemory(usedMem)} / ${formatMemory(totalMem)} (${((usedMem / totalMem) * 100).toFixed(1)}%)
║  🖥️ Platform  : ${os.platform()} ${os.release()}
║  🧠 CPU Cores : ${os.cpus().length}
║  👨‍💻 Developer : Dex Shyam Chaudhari
╠══════════════════════════════════════╣
║  ✨ Group Management • Antilink
║  ✨ AI Chat • Downloader • Sticker
║  ✨ Fun & Games • Aur bahut kuch
╚══════════════════════════════════════╝

🚀 *Type .menu to see all commands!* 🚀`.trim();
    await sock.sendMessage(chatId, { text: aliveText, contextInfo: getNewsletterInfo() }, { quoted: message });
  } catch (error) {
    console.error('Error in alive command:', error);
    await sock.sendMessage(chatId, {
      text: '🔥 DEX-BOT-MD is alive and running!',
      contextInfo: getNewsletterInfo()
    }, { quoted: message });
  }
}

module.exports = aliveCommand;

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'alive';
  exp.aliases = ['bot'];
  exp.category = 'general';
  exp.description = '.alive command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    return fn(sock, chatId, message);
  };
})();
