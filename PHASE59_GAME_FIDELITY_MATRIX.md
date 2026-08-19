# 📊 DUOPLAY — PHASE 59 GAME FIDELITY MATRIX

| Game | Real Game Type | Expected Core Interaction | Current Interaction | Fidelity | Main Problem (Pre-Fix) | Solution Implemented |
|---|---|---|---|---|---|---|
| `draw-and-guess` | Pictionary (Competitive Race) | HTML5 Canvas Drawing + Live Guess Chat + Speed Bonus | Canvas Drawing & Race | CORRECT | None | Preserved dedicated Canvas |
| `sketch-and-guess` | Telestrations / Drawing Telephone | Sequential Chain: Prompt ➔ Draw ➔ Guess ➔ Redraw ➔ Storyboard Reveal | Sequential Chain & Storyboard | CORRECT | Overlapped with Draw & Guess | Redesigned into Telestrations Chain |
| `target-rush` | Shooting / Target Reflex | Moving Targets + Crosshair Hit Detection | Moving Targets & Combos | CORRECT | Was falling back to Quiz choice | Built TargetRush component |
| `beat-tap` | Rhythm Highway | 4-Lane Beat Tap + Combos | 4-Lane Rhythm Tapping | CORRECT | Was falling back to Quiz choice | Built BeatTap component |
| `reaction-duel` | Reflex Duel | Millisecond Red/Green Light Tap | Reflex Tap | CORRECT | None | Dedicated ReactionDuel |
| `reaction-duel-pro` | Reflex Duel Pro | Millisecond Red/Green Light Tap | Reflex Tap | CORRECT | Was falling back to Quiz choice | Routed to ReactionDuel |
| `who-is-faster` | Reflex Duel | Millisecond Red/Green Light Tap | Reflex Tap | CORRECT | Was falling back to Quiz choice | Routed to ReactionDuel |
| `rock-paper-scissors-duel` | RPS | Animated 3-way Hand Choice + Showdown | 3-way Animated Duel | CORRECT | Was falling back to generic text | Built RockPaperScissors |
| `dice-duel` | Dice Rolling | 3D / Animated Rolling Dice + Shake | Animated Dice Roll | CORRECT | Was falling back to generic text | Built DiceDuel |
| `higher-or-lower` | Card Prediction | Deck Card Flip + Prediction | Card Flip Prediction | CORRECT | Was falling back to generic text | Built HigherOrLower |
| `fast-math` | Rapid Math Duel | Fast Arithmetic Problem + 4 Options | Fast Math Duel | CORRECT | Was falling back to generic text | Built FastMath |
| `color-clash` | Stroop Effect | Colored Ink Match vs Word Meaning | Stroop Color Match | CORRECT | Was falling back to generic text | Built ColorClash |
| `memory-match` | Memory Sequence | Emojis Memorize & Recall Sequence | Emojis Sequence Match | CORRECT | Was falling back to generic text | Built MemoryMatch |
| `werewolf` | Social Deduction | Day/Night Role Actions + Voting | Full Role State Machine | CORRECT | None | Dedicated Werewolf |
| `charades` | Party Acting | Secret Word for Actor + Timer | Secret Word + Guess | CORRECT | None | Dedicated Charades |
| `word-chain` | Word Game | First/Last Syllable Chain | Live Word Chain | CORRECT | None | Dedicated WordChain |
| `five-second` | Fast Prompt | 5-Second Animated Countdown | Countdown Challenge | CORRECT | None | Dedicated FiveSecond |
| `spin-picker` | Roulette | Animated Wheel Spin | Wheel Spin | CORRECT | None | Dedicated SpinPicker |
| `most-likely-to` | Voting | Player Avatar Voting Grid | Avatar Voting Grid | CORRECT | None | Dedicated MostLikelyTo |
| `truth-or-dare` | Social | Truth/Dare Card Selection | Card Selection | CORRECT | None | Dedicated TruthOrDare |
| `guess-my-answer` | Couple Quiz | Private Answer + Partner Guess | Dual Phase Guess | CORRECT | None | Dedicated GuessMyAnswer |
| `this-or-that` | Binary Choice | Large Option A / Option B Cards | A vs B Flip Cards | CORRECT | None | Dedicated ThisOrThat |
| `would-you-rather` | Dilemma | Large Option A / Option B Cards | A vs B Flip Cards | CORRECT | None | Dedicated WouldYouRather |
