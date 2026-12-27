const axios = require('axios');
let triviaGames = {};
async function startTrivia(sock, chatId) {
  if (triviaGames[chatId]) {
    sock.sendMessage(chatId, {
      text: 'A trivia game is already in progress!'
    });
    return;
  }
  try {
    const response = await axios.get('https://opentdb.com/api.php?amount=1&type=multiple', {
      timeout: 30000
    });
    const questionData = response.data.results[0];
    triviaGames[chatId] = {
      question: questionData.question,
      correctAnswer: questionData.correct_answer,
      options: [...questionData.incorrect_answers, questionData.correct_answer].sort()
    };
    sock.sendMessage(chatId, {
      text: `Trivia Time!\n\nQuestion: ${triviaGames[chatId].question}\nOptions:\n${triviaGames[chatId].options.join('\n')}`
    });
  } catch (error) {
    sock.sendMessage(chatId, {
      text: 'Error fetching trivia question. Try again later.'
    });
  }
}
function answerTrivia(sock, chatId, answer) {
  if (!triviaGames[chatId]) {
    sock.sendMessage(chatId, {
      text: 'No trivia game is in progress.'
    });
    return;
  }
  const game = triviaGames[chatId];
  if (answer.toLowerCase() === game.correctAnswer.toLowerCase()) {
    sock.sendMessage(chatId, {
      text: `Correct! The answer is ${game.correctAnswer}`
    });
  } else {
    sock.sendMessage(chatId, {
      text: `Wrong! The correct answer was ${game.correctAnswer}`
    });
  }
  delete triviaGames[chatId];
}
module.exports = {
  startTrivia,
  answerTrivia
};

// --- v5.1.0 plugin adapter (commandHandler ke liye, purana export waisa hi) ---
;
(function () {
  const exp = module.exports;
  const fn = module.exports.startTrivia;
  exp.command = 'trivia';
  exp.aliases = ['answer'];
  exp.category = 'games';
  exp.description = '.trivia command';
  exp.ownerOnly = false;
  exp.adminOnly = false;
  exp.handler = async (sock, message, args, context = {}) => {
    const chatId = context.chatId || message.key.remoteJid;
    const senderId = context.senderId || message.key.participant || message.key.remoteJid;
    const argsText = (args || []).join(' ');
    const cmdName = String(context.rawText || '').trim().split(/\s+/)[0].replace(/^\./, '').toLowerCase() || 'trivia';
    const ctxInfo = message.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ctxInfo.mentionedJid || [];
    const quoted = ctxInfo.quotedMessage || null;
    return cmdName === 'answer' ? exp.answerTrivia(sock, chatId, argsText) : exp.startTrivia(sock, chatId);
  };
})();
