const fetch = require('node-fetch');
async function rosedayCommand(sock, chatId, message) {
  try {
    const res = await fetch(`https://api.princetechn.com/api/fun/roseday?apikey=prince`, {
      signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) {
      throw await res.text();
    }
    const json = await res.json();
    const rosedayMessage = json.result;

    // Send the roseday message
    await sock.sendMessage(chatId, {
      text: rosedayMessage
    }, {
      quoted: message
    });
  } catch (error) {
    console.error('Error in roseday command:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Failed to get roseday quote. Please try again later!'
    }, {
      quoted: message
    });
  }
}
module.exports = {
  rosedayCommand
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports.rosedayCommand;
  exp.command = 'roseday';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.roseday command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'roseday';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
