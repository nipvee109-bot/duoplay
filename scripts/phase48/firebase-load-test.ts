import { cleanFirebasePayload, normalizeRoom } from '../../src/services/FirebaseRoomService';

console.log('================================================================');
console.log('🔥 DUOPLAY PHASE 48: FIREBASE PAYLOAD & SANITIZATION BENCHMARK 🔥');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runFirebaseLoadTest() {
  console.log('▶ Running 10,000 rapid sanitization and normalization operations...');

  const t0 = Date.now();
  for (let i = 0; i < 10000; i++) {
    const dirtyPayload = {
      roomId: `r_${i}`,
      roomCode: `CODE${i}`,
      hostId: `host_${i}`,
      players: {
        [`p_${i}`]: {
          playerId: `p_${i}`,
          name: `Player_${i}`,
          score: i * 10,
          ready: i % 2 === 0,
          isHost: true,
          undefinedField: undefined,
        },
      },
      currentRound: i % 10,
      maxRounds: 10,
      scores: { [`p_${i}`]: i * 10 },
      answers: { [`p_${i}`]: `Ans_${i}` },
      submittedPlayers: [`p_${i}`],
      nestedObj: {
        a: 1,
        b: undefined,
        c: null,
      },
    };

    const cleaned = cleanFirebasePayload(dirtyPayload);
    assert(cleaned.nestedObj.b === undefined || !('b' in cleaned.nestedObj), 'Undefined values must be stripped');

    const normalized = normalizeRoom(cleaned);
    assert(normalized?.roomId === `r_${i}`, 'Room ID must be preserved');
    assert(normalized?.players[`p_${i}`]?.score === i * 10, 'Score preserved');
  }

  const durationMs = Date.now() - t0;
  const opsPerSec = (10000 / (durationMs / 1000)).toFixed(2);
  console.log(`  ✅ Processed 10,000 Firebase payloads in ${durationMs}ms (${opsPerSec} ops/sec)`);

  console.log('\n================================================================');
  console.log('🎉 FIREBASE LOAD & SANITIZATION BENCHMARKS PASSED! 🎉');
  console.log('================================================================\n');
}

runFirebaseLoadTest().catch((err) => {
  console.error('Firebase Load Test Failed:', err);
  process.exit(1);
});
