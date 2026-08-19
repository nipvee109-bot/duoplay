export interface CustomQuestion {
  id: string;
  text: string;
  optionA?: string;
  optionB?: string;
  hint?: string;
}

export interface CustomGame {
  id: string; // e.g. custom-17123456789
  name: string;
  desc: string;
  category: 'couple' | 'friends' | 'group';
  icon: string;
  color: string;
  minPlayers: number;
  maxPlayers: number;
  gameMode: 'prompt-reveal' | 'this-or-that' | 'quiz';
  questions: CustomQuestion[];
  author: string;
  createdAt: number;
}

const CUSTOM_GAMES_KEY = 'duoplay_custom_games';

// Sample custom game to inspire users
const STARTER_CUSTOM_GAME: CustomGame = {
  id: 'custom-starter-party',
  name: 'คำถามลับเฉพาะแก๊งเรา 🤫',
  desc: 'รวมคำถามฮาๆ ที่มีแค่กลุ่มเราเท่านั้นที่รู้คำตอบ',
  category: 'friends',
  icon: 'Sparkles',
  color: 'indigo',
  minPlayers: 2,
  maxPlayers: 10,
  gameMode: 'prompt-reveal',
  author: 'DuoPlay Community',
  createdAt: Date.now(),
  questions: [
    { id: 'cq-1', text: 'วีรกรรมสุดเปิ่นที่จำได้ไม่ลืมคืออะไร?' },
    { id: 'cq-2', text: 'ถ้าต้องยืมเงิน 1 แสนบาท จะทักหาใครในกลุ่มนี้เป็นคนแรก?' },
    { id: 'cq-3', text: 'ฉายาลับที่เพื่อนในกลุ่มแอบตั้งให้คุณคืออะไร?' },
    { id: 'cq-4', text: 'สถานที่เที่ยวที่อยากไปกับแก๊งนี้ที่สุดคือที่ไหน?' },
    { id: 'cq-5', text: 'สิ่งที่อยากบอกเพื่อนทุกคนตรงนี้แต่ไม่เคยกล้าพูด?' },
  ],
};

export const customGameService = {
  getGames(): CustomGame[] {
    try {
      const raw = localStorage.getItem(CUSTOM_GAMES_KEY);
      if (!raw) {
        this.saveGames([STARTER_CUSTOM_GAME]);
        return [STARTER_CUSTOM_GAME];
      }
      return JSON.parse(raw);
    } catch {
      return [STARTER_CUSTOM_GAME];
    }
  },

  getGame(id: string): CustomGame | undefined {
    return this.getGames().find((g) => g.id === id);
  },

  saveGames(games: CustomGame[]) {
    localStorage.setItem(CUSTOM_GAMES_KEY, JSON.stringify(games));
    window.dispatchEvent(new CustomEvent('duoplay_custom_games_updated'));
  },

  saveGame(game: CustomGame): CustomGame {
    const games = this.getGames();
    const existingIndex = games.findIndex((g) => g.id === game.id);

    if (existingIndex >= 0) {
      games[existingIndex] = game;
    } else {
      games.unshift(game);
      import('./achievementService').then(m => m.achievementService.incrementCounter('customGamesCreated', 1)).catch(() => {});
    }

    this.saveGames(games);
    return game;
  },

  deleteGame(id: string) {
    const games = this.getGames().filter((g) => g.id !== id);
    this.saveGames(games);
  },

  exportGameCode(game: CustomGame): string {
    try {
      const json = JSON.stringify(game);
      return 'DP_' + btoa(unescape(encodeURIComponent(json)));
    } catch {
      return '';
    }
  },

  importGameCode(code: string): CustomGame | null {
    try {
      const cleanCode = code.trim().replace(/^DP_/, '');
      const json = decodeURIComponent(escape(atob(cleanCode)));
      const game: CustomGame = JSON.parse(json);

      if (!game.name || !Array.isArray(game.questions) || game.questions.length === 0) {
        return null;
      }

      // Generate a fresh unique ID for this device
      game.id = `custom-${Date.now()}`;
      this.saveGame(game);
      return game;
    } catch {
      return null;
    }
  },
};
