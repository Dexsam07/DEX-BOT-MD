const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Syntax check har JS file ka (require nahi karte: side-effect / missing
// optional packages se test crash nahi hona chahiye).
const folders = ['lib', 'commands'];
let total = 0, ok = 0, bad = 0;

for (const folder of folders) {
  const dir = path.join(__dirname, folder);
  if (!fs.existsSync(dir)) { console.log(`Folder nahi mila: ${folder}`); continue; }
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    total++;
    try {
      new vm.Script(fs.readFileSync(path.join(dir, file), 'utf-8'), { filename: file });
      ok++;
    } catch (e) {
      bad++;
      console.error(`SYNTAX ERROR ${folder}/${file}: ${e.message}`);
    }
  }
}
for (const file of ['index.js', 'main.js', 'config.js', 'settings.js', 'cleanup.js']) {
  const p = path.join(__dirname, file);
  if (!fs.existsSync(p)) continue;
  total++;
  try { new vm.Script(fs.readFileSync(p, 'utf-8'), { filename: file }); ok++; }
  catch (e) { bad++; console.error(`SYNTAX ERROR ${file}: ${e.message}`); }
}

console.log(`Syntax check: ${ok}/${total} OK, ${bad} errors`);
process.exit(bad > 0 ? 1 : 0);
