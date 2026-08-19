import toast from 'react-hot-toast';

const LAST_ACTIONS: Record<string, number> = {};

export const rateLimitService = {
  checkChatLimit(playerId = 'guest'): boolean {
    const key = `chat_${playerId}`;
    const now = Date.now();
    const last = LAST_ACTIONS[key] || 0;

    if (now - last < 800) {
      toast.error('ส่งข้อความเร็วเกินไป กรุณารอสักครู่ ⏱️');
      return false;
    }

    LAST_ACTIONS[key] = now;
    return true;
  },

  checkRoomCreateLimit(playerId = 'guest'): boolean {
    const key = `room_create_${playerId}`;
    const now = Date.now();
    const last = LAST_ACTIONS[key] || 0;

    if (now - last < 3000) {
      toast.error('สร้างห้องเร็วเกินไป กรุณารอ 3 วินาที ⏱️');
      return false;
    }

    LAST_ACTIONS[key] = now;
    return true;
  },
};
