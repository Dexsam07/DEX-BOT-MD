const fetch = require('node-fetch');
async function simpCommand(sock, chatId, quotedMsg, mentionedJid, sender) {
  try {
    // Determine the target user
    let who = quotedMsg ? quotedMsg.sender : mentionedJid && mentionedJid[0] ? mentionedJid[0] : sender;

    // Get the profile picture URL
    let avatarUrl;
    try {
      avatarUrl = await sock.profilePictureUrl(who, 'image');
    } catch (error) {
      console.error('Error fetching profile picture:', error);
      avatarUrl = 'https://telegra.ph/file/24fa902ead26340f3df2c.png'; // Default avatar
    }

    // Fetch the simp card from the API
    const apiUrl = `https://some-random-api.com/canvas/misc/simpcard?avatar=${encodeURIComponent(avatarUrl)}`;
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
      caption: '*your religion is simping*',
      contextInfo: {
        forwardingScore: 1,
        isForwarded: true,
        forwardedNewsletterMessageInfo: {
          newsletterJid: '120363406449026172@newsletter',
          newsletterName: 'DEX SHYAM TECH',
          serverMessageId: -1
        }
      }
    });
  } catch (error) {
    console.error('Error in simp command:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Sorry, I couldn\'t generate the simp card. Please try again later!',
      contextInfo: {
        forwardingScore: 1,
        isForwarded: true,
        forwardedNewsletterMessageInfo: {
          newsletterJid: '120363406449026172@newsletter',
          newsletterName: 'DEX SHYAM TECH',
          serverMessageId: -1
        }
      }
    });
  }
}
module.exports = {
  simpCommand
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports.simpCommand;
  exp.command = 'simp';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.simp command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'simp';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, quoted, mentioned[0], senderId);
  };
})();
