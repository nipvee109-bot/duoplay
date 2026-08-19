const fs = require('fs');
const path = require('path');

function replaceFile(filePath, replacements) {
  const fullPath = path.join('src/pages/games', filePath);
  let content = fs.readFileSync(fullPath, 'utf8');
  
  for (const rep of replacements) {
    content = content.replace(rep.search, rep.replace);
  }
  
  fs.writeFileSync(fullPath, content);
}

// ThisOrThat
replaceFile('ThisOrThat.tsx', [
  { search: /const \[questions\] = useState/g, replace: "function toQuestion(q: any): any {\n  return {\n    id: q.id,\n    text: `${q.optionA} หรือ ${q.optionB}`,\n    category: q.category,\n    optionA: q.optionA,\n    optionB: q.optionB,\n  };\n}\n\n  const [questions] = useState" },
  { search: /nextRound\(questions\[0\]\);/g, replace: "nextRound(toQuestion(questions[0]));" },
  { search: /nextRound\(questions\[room\.currentRound\]\);/g, replace: "nextRound(toQuestion(questions[room.currentRound]));" }
]);

// WouldYouRather
replaceFile('WouldYouRather.tsx', [
  { search: /const \[questions\] = useState/g, replace: "function toQuestion(q: any): any {\n  return {\n    id: q.id,\n    text: `${q.optionA} หรือ ${q.optionB}?`,\n    category: q.category,\n    optionA: q.optionA,\n    optionB: q.optionB,\n  };\n}\n\n  const [questions] = useState" },
  { search: /nextRound\(questions\[0\]\);/g, replace: "nextRound(toQuestion(questions[0]));" },
  { search: /nextRound\(questions\[room\.currentRound\]\);/g, replace: "nextRound(toQuestion(questions[room.currentRound]));" }
]);

// WhoKnowsBetter
replaceFile('WhoKnowsBetter.tsx', [
  { search: /const \[questions\] = useState/g, replace: "function toQuestion(q: any, targetName: string): any {\n  return {\n    id: q.id,\n    text: q.template.replace('{name}', targetName),\n    category: q.category,\n  };\n}\n\n  const [questions] = useState" },
  { search: /nextRound\(questions\[0\]\);/g, replace: "nextRound(toQuestion(questions[0], Object.values(room?.players || {})[0]?.name || 'ใครซักคน'));" },
  { search: /nextRound\(questions\[room\.currentRound\]\);/g, replace: "const nextTarget = Object.values(room.players)[room.currentRound % Object.keys(room.players).length] as any;\n              nextRound(toQuestion(questions[room.currentRound], nextTarget.name));" }
]);

// Charades
replaceFile('Charades.tsx', [
  { search: /const \[words\] = useState/g, replace: "function toQuestion(q: any): any {\n  return {\n    id: q.id,\n    text: q.word,\n    category: q.category,\n  };\n}\n\n  const [words] = useState" },
  { search: /nextRound\(words\[0\]\);/g, replace: "nextRound(toQuestion(words[0]));" },
  { search: /nextRound\(words\[room\.currentRound\]\);/g, replace: "nextRound(toQuestion(words[room.currentRound]));" }
]);

// DrawAndGuess
replaceFile('DrawAndGuess.tsx', [
  { search: /const \[words\] = useState/g, replace: "function toQuestion(q: any): any {\n  return {\n    id: q.id,\n    text: q.word,\n  };\n}\n\n  const [words] = useState" },
  { search: /nextRound\(words\[0\]\);/g, replace: "nextRound(toQuestion(words[0]));" },
  { search: /nextRound\(words\[room\.currentRound\]\);/g, replace: "nextRound(toQuestion(words[room.currentRound]));" }
]);

// FiveSecond
replaceFile('FiveSecond.tsx', [
  { search: /const \[challenges\] = useState/g, replace: "function toQuestion(q: any): any {\n  return {\n    id: q.id,\n    text: q.prompt,\n    category: q.category,\n  };\n}\n\n  const [challenges] = useState" },
  { search: /nextRound\(challenges\[0\]\);/g, replace: "nextRound(toQuestion(challenges[0]));" },
  { search: /nextRound\(challenges\[room\.currentRound\]\);/g, replace: "nextRound(toQuestion(challenges[room.currentRound]));" }
]);
