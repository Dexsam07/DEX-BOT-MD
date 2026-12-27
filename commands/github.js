const moment = require('moment-timezone');
const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');
const settings = require('../settings');

// Helper for newsletter context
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

// Helper to get repository info (configurable)
function getRepoInfo() {
  // You can set these in settings.js if you want
  const owner = settings.githubOwner || 'Dexsam07';
  const repo = settings.githubRepo || 'DEX-BOT-MD';
  return {
    owner,
    repo,
    apiUrl: `https://api.github.com/repos/${owner}/${repo}`
  };
}
async function githubCommand(sock, chatId, message) {
  try {
    const {
      owner,
      repo,
      apiUrl
    } = getRepoInfo();
    const res = await fetch(apiUrl, {
      signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) {
      throw new Error(`GitHub API returned ${res.status}`);
    }
    const json = await res.json();

    // Format the stats
    const txt = `╔══════════════════════════════════╗
║      📦 *GITHUB REPOSITORY* 📦     ║
╠══════════════════════════════════╣
║ ✩ *Name*       : ${json.name}
║ ✩ *Owner*      : ${owner}
║ ✩ *Stars*      : ${json.stargazers_count} ⭐
║ ✩ *Forks*      : ${json.forks_count} 🍴
║ ✩ *Watchers*   : ${json.watchers_count} 👀
║ ✩ *Size*       : ${(json.size / 1024).toFixed(2)} MB
║ ✩ *Updated*    : ${moment(json.updated_at).format('DD/MM/YY - HH:mm:ss')}
║ ✩ *URL*        : ${json.html_url}
╚══════════════════════════════════╝
💥 *DEX SHAYAM TECH - Powering WhatsApp*`;

    // Image fallback: use default if bot_image.jpg doesn't exist
    const imgPath = path.join(__dirname, '../assets/bot_image.jpg');
    let imgBuffer;
    if (fs.existsSync(imgPath)) {
      imgBuffer = fs.readFileSync(imgPath);
    } else {
      // Fallback: use a default image from GitHub or any placeholder
      const defaultImg = 'https://i.imgur.com/2wzGhpF.jpeg';
      const imgRes = await fetch(defaultImg, {
        signal: AbortSignal.timeout(30000)
      });
      imgBuffer = await imgRes.buffer();
    }
    await sock.sendMessage(chatId, {
      image: imgBuffer,
      caption: txt,
      contextInfo: getNewsletterInfo()
    }, {
      quoted: message
    });
  } catch (error) {
    console.error('GitHub command error:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Repository info fetch karne mein problem hui. Check internet ya repo sahi hai?',
      contextInfo: getNewsletterInfo()
    }, {
      quoted: message
    });
  }
}
module.exports = githubCommand;

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'github';
  exp.aliases = ['git', 'sc', 'script', 'repo'];
  exp.category = 'general';
  exp.description = '.github command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'github';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
