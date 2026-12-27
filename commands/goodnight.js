const fetch = require('node-fetch');
async function goodnightCommand(sock, chatId, message) {
  try {
    const shizokeys = 'shizo';
    const res = await fetch(`https://shizoapi.onrender.com/api/texts/lovenight?apikey=${shizokeys}`, {
      signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) {
      throw await res.text();
    }
    const json = await res.json();
    const goodnightMessage = json.result;

    // Send the goodnight message
    await sock.sendMessage(chatId, {
      text: goodnightMessage
    }, {
      quoted: message
    });
  } catch (error) {
    console.error('Error in goodnight command:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Failed to get goodnight message. Please try again later!'
    }, {
      quoted: message
    });
  }
}
module.exports = {
  goodnightCommand
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports.goodnightCommand;
  exp.command = 'goodnight';
  exp.aliases = ['gn', 'lovenight'];
  exp.category = 'general';
  exp.description = '.goodnight command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'goodnight';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
