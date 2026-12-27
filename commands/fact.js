const axios = require('axios');
module.exports = async function (sock, chatId, message) {
  try {
    const response = await axios.get('https://uselessfacts.jsph.pl/random.json?language=en', {
      timeout: 30000
    });
    const fact = response.data.text;
    await sock.sendMessage(chatId, {
      text: fact
    }, {
      quoted: message
    });
  } catch (error) {
    console.error('Error fetching fact:', error);
    await sock.sendMessage(chatId, {
      text: 'Sorry, I could not fetch a fact right now.'
    }, {
      quoted: message
    });
  }
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'fact';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.fact command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'fact';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
