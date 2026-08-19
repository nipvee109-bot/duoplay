const fs = require('fs');
const path = require('path');

function walkDir(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walkDir(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
}

const files = walkDir('src');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/nextRound\(q: any\)/g, "nextRound(q)");
  content = content.replace(/handleOptionSelect\(e: any\)/g, "handleOptionSelect(e)");
  content = content.replace(/revealAnswer\(e: any\)/g, "revealAnswer(e)");
  content = content.replace(/revealAnswer\(q: any\)/g, "revealAnswer(q)");
  content = content.replace(/nextRound\(e: any\)/g, "nextRound(e)");
  fs.writeFileSync(file, content);
});
