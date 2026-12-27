const fs = require('fs');
const path = require('path');
const vm = require('vm');

// DEX-BOT-MD mock test suite (WhatsApp live-test nahi hai):
// 1) har JS file syntax, 2) saare commands register, 3) owner gate,
// 4) store round-trip, 5) kuch safe commands mock sock ke saath.
let pass = 0, fail = 0;
const check = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? '✅' : '❌'} ${name}`); };

async function main() {
  let total = 0, ok = 0;
  const files = [];
  for (const folder of ['lib', 'commands']) {
    for (const f of fs.readdirSync(path.join(__dirname, folder)).filter(f => f.endsWith('.js'))) files.push(path.join(folder, f));
  }
  for (const f of ['index.js', 'main.js', 'config.js', 'settings.js', 'cleanup.js']) files.push(f);
  for (const f of files) {
    total++;
    try { new vm.Script(fs.readFileSync(path.join(__dirname, f), 'utf-8'), { filename: f }); ok++; }
    catch (e) { console.error(`SYNTAX ERROR ${f}: ${e.message}`); }
  }
  check(`Syntax ${ok}/${total}`, ok === total);

  const commandHandler = require('./lib/commandHandler');
  commandHandler.loadCommands();
  const cmdFiles = fs.readdirSync(path.join(__dirname, 'commands')).filter(f => f.endsWith('.js')).length;
  check(`Commands registered ${commandHandler.commands.size}/${cmdFiles}`, commandHandler.commands.size === cmdFiles);
  check('Menu command hai', commandHandler.commands.has('menu'));
  check('Help command hai', commandHandler.commands.has('help'));

  const isOwnerOrSudo = require('./lib/isOwner');
  const { isOwnerOnly } = require('./lib/isOwner');
  check('Khaali owner par random user owner nahi', !(await isOwnerOrSudo('919999999999@s.whatsapp.net')));
  check('isOwnerOnly random ko mana karta hai', !isOwnerOnly('919999999999@s.whatsapp.net'));

  const store = require('./lib/lightweight_store');
  await store.setBotMode('groups');
  check('Store botMode round-trip', (await store.getBotMode()) === 'groups');
  await store.setBotMode('public');
  await store.saveSetting('global', 'testKey', { a: 1 });
  check('Store setting round-trip', (await store.getSetting('global', 'testKey'))?.a === 1);

  // Mock sock ke saath safe commands
  const sent = [];
  const sock = {
    user: { id: '910000000000:1@s.whatsapp.net' },
    sendMessage: async (jid, content) => { sent.push({ jid, content }); return {}; },
    groupMetadata: async () => ({ participants: [] }),
    presenceSubscribe: async () => {}, sendPresenceUpdate: async () => {},
    readMessages: async () => {}, sendPresenceUpdate: async () => {}
  };
  const msg = {
    key: { remoteJid: '919999999999@s.whatsapp.net', participant: '919999999999@s.whatsapp.net', fromMe: false, id: 'TEST1' },
    message: { conversation: '.ping' }, pushName: 'Tester'
  };
  const ctx = { chatId: msg.key.remoteJid, senderId: msg.key.participant, isGroup: false, channelInfo: {}, rawText: '.ping' };
  for (const name of ['ping', 'alive', 'help', 'menu', 'owner']) {
    sent.length = 0;
    try {
      await commandHandler.commands.get(name).handler(sock, msg, [], { ...ctx, rawText: '.' + name });
      check(`Mock .${name} chala, jawab gaya`, sent.length > 0);
    } catch (e) {
      check(`Mock .${name} chala (${e.message})`, false);
    }
  }
  // Owner gate: random user ko .update mana hona chahiye
  sent.length = 0;
  await commandHandler.commands.get('update').handler(sock, msg, [], { ...ctx, rawText: '.update' });
  check('.update random user ko mana', sent.some(s => String(s.content.text || '').includes('sirf bot owner')));

  console.log(`\nResult: ${pass} pass, ${fail} fail`);
  process.exit(fail > 0 ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
