const fetch = require('node-fetch');
async function handleSsCommand(sock, chatId, message, match) {
  if (!match) {
    await sock.sendMessage(chatId, {
      text: `*SCREENSHOT TOOL*\n\n*.ss <url>*\n*.ssweb <url>*\n*.screenshot <url>*\n\nTake a screenshot of any website\n\nExample:\n.ss https://google.com\n.ssweb https://google.com\n.screenshot https://google.com`,
      quoted: message
    });
    return;
  }
  try {
    // Show typing indicator
    await sock.presenceSubscribe(chatId);
    await sock.sendPresenceUpdate('composing', chatId);

    // Extract URL from command
    const url = match.trim();

    // Validate URL
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return sock.sendMessage(chatId, {
        text: '❌ Please provide a valid URL starting with http:// or https://',
        quoted: message
      });
    }

    // Call the API
    const apiUrl = `https://api.siputzx.my.id/api/tools/ssweb?url=${encodeURIComponent(url)}&theme=light&device=desktop`;
    const response = await fetch(apiUrl, {
      headers: {
        'accept': '*/*'
      },
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`);
    }

    // Get the image buffer
    const imageBuffer = await response.buffer();

    // Send the screenshot
    await sock.sendMessage(chatId, {
      image: imageBuffer
    }, {
      quoted: message
    });
  } catch (error) {
    console.error('❌ Error in ss command:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Failed to take screenshot. Please try again in a few minutes.\n\nPossible reasons:\n• Invalid URL\n• Website is blocking screenshots\n• Website is down\n• API service is temporarily unavailable',
      quoted: message
    });
  }
}
module.exports = {
  handleSsCommand
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports.handleSsCommand;
  exp.command = 'ss';
  exp.aliases = ['screenshot', 'ssweb'];
  exp.category = 'general';
  exp.description = '.ss command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'ss';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText);
  };
})();
