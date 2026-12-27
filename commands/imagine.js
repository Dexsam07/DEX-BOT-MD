const axios = require('axios');
const {
  fetchBuffer
} = require('../lib/myfunc');
async function imagineCommand(sock, chatId, message) {
  try {
    // Get the prompt from the message
    const prompt = message.message?.conversation?.trim() || message.message?.extendedTextMessage?.text?.trim() || '';

    // Remove the command prefix and trim
    const imagePrompt = prompt.slice(8).trim();
    if (!imagePrompt) {
      await sock.sendMessage(chatId, {
        text: 'Please provide a prompt for the image generation.\nExample: .imagine a beautiful sunset over mountains'
      }, {
        quoted: message
      });
      return;
    }

    // Send processing message
    await sock.sendMessage(chatId, {
      text: '🎨 Generating your image... Please wait.'
    }, {
      quoted: message
    });

    // Enhance the prompt with quality keywords
    const enhancedPrompt = enhancePrompt(imagePrompt);

    // Make API request
    const response = await axios.get(`https://shizoapi.onrender.com/api/ai/imagine?apikey=shizo&query=${encodeURIComponent(enhancedPrompt)}`, {
      responseType: 'arraybuffer',
      timeout: 30000
    });

    // Convert response to buffer
    const imageBuffer = Buffer.from(response.data);

    // Send the generated image
    await sock.sendMessage(chatId, {
      image: imageBuffer,
      caption: `🎨 Generated image for prompt: "${imagePrompt}"`
    }, {
      quoted: message
    });
  } catch (error) {
    console.error('Error in imagine command:', error);
    await sock.sendMessage(chatId, {
      text: '❌ Failed to generate image. Please try again later.'
    }, {
      quoted: message
    });
  }
}

// Function to enhance the prompt
function enhancePrompt(prompt) {
  // Quality enhancing keywords
  const qualityEnhancers = ['high quality', 'detailed', 'masterpiece', 'best quality', 'ultra realistic', '4k', 'highly detailed', 'professional photography', 'cinematic lighting', 'sharp focus'];

  // Randomly select 3-4 enhancers
  const numEnhancers = Math.floor(Math.random() * 2) + 3; // Random number between 3-4
  const selectedEnhancers = qualityEnhancers.sort(() => Math.random() - 0.5).slice(0, numEnhancers);

  // Combine original prompt with enhancers
  return `${prompt}, ${selectedEnhancers.join(', ')}`;
}
module.exports = imagineCommand;

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'imagine';
  exp.aliases = ['flux', 'dalle', 'enhance', 'upscale'];
  exp.category = 'ai';
  exp.description = '.imagine command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'imagine';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
