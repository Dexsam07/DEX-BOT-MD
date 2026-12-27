const fetch = require('node-fetch');
async function stupidCommand(sock, chatId, quotedMsg, mentionedJid, sender, args) {
  try {
    // Determine the target user
    let who = quotedMsg ? quotedMsg.sender : mentionedJid && mentionedJid[0] ? mentionedJid[0] : sender;

    // Get the text for the stupid card (default to "im+stupid" if not provided)
    let text = args && args.length > 0 ? args.join(' ') : 'im+stupid';

    // Get the profile picture URL
    let avatarUrl;
    try {
      avatarUrl = await sock.profilePictureUrl(who, 'image');
    } catch (error) {
      console.error('Error fetching profile picture:', error);
      avatarUrl = 'https://telegra.ph/file/24fa902ead26340f3df2c.png'; // Default avatar
    }

    // Fetch the stupid card from the API
    const apiUrl = `https://some-random-api.com/canvas/misc/its-so-stupid?avatar=${encodeURIComponent(avatarUrl)}&dog=${encodeURIComponent(text)}`;
    const response = await fetch(apiUrl, {
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`);
    }

    // Get the image buffer
    const imageBuffer = await response.buffer();

    // Send the image with caption
    await sock.sendMessage(chatId, {
      image: imageBuffer,
      caption: `*@${who.split('@')[0]}*`,
      mentions: [who]
    });
  } catch (error) {
    console.error('Error in stupid command:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Sorry, I couldn\'t generate the stupid card. Please try again later!'
    });
  }
}
module.exports = {
  stupidCommand
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports.stupidCommand;
  exp.command = 'stupid';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.stupid command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'stupid';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, quoted, mentioned[0], senderId, args);
  };
})();
