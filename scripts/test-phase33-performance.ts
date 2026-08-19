import { LocalRoomService } from '../src/services/LocalRoomService';
import { cleanFirebasePayload } from '../src/games/utils/gameFlowUtils';
import { startNewGameSession, getNextSessionContent, endGameSession } from '../src/games/utils/dynamicContentEngine';
import type { Room, Question } from '../src/types';

console.log('================================================================');
console.log('⚡ DUOPLAY PHASE 33: PRODUCTION PERFORMANCE & EFFICIENCY AUDIT ⚡');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// 1. Serialization & Payload Footprint Audit
console.log('--- 1. Firebase Payload Footprint Audit ---');
const largeQuestion: Question = {
  id: 'q-perf-1',
  text: 'คำถามทดสอบประสิทธิภาพขนาดข้อมูลในระบบมัลติเพลเยอร์',
  variantId: 'v-math-speed',
  variantName: 'คำนวณเลขเร็ว',
  category: 'funny',
  difficulty: 'normal',
  options: ['ตัวเลือก ก', 'ตัวเลือก ข', 'ตัวเลือก ค', 'ตัวเลือก ง'],
  hint: 'คำใบ้ประกอบ',
  timeLimit: 15,
};

const payload = cleanFirebasePayload({ currentQuestion: largeQuestion, timestamp: Date.now() });
const payloadSize = JSON.stringify(payload).length;
assert(payloadSize < 1024, `Payload size should be compact (<1KB), got ${payloadSize} bytes`);
console.log(`  ✅ Clean serialized payload size: ${payloadSize} bytes (Highly efficient)`);

// 2. High-Concurrency Multi-Room Throughput Benchmark
console.log('\n--- 2. High-Concurrency 50-Room Throughput Benchmark ---');
const service = new LocalRoomService();
const startTime = Date.now();

const roomPromises = [];
for (let i = 0; i < 50; i++) {
  roomPromises.push((async (index) => {
    const { room, playerId: hostId } = await service.createRoom(`Host ${index}`, 'fast-math');
    const { playerId: guestId } = await service.joinRoom(room.roomCode, `Guest ${index}`);
    await service.startGame(room.roomId, hostId);
    
    // Simulate 3 fast rounds
    for (let r = 1; r <= 3; r++) {
      const q: Question = { id: `q-p-${index}-${r}`, text: `Round ${r} Math` };
      await service.submitAnswer(room.roomId, hostId, '42');
      await service.submitAnswer(room.roomId, guestId, '42');
      await service.revealAnswers(room.roomId);
      await service.nextRound(room.roomId, hostId, q);
    }

    await service.finishGame(room.roomId, hostId);
    await service.leaveRoom(room.roomId, hostId);
    await service.leaveRoom(room.roomId, guestId);
  })(i));
}

await Promise.all(roomPromises);
const duration = Date.now() - startTime;
console.log(`  ✅ 50 Concurrent Full Game Rooms (150 Total Rounds) processed in ${duration}ms (${(duration / 50).toFixed(1)}ms per complete room lifecycle)`);
assert(duration < 5000, `Expected 50 rooms to process in <5s, took ${duration}ms`);

console.log('\n================================================================');
console.log('🎉 ALL PRODUCTION PERFORMANCE BENCHMARKS PASSED! 🎉');
console.log('================================================================\n');
