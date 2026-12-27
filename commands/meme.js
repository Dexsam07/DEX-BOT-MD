const fetch = require('node-fetch');
async function memeCommand(sock, chatId, message) {
  try {
    const response = await fetch('https://shizoapi.onrender.com/api/memes/cheems?apikey=shizo', {
      signal: AbortSignal.timeout(30000)
    });

    // Check if response is an image
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('image')) {
      const imageBuffer = await response.buffer();
      const buttons = [{
        buttonId: '.meme',
        buttonText: {
          displayText: '🎭 Another Meme'
        },
        type: 1
      }, {
        buttonId: '.joke',
        buttonText: {
          displayText: '😄 Joke'
        },
        type: 1
      }];
      await sock.sendMessage(chatId, {
        image: imageBuffer,
        caption: "> Here's your cheems meme! 🐕",
        buttons: buttons,
        headerType: 1
      }, {
        quoted: message
      });
    } else {
      throw new Error('Invalid response type from API');
    }
  } catch (error) {
    console.error('Error in meme command:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Failed to fetch meme. Please try again later.'
    }, {
      quoted: message
    });
  }
}
module.exports = memeCommand;

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'meme';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.meme command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'meme';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
