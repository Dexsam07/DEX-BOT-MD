const axios = require('axios');
const {
  channelInfo
} = require('../lib/messageConfig');
async function wastedCommand(sock, chatId, message) {
  let userToWaste;

  // Check for mentioned users
  if (message.message?.extendedTextMessage?.contextInfo?.mentionedJid?.length > 0) {
    userToWaste = message.message.extendedTextMessage.contextInfo.mentionedJid[0];
  }
  // Check for replied message
  else if (message.message?.extendedTextMessage?.contextInfo?.participant) {
    userToWaste = message.message.extendedTextMessage.contextInfo.participant;
  }
  if (!userToWaste) {
    await sock.sendMessage(chatId, {
      text: 'Please mention someone or reply to their message to waste them!',
      ...channelInfo
    }, {
      quoted: message
    });
    return;
  }
  try {
    // Get user's profile picture
    let profilePic;
    try {
      profilePic = await sock.profilePictureUrl(userToWaste, 'image');
    } catch {
      profilePic = 'https://i.imgur.com/2wzGhpF.jpeg'; // Default image if no profile pic
    }

    // Get the wasted effect image
    const wastedResponse = await axios.get(`https://some-random-api.com/canvas/overlay/wasted?avatar=${encodeURIComponent(profilePic)}`, {
      responseType: 'arraybuffer',
      timeout: 30000
    });

    // Send the wasted image
    await sock.sendMessage(chatId, {
      image: Buffer.from(wastedResponse.data),
      caption: `⚰️ *Wasted* : ${userToWaste.split('@')[0]} 💀\n\nRest in pieces!`,
      mentions: [userToWaste],
      ...channelInfo
    });
  } catch (error) {
    console.error('Error in wasted command:', error);
    await sock.sendMessage(chatId, {
      text: 'Failed to create wasted image! Try again later.',
      ...channelInfo
    }, {
      quoted: message
    });
  }
}
module.exports = wastedCommand;

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'wasted';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.wasted command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'wasted';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
