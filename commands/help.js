const settings = require('../settings');
const fs = require('fs');
const path = require('path');

// DEX-BOT-MD premium menu — commands registry se auto-generate hota hai,
// isliye menu ka count hamesha asal registered commands ke barabar rehta hai.
function generateHelpMessage() {
  const commandHandler = require('../lib/commandHandler');
  if (commandHandler.commands.size === 0) {
    try { commandHandler.loadCommands(); } catch (e) { /* registry khaali rahe to count 0 dikhega */ }
  }
  const prefix = (settings.prefixes && settings.prefixes[0]) || '.';
  const byCategory = new Map();
  for (const cmd of commandHandler.commands.values()) {
    const cat = (cmd.category || 'general').toLowerCase();
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat).push(cmd.command);
  }
  const total = commandHandler.commands.size;
  const catIcons = { general: '🌸', admin: '👑', owner: '💗', ai: '🤍', downloader: '📥', sticker: '🎀', games: '🎮', fun: '💕', music: '🎵', tools: '🛠️', misc: '🖤' };

  let message = '';
  message += '╔══════════════════════════════════════╗\n';
  message += '║        🤖  DEX-BOT-MD  🤖            ║\n';
  message += '║        DEX SHYAM TECH                ║\n';
  message += '╠══════════════════════════════════════╣\n';
  message += `║  Version  ✦  ${settings.version || '5.1.0'}\n`;
  message += `║  Owner    ✦  ${settings.botOwner || 'Dex Shyam Chaudhari'}\n`;
  message += `║  Commands ✦  ${total}\n`;
  message += `║  Prefix   ✦  ${prefix}\n`;
  message += '╚══════════════════════════════════════╝\n';

  for (const cat of [...byCategory.keys()].sort()) {
    const cmds = byCategory.get(cat).sort();
    message += `\n┌─ ${catIcons[cat] || '✦'} *${cat.toUpperCase()}* (${cmds.length})\n`;
    for (const c of cmds) message += `│  ♡  ${prefix}${c}\n`;
    message += '└──────────────────────────────\n';
  }
  message += '\n╔══════════════════════════════════════╗\n';
  message += '║   Join our channel for updates!      ║\n';
  message += '║   DEX SHYAM TECH                     ║\n';
  message += `║   Total Commands : ${total}\n`;
  message += '╚══════════════════════════════════════╝';
  return message;
}

async function helpCommand(sock, chatId, message) {
  const helpMessage = generateHelpMessage();
  const contextInfo = {
    forwardingScore: 1,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: '120363406449026172@newsletter',
      newsletterName: 'DEX SHYAM TECH',
      serverMessageId: -1
    }
  };
  try {
    const imagePath = path.join(__dirname, '../assets/bot_image.jpg');
    if (fs.existsSync(imagePath)) {
      await sock.sendMessage(chatId, {
        image: fs.readFileSync(imagePath),
        caption: helpMessage,
        contextInfo
      }, { quoted: message });
    } else {
      await sock.sendMessage(chatId, { text: helpMessage, contextInfo }, { quoted: message });
    }
  } catch (error) {
    console.error('Error in help command:', error);
    await sock.sendMessage(chatId, { text: helpMessage }, { quoted: message });
  }
}

module.exports = helpCommand;

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'help';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.help command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    return fn(sock, chatId, message);
  };
})();
