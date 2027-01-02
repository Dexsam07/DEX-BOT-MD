const axios = require('axios');
module.exports = async function (sock, chatId) {
  try {
    const apiKey = process.env.NEWS_API_KEY || '';
    if (!apiKey) {
      await sock.sendMessage(chatId, { text: '❌ News ke liye NEWS_API_KEY env set karo.' });
      return;
    }
    const response = await axios.get(`https://newsapi.org/v2/top-headlines?country=us&apiKey=${apiKey}`, {
      timeout: 30000
    });
    const articles = response.data.articles.slice(0, 5); // Get top 5 articles
    let newsMessage = '📰 *Latest News*:\n\n';
    articles.forEach((article, index) => {
      newsMessage += `${index + 1}. *${article.title}*\n${article.description}\n\n`;
    });
    await sock.sendMessage(chatId, {
      text: newsMessage
    });
  } catch (error) {
    console.error('Error fetching news:', error);
    await sock.sendMessage(chatId, {
      text: 'Sorry, I could not fetch news right now.'
    });
  }
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'news';
  exp.aliases = [];
  exp.category = 'general';
  exp.description = '.news command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'news';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
