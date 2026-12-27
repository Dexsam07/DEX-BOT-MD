const fetch = require('node-fetch');
module.exports = async function quoteCommand(sock, chatId, message) {
  try {
    const shizokeys = 'shizo';
    const res = await fetch(`https://shizoapi.onrender.com/api/texts/quotes?apikey=${shizokeys}`, {
      signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) {
      throw await res.text();
    }
    const json = await res.json();
    const quoteMessage = json.result;

    // Send the quote message
    await sock.sendMessage(chatId, {
      text: quoteMessage
    }, {
      quoted: message
    });
  } catch (error) {
    console.error('Error in quote command:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Failed to get quote. Please try again later!'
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
  exp.command = 'quote';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.quote command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'quote';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
