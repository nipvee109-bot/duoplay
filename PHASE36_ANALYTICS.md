# 📈 DUOPLAY — PHASE 36 NEW FEATURE ANALYTICS TAXONOMY

## 1. Feature Telemetry Event Map

| Event Name | Trigger Context | Payload (Anonymous) |
|---|---|---|
| `profile_open` | Player visits profile modal/page | `{ level, gamesPlayed }` |
| `profile_update` | Player updates avatar or display name | `{ avatarChanged, title }` |
| `favorite_add` | Player bookmarks a game | `{ gameId }` |
| `favorite_remove` | Player removes bookmark | `{ gameId }` |
| `recent_game_open`| Player launches game from Recent carousel| `{ gameId, rank }` |
| `game_search` | Player performs a catalog search | `{ queryLength, resultsCount }` |
| `game_filter` | Player selects a category tab | `{ category }` |
| `room_customized` | Host modifies room settings | `{ maxRounds, timer }` |
| `invite_link_copy`| Player copies invite link | `{ roomId }` |
| `results_view` | Player reaches victory podium | `{ gameId, playerCount }` |
| `stats_open` | Player inspects stats breakdown | `{ level }` |
| `achievement_unlock`| Player unlocks an achievement | `{ achievementId, rarity }` |
| `quick_play` | Player triggers 1-click Quick Play | `{ selectedGameId }` |
