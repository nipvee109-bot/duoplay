# 🎮 DUOPLAY — PHASE 32 GAMEPLAY CLASSIFICATION & QA MATRIX

## 1. Architectural Classification (57 Games)

| Group | Category Name | Archetype / Interaction Pattern | Game Count | Game IDs |
|---|---|---|---|---|
| **GROUP A** | Universal Question Games | Prompt $\rightarrow$ Private Type $\rightarrow$ Reveal $\rightarrow$ Compare | 13 | `guess-my-answer`, `who-knows-better`, `first-impression`, `couple-memory-lane`, `secret-admiration`, `future-plans`, `apology-style`, `food-compatibility`, `vacation-match`, `confession-booth`, `embarrassing-moments`, `friendship-roast`, `hot-takes` |
| **GROUP B** | Quiz / Trivia | 4-Option Multi-Choice Trivia with Timer & Points | 5 | `thai-pop-trivia`, `movie-buff-quiz`, `thai-culture-quiz`, `sound-match`, `emoji-decode` |
| **GROUP C** | Choice / Voting | 2-Option Binary Choice (A vs B) / Consensus | 5 | `this-or-that`, `would-you-rather`, `higher-or-lower`, `unpopular-opinion`, `red-flag-green-flag` |
| **GROUP D** | Prompt / Reveal | Prompt $\rightarrow$ Think $\rightarrow$ Tap to Reveal Answer / Punchline | 5 | `compatibility-quiz`, `telepathy`, `never-have-i-ever`, `pun-championship`, `riddle-master` |
| **GROUP E** | Word Games | Word Construction / Reverse Words / Rhymes / Taboo | 5 | `word-chain`, `reverse-words`, `rhyme-battle`, `taboo-challenge`, `category-battle` |
| **GROUP F** | Memory Games | Visual & Sequence Memory Recall with Reveal | 2 | `memory-match`, `odd-one-out` |
| **GROUP G** | Reaction / Speed | High-Speed Reflex, Color Stroop, Fast Math, RPS | 9 | `fast-math`, `color-clash`, `reaction-duel`, `rock-paper-scissors-duel`, `fast-typing`, `fastest-finger`, `guess-the-number`, `who-is-faster`, `five-second` |
| **GROUP H** | Drawing / Canvas | Touch & Mouse HTML5 Canvas Realtime Drawer | 1 | `draw-and-guess` |
| **GROUP I** | Challenge / Party | Live Physical & Social Action Challenges | 3 | `truth-or-dare`, `charades`, `superpower-trade` |
| **GROUP J** | Social / Voting | Group Peer Selection / Social Deduction | 4 | `most-likely-to`, `two-truths-one-lie`, `secret-agent`, `celebrity-match` |
| **GROUP K** | Special State Games | Board, Role Assignment, Dice, Survival Elimination | 5 | `werewolf`, `spin-picker`, `dice-duel`, `russian-roulette-party`, `zombie-survival` |

---

## 2. Complete 57-Game QA Feature Matrix

