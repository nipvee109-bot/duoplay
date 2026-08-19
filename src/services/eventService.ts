import { economyService } from './economyService';
import { profileService } from './profileService';
import { sound } from '../utils/sound';
import { analytics } from './analyticsService';
import toast from 'react-hot-toast';

export interface EventMission {
  id: string;
  title: string;
  target: number;
  progress: number;
  completed: boolean;
  rewardCoins: number;
}

export interface LiveEvent {
  eventId: string;
  title: string;
  description: string;
  bannerEmoji: string;
  category: 'party' | 'couple' | 'tournament';
  startAt: number;
  endAt: number;
  rewardBadge?: string;
  missions: EventMission[];
  leaderboard: { rank: number; name: string; avatar: string; score: number }[];
}

const EVENTS_STORAGE_KEY = 'duoplay_live_events_state';

const MOCK_LIVE_EVENTS: LiveEvent[] = [
  {
    eventId: 'event_championship_2026',
    title: '🏆 DuoPlay Championship 2026',
    description: 'ทัวร์นาเมนต์รวมดาวนักเล่นเกม ปะทะไหวพริบและความเร็วเพื่อชิงเหรียญทองคำและฉายา Champion',
    bannerEmoji: '🏆',
    category: 'tournament',
    startAt: Date.now() - 86400000 * 2,
    endAt: Date.now() + 86400000 * 5,
    rewardBadge: '👑 Championship Master',
    missions: [
      { id: 'm_play_10', title: 'เล่นเกมในทัวร์นาเมนต์ครบ 10 เกม', target: 10, progress: 3, completed: false, rewardCoins: 150 },
      { id: 'm_win_5', title: 'คว้าชัยชนะอันดับหนึ่ง 5 ครั้ง', target: 5, progress: 2, completed: false, rewardCoins: 250 },
      { id: 'm_speed_3', title: 'ชนะเกมประเภท Reaction/Speed 3 เกม', target: 3, progress: 1, completed: false, rewardCoins: 100 },
    ],
    leaderboard: [
      { rank: 1, name: 'บาสสตาร์ 🌟', avatar: '🦁', score: 1450 },
      { rank: 2, name: 'ปลายฟ้า 🌸', avatar: '🐱', score: 1220 },
      { rank: 3, name: 'มิกซ์คูล 🚀', avatar: '🚀', score: 980 },
    ],
  },
  {
    eventId: 'event_couple_romance',
    title: '💕 Romantic Couple Week',
    description: 'สัปดาห์กระชับความสัมพันธ์สำหรับคู่รัก ตอบคำถามทายใจและวัดเคมีความเข้ากัน',
    bannerEmoji: '💖',
    category: 'couple',
    startAt: Date.now() - 86400000 * 1,
    endAt: Date.now() + 86400000 * 6,
    rewardBadge: '❤️ Romantic Soul',
    missions: [
      { id: 'm_couple_5', title: 'เล่นโหมดคู่รักครบ 5 ซีรีส์', target: 5, progress: 1, completed: false, rewardCoins: 120 },
      { id: 'm_telepathy_3', title: 'ตอบใจตรงกันใน Telepathy 3 ครั้ง', target: 3, progress: 0, completed: false, rewardCoins: 150 },
    ],
    leaderboard: [
      { rank: 1, name: 'แพรววา ✨', avatar: '🦄', score: 890 },
      { rank: 2, name: 'ต้นข้าว 🌾', avatar: '🐼', score: 760 },
    ],
  },
];

export const eventService = {
  getLiveEvents(): LiveEvent[] {
    try {
      const raw = localStorage.getItem(EVENTS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : MOCK_LIVE_EVENTS;
    } catch {
      return MOCK_LIVE_EVENTS;
    }
  },

  getEventById(eventId: string): LiveEvent | undefined {
    return this.getLiveEvents().find((e) => e.eventId === eventId);
  },

  recordMissionProgress(eventId: string, missionId: string, inc = 1): void {
    const events = this.getLiveEvents();
    let updated = false;

    const modified = events.map((ev) => {
      if (ev.eventId === eventId) {
        const missions = ev.missions.map((m) => {
          if (m.id === missionId && !m.completed) {
            const nextProgress = Math.min(m.target, m.progress + inc);
            const isCompleted = nextProgress >= m.target;

            if (isCompleted) {
              economyService.addCoins(m.rewardCoins, `event_${eventId}_${missionId}`);
              sound.playSuccess();
              toast.success(`🎉 สำเร็จภารกิจอีเวนต์: ${m.title} (+${m.rewardCoins} Coins) 🪙`, { duration: 4000 });
              analytics.track('EVENT_MISSION_COMPLETE', { eventId, missionId, rewardCoins: m.rewardCoins });
            }

            updated = true;
            return { ...m, progress: nextProgress, completed: isCompleted };
          }
          return m;
        });
        return { ...ev, missions };
      }
      return ev;
    });

    if (updated) {
      try {
        localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(modified));
      } catch {}
      window.dispatchEvent(new CustomEvent('duoplay_events_updated', { detail: modified }));
    }
  },
};
