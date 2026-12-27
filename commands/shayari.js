const fetch = require('node-fetch');
async function shayariCommand(sock, chatId, message) {
  try {
    const response = await fetch('https://shizoapi.onrender.com/api/texts/shayari?apikey=shizo', {
      signal: AbortSignal.timeout(30000)
    });
    const data = await response.json();
    if (!data || !data.result) {
      throw new Error('Invalid response from API');
    }
    const buttons = [{
      buttonId: '.shayari',
      buttonText: {
        displayText: 'Shayari 🪄'
      },
      type: 1
    }, {
      buttonId: '.roseday',
      buttonText: {
        displayText: '🌹 RoseDay'
      },
      type: 1
    }];
    await sock.sendMessage(chatId, {
      text: data.result,
      buttons: buttons,
      headerType: 1
    }, {
      quoted: message
    });
  } catch (error) {
    console.error('Error in shayari command:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Failed to fetch shayari. Please try again later.'
    }, {
      quoted: message
    });
  }
}
module.exports = {
  shayariCommand
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports.shayariCommand;
  exp.command = 'shayari';
  exp.aliases = ['shayri'];
  exp.category = 'general';
  exp.description = '.shayari command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'shayari';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
