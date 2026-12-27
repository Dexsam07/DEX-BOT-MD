const fetch = require('node-fetch');
const BASE = 'https://api.shizo.top/pies';
const VALID_COUNTRIES = ['india', 'malaysia', 'thailand', 'china', 'indonesia', 'japan', 'korea', 'vietnam'];
async function fetchPiesImageBuffer(country) {
  const url = `${BASE}/${country}?apikey=shizo`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(30000)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('image')) throw new Error('API did not return an image');
  return res.buffer();
}
async function piesCommand(sock, chatId, message, args) {
  const sub = (args && args[0] ? args[0] : '').toLowerCase();
  if (!sub) {
    await sock.sendMessage(chatId, {
      text: `Usage: .pies <country>\nCountries: ${VALID_COUNTRIES.join(', ')}`
    }, {
      quoted: message
    });
    return;
  }
  if (!VALID_COUNTRIES.includes(sub)) {
    await sock.sendMessage(chatId, {
      text: `❌ Unsupported country: ${sub}. Try one of: ${VALID_COUNTRIES.join(', ')}`
    }, {
      quoted: message
    });
    return;
  }
  try {
    const imageBuffer = await fetchPiesImageBuffer(sub);
    await sock.sendMessage(chatId, {
      image: imageBuffer,
      caption: `pies: ${sub}`
    }, {
      quoted: message
    });
  } catch (err) {
    console.error('Error in pies command:', err);
    await sock.sendMessage(chatId, {
      text: '❌ Failed to fetch image. Please try again.'
    }, {
      quoted: message
    });
  }
}
async function piesAlias(sock, chatId, message, country) {
  try {
    const imageBuffer = await fetchPiesImageBuffer(country);
    await sock.sendMessage(chatId, {
      image: imageBuffer,
      caption: `pies: ${country}`
    }, {
      quoted: message
    });
  } catch (err) {
    console.error(`Error in pies alias (${country}) command:`, err);
    await sock.sendMessage(chatId, {
      text: '❌ Failed to fetch image. Please try again.'
    }, {
      quoted: message
    });
  }
}
module.exports = {
  piesCommand,
  piesAlias,
  VALID_COUNTRIES
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports.piesCommand;
  exp.command = 'pies';
  exp.aliases = ['china', 'indonesia', 'japan', 'korea', 'india', 'malaysia', 'thailand', 'hijab'];
  exp.category = 'general';
  exp.description = '.pies command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'pies';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return ['pies'].includes(cmdName) ? fn(sock, chatId, message, args) : exp.piesAlias(sock, chatId, message, cmdName);
  };
})();