| # | Game ID | Group | Min-Max P | Rounds | Timer | Question | Host Action | Guest Action | Dynamic Content | Rematch | Recovery | Special Logic |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `guess-my-answer` | A | 2-8 | 10 | Yes (30s) | Yes | Advance, Score | Submit Answer | Yes | Yes | Yes | Private Guess Matching |
| 2 | `this-or-that` | C | 2-8 | 10 | Yes (15s) | Yes | Advance | Choose A/B | Yes | Yes | Yes | Pair Consensus Metric |
| 3 | `who-knows-better` | A | 2-6 | 10 | Yes (30s) | Yes | Advance, Award | Answer Target | Yes | Yes | Yes | Rotates Active Target |
| 4 | `telepathy` | D | 2-8 | 10 | Yes (20s) | Yes | Advance | Answer Match | Yes | Yes | Yes | Synchronized Exact Match |
| 5 | `red-flag-green-flag`| C | 2-8 | 10 | Yes (20s) | Yes | Advance | Vote Red/Green | Yes | Yes | Yes | Romance Moral Dilemma |
| 6 | `compatibility-quiz`| D | 2-8 | 10 | Yes (25s) | Yes | Advance | Submit Answer | Yes | Yes | Yes | Compatibility Score |
| 7 | `first-impression` | A | 2-8 | 10 | Yes (30s) | Yes | Advance | Answer Prompt | Yes | Yes | Yes | First Date Recall |
| 8 | `couple-memory-lane`| A | 2-8 | 10 | Yes (30s) | Yes | Advance | Answer Prompt | Yes | Yes | Yes | Milestone Recall |
| 9 | `secret-admiration` | A | 2-8 | 10 | Yes (30s) | Yes | Advance | Answer Prompt | Yes | Yes | Yes | Emotional Deepening |
| 10| `future-plans` | A | 2-8 | 10 | Yes (30s) | Yes | Advance | Answer Prompt | Yes | Yes | Yes | Life Goal Alignment |
| 11| `apology-style` | A | 2-8 | 10 | Yes (30s) | Yes | Advance | Answer Prompt | Yes | Yes | Yes | Conflict Resolution |
| 12| `food-compatibility`| A | 2-8 | 10 | Yes (20s) | Yes | Advance | Answer Prompt | Yes | Yes | Yes | Dining & Taste Alignment |
| 13| `vacation-match` | A | 2-8 | 10 | Yes (20s) | Yes | Advance | Answer Prompt | Yes | Yes | Yes | Travel Lifestyle |
| 14| `would-you-rather` | C | 2-10| 10 | Yes (20s) | Yes | Advance | Choose A/B | Yes | Yes | Yes | Group Opinion Split |
| 15| `truth-or-dare` | I | 2-10| 10 | No | Yes | Spin / Complete | Truth or Dare | Yes | Yes | Yes | Player Spinner Wheel |
| 16| `two-truths-one-lie`| J | 2-8 | 10 | Yes (45s) | Yes | Advance | Write/Pick Lie | Yes | Yes | Yes | Active Player Lie Authoring |
| 17| `never-have-i-ever` | D | 2-12| 15 | Yes (15s) | Yes | Advance | เคย / ไม่เคย | Yes | Yes | Yes | Finger Count Penalty |
| 18| `reaction-duel` | G | 2-8 | 5 | Yes | Yes | Advance | Tap on Green | Yes | Yes | Yes | Synchronized Millisecond Tap |
| 19| `confession-booth` | A | 2-8 | 10 | Yes (30s) | Yes | Advance | Submit Confession | Yes | Yes | Yes | Anonymous Confessions |
| 20| `embarrassing-moments`| A | 2-8 | 10 | Yes (30s) | Yes | Advance | Answer Prompt | Yes | Yes | Yes | Funny Vulnerability |
| 21| `friendship-roast` | A | 2-8 | 10 | Yes (30s) | Yes | Advance | Answer Prompt | Yes | Yes | Yes | Good-Natured Roasting |
| 22| `hot-takes` | A | 2-8 | 10 | Yes (20s) | Yes | Advance | Answer Prompt | Yes | Yes | Yes | Controversial Views |
| 23| `celebrity-match` | J | 2-8 | 10 | Yes (25s) | Yes | Advance | Vote Peer | Yes | Yes | Yes | Celebrity Lookalike Voting |
| 24| `superpower-trade` | I | 2-8 | 10 | Yes (30s) | Yes | Advance | Pick/Trade | Yes | Yes | Yes | Superpower Economy |
| 25| `zombie-survival` | K | 2-8 | 10 | Yes (30s) | Yes | Advance | Assign Survival Role| Yes | Yes | Yes | Zombie Apocalypse Choice |
| 26| `werewolf` | K | 4-12| 10 | Yes (Night/Day)| Yes | Advance Night/Day | Night/Day Actions | Yes | Yes | Yes | Seer/Bodyguard/Wolf System |
| 27| `most-likely-to` | J | 3-12| 10 | Yes (20s) | Yes | Advance | Vote Player | Yes | Yes | Yes | Peer Voting Tally |
| 28| `charades` | I | 2-12| 10 | Yes (60s) | Yes | Advance | Act Out Word | Yes | Yes | Yes | Actor Rotation & Guessing |
| 29| `draw-and-guess` | H | 2-8 | 10 | Yes (80s) | Yes | Advance | Draw / Chat Guess | Yes | Yes | Yes | HTML5 Canvas Sync |
| 30| `five-second` | G | 2-12| 10 | Yes (5s) | Yes | Advance | Speak 3 Items | Yes | Yes | Yes | Rapid 5s Countdown |
| 31| `spin-picker` | K | 2-12| 5 | No | Yes | Spin Wheel | Observe | Yes | Yes | Yes | SVG Physics Spin Wheel |
| 32| `word-chain` | E | 2-12| 15 | Yes (15s) | Yes | Advance / Word | Type Word | Yes | Yes | Yes | Thai Rhyme Word Stacking |
| 33| `emoji-decode` | B | 2-10| 10 | Yes (25s) | Yes | Advance | Type/Select Answer| Yes | Yes | Yes | Emoji Movie/Food Quiz |
| 34| `thai-pop-trivia` | B | 2-10| 10 | Yes (20s) | Yes | Advance | 4-Choice Select | Yes | Yes | Yes | T-Pop Knowledge Base |
| 35| `movie-buff-quiz` | B | 2-10| 10 | Yes (20s) | Yes | Advance | 4-Choice Select | Yes | Yes | Yes | Cinema Trivia Matrix |
| 36| `thai-culture-quiz` | B | 2-10| 10 | Yes (20s) | Yes | Advance | 4-Choice Select | Yes | Yes | Yes | Cultural Geography Trivia |
| 37| `reverse-words` | E | 2-8 | 10 | Yes (20s) | Yes | Advance | Type Reverse Word | Yes | Yes | Yes | Word Phuan Challenge |
| 38| `secret-agent` | J | 3-10| 10 | Yes (30s) | Yes | Advance | Vote Suspect | Yes | Yes | Yes | Impostor Word Deduction |
| 39| `pun-championship` | D | 2-10| 10 | Yes (25s) | Yes | Advance | Rate Dad Joke | Yes | Yes | Yes | Joke Punchline Reveal |
| 40| `rhyme-battle` | E | 2-8 | 10 | Yes (30s) | Yes | Advance | Type Rhyme Line | Yes | Yes | Yes | Thai Klon Poetry Duel |
| 41| `riddle-master` | D | 2-10| 10 | Yes (25s) | Yes | Advance | Type Riddle Answer| Yes | Yes | Yes | Riddle Clue & Reveal |
| 42| `taboo-challenge` | E | 2-10| 10 | Yes (45s) | Yes | Advance | Describe Word | Yes | Yes | Yes | 3 Forbidden Words Guard |
| 43| `fast-math` | G | 2-8 | 10 | Yes (15s) | Yes | Advance | Type/Pick Math | Yes | Yes | Yes | 12 Procedural Math Variants|
| 44| `color-clash` | G | 2-8 | 10 | Yes (10s) | Yes | Advance | Pick Font Color | Yes | Yes | Yes | Stroop Color Interference |
| 45| `higher-or-lower` | C | 2-8 | 10 | Yes (15s) | Yes | Advance | Pick High/Low | Yes | Yes | Yes | Statistical Comparison |
| 46| `rock-paper-scissors-duel`| G| 2-8 | 10 | Yes (10s) | Yes | Advance | Pick Rock/Paper/Sc| Yes | Yes | Yes | Fast RPS Elimination |
| 47| `fast-typing` | G | 2-8 | 10 | Yes (20s) | Yes | Advance | Type Sentence | Yes | Yes | Yes | Speed Typing Accuracy |
| 48| `odd-one-out` | F | 2-8 | 10 | Yes (15s) | Yes | Advance | Tap Odd Item | Yes | Yes | Yes | Visual Anomaly Finding |
| 49| `sound-match` | B | 2-8 | 10 | Yes (20s) | Yes | Advance | Guess Onomatopoeia| Yes | Yes | Yes | Audio Onomatopoeia Quiz |
| 50| `dice-duel` | K | 2-8 | 5 | Yes (10s) | Yes | Advance | Roll Dice | Yes | Yes | Yes | High Roller 3D Dice |
| 51| `russian-roulette-party`| K | 2-8 | 6 | No | Yes | Pull Trigger | Observe | Yes | Yes | Yes | Chamber Elimination |
| 52| `unpopular-opinion`| C | 2-10| 10 | Yes (20s) | Yes | Advance | Agree / Disagree | Yes | Yes | Yes | Spicy Opinion Poll |
| 53| `fastest-finger` | G | 2-10| 10 | Yes (15s) | Yes | Advance | Quickest Option | Yes | Yes | Yes | Time Bonus Scoring |
| 54| `guess-the-number`| G | 2-8 | 10 | Yes (20s) | Yes | Advance | Guess 1-100 | Yes | Yes | Yes | Hot/Cold Binary Search |
| 55| `category-battle` | E | 2-10| 10 | Yes (20s) | Yes | Advance | Type In Category | Yes | Yes | Yes | Category Word Scramble |
| 56| `memory-match` | F | 2-8 | 10 | Yes (15s) | Yes | Advance | Match Pair Cards | Yes | Yes | Yes | Card Memory Flip Matrix |
| 57| `who-is-faster` | G | 2-8 | 10 | Yes (10s) | Yes | Advance | Tap First Signal | Yes | Yes | Yes | Reflex Race Matrix |
