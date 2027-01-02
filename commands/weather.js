const axios = require('axios');
module.exports = async function (sock, chatId, message, city) {
  try {
    const apiKey = process.env.OPENWEATHER_API_KEY || '';
    if (!apiKey) {
      await sock.sendMessage(chatId, { text: '❌ Weather ke liye OPENWEATHER_API_KEY env set karo.' }, { quoted: message });
      return;
    }
    const response = await axios.get(`https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`, {
      timeout: 30000
    });
    const weather = response.data;
    const weatherText = `Weather in ${weather.name}: ${weather.weather[0].description}. Temperature: ${weather.main.temp}°C.`;
    await sock.sendMessage(chatId, {
      text: weatherText
    }, {
      quoted: message
    });
  } catch (error) {
    console.error('Error fetching weather:', error);
    await sock.sendMessage(chatId, {
      text: 'Sorry, I could not fetch the weather right now.'
    }, {
      quoted: message
    });
  }
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'weather';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.weather command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'weather';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText);
  };
})();
