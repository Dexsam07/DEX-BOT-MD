const axios = require('axios');
const settings = require('../settings'); // Assuming the API key is stored here

async function gifCommand(sock, chatId, query) {
  const apiKey = settings.giphyApiKey; // Replace with your Giphy API Key

  if (!query) {
    await sock.sendMessage(chatId, {
      text: 'Please provide a search term for the GIF.'
    });
    return;
  }
  try {
    const response = await axios.get(`https://api.giphy.com/v1/gifs/search`, {
      params: {
        api_key: apiKey,
        q: query,
        limit: 1,
        rating: 'g'
      },
      timeout: 30000
    });
    const gifUrl = response.data.data[0]?.images?.downsized_medium?.url;
    if (gifUrl) {
      await sock.sendMessage(chatId, {
        video: {
          url: gifUrl
        },
        caption: `Here is your GIF for "${query}"`
      });
    } else {
      await sock.sendMessage(chatId, {
        text: 'No GIFs found for your search term.'
      });
    }
  } catch (error) {
    console.error('Error fetching GIF:', error);
    await sock.sendMessage(chatId, {
      text: 'Failed to fetch GIF. Please try again later.'
    });
  }
}
module.exports = gifCommand;

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'gif';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.gif command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'gif';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, argsText);
  };
})();
