const fetch = require('node-fetch');
async function truthCommand(sock, chatId, message) {
  try {
    const shizokeys = 'shizo';
    const res = await fetch(`https://shizoapi.onrender.com/api/texts/truth?apikey=${shizokeys}`, {
      signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) {
      throw await res.text();
    }
    const json = await res.json();
    const truthMessage = json.result;

    // Send the truth message
    await sock.sendMessage(chatId, {
      text: truthMessage
    }, {
      quoted: message
    });
  } catch (error) {
    console.error('Error in truth command:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Failed to get truth. Please try again later!'
    }, {
      quoted: message
    });
  }
}
module.exports = {
  truthCommand
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports.truthCommand;
  exp.command = 'truth';
  exp.aliases = [];
  exp.category = 'games';
  exp.description = '.truth command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'truth';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
