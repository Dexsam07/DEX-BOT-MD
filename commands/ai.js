const axios = require('axios');
const fetch = require('node-fetch');
async function aiCommand(sock, chatId, message) {
  try {
    const text = message.message?.conversation || message.message?.extendedTextMessage?.text;
    if (!text) {
      return await sock.sendMessage(chatId, {
        text: "Please provide a question after .gpt or .gemini\n\nExample: .gpt write a basic html code"
      }, {
        quoted: message
      });
    }

    // Get the command and query
    const parts = text.split(' ');
    const command = parts[0].toLowerCase();
    const query = parts.slice(1).join(' ').trim();
    if (!query) {
      return await sock.sendMessage(chatId, {
        text: "Please provide a question after .gpt or .gemini"
      }, {
        quoted: message
      });
    }
    try {
      // Show processing message
      await sock.sendMessage(chatId, {
        react: {
          text: '🤖',
          key: message.key
        }
      });
      if (command === '.gpt') {
        // Call the GPT API
        const response = await axios.get(`https://zellapi.autos/ai/chatbot?text=${encodeURIComponent(query)}`, {
          timeout: 30000
        });
        if (response.data && response.data.status && response.data.result) {
          const answer = response.data.result;
          await sock.sendMessage(chatId, {
            text: answer
          }, {
            quoted: message
          });
        } else {
          throw new Error('Invalid response from API');
        }
      } else if (command === '.gemini') {
        const apis = [`https://vapis.my.id/api/gemini?q=${encodeURIComponent(query)}`, `https://api.siputzx.my.id/api/ai/gemini-pro?content=${encodeURIComponent(query)}`, `https://api.ryzendesu.vip/api/ai/gemini?text=${encodeURIComponent(query)}`, `https://zellapi.autos/ai/chatbot?text=${encodeURIComponent(query)}`, `https://api.giftedtech.my.id/api/ai/geminiai?apikey=gifted&q=${encodeURIComponent(query)}`, `https://api.giftedtech.my.id/api/ai/geminiaipro?apikey=gifted&q=${encodeURIComponent(query)}`];
        for (const api of apis) {
          try {
            const response = await fetch(api, {
              signal: AbortSignal.timeout(30000)
            });
            const data = await response.json();
            if (data.message || data.data || data.answer || data.result) {
              const answer = data.message || data.data || data.answer || data.result;
              await sock.sendMessage(chatId, {
                text: answer
              }, {
                quoted: message
              });
              return;
            }
          } catch (e) {
            continue;
          }
        }
        throw new Error('All Gemini APIs failed');
      }
    } catch (error) {
      console.error('API Error:', error);
      await sock.sendMessage(chatId, {
        text: "❌ Failed to get response. Please try again later.",
        contextInfo: {
          mentionedJid: [message.key.participant || message.key.remoteJid],
          quotedMessage: message.message
        }
      }, {
        quoted: message
      });
    }
  } catch (error) {
    console.error('AI Command Error:', error);
    await sock.sendMessage(chatId, {
      text: "❌ An error occurred. Please try again later.",
      contextInfo: {
        mentionedJid: [message.key.participant || message.key.remoteJid],
        quotedMessage: message.message
      }
    }, {
      quoted: message
    });
  }
}
module.exports = aiCommand;

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports;
  exp.command = 'gpt';
  exp.aliases = ['gemini', 'ai'];
  exp.category = 'ai';
  exp.description = '.gpt command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'gpt';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return fn(sock, chatId, message, argsText, context);
  };
})();
