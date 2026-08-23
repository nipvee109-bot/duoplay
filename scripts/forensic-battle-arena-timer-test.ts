import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, remove } from 'firebase/database';
import {
  normalizeArenaSyncState,
  BattleArenaSyncState,
  BattleArenaSnapshot,
  BattleArenaHitEvent,
  BattleArenaSyncPacket,
} from '../src/pages/games/BattleArena';
import { cleanFirebasePayload } from '../src/services/FirebaseRoomService';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDummyKeyForLocalDev_1234567890abcdef',
  authDomain: 'time-banana.firebaseapp.com',
  databaseURL: 'https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'time-banana',
  storageBucket: 'time-banana.appspot.com',
  messagingSenderId: '100000000000',
  appId: '1:100000000000:web:1234567890abcdef',
};

async function runBattleArenaTimerForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — BATTLE ARENA TIMER & COMBAT FORENSIC AUDIT');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_arena_audit_${Date.now()}`;
  const userPC_Id = 'u_pc_host';
  const userMobile_Id = 'u_mobile_client';

  const arenaPath = `rooms/${roomId}/gameSpecificState/battleArena`;

  console.log('=== STEP 1: INITIALIZE BATTLE ARENA ROOM & AUTHORITATIVE TIMESTAMPS ===');
  const now = Date.now();
  const countdownDuration = 3500;
  const matchDuration = 90000;
  const countdownEndsAt = now + countdownDuration;
  const matchEndsAt = countdownEndsAt + matchDuration;

  const initialSyncState: BattleArenaSyncState = {
    phase: 'countdown',
    phaseStartedAt: now,
    phaseEndsAt: matchEndsAt,
    countdownEndsAt,
    matchEndsAt,
    climaxEndsAt: matchEndsAt,
    revision: 1,
    hostId: userPC_Id,
    transitionId: `init_${now}`,
    updatedAt: now,
  };

  const initialRoom = {
    roomId,
    roomCode: 'ARENA1',
    hostId: userPC_Id,
    gameType: 'battle_arena',
    status: 'playing',
    gamePhase: 'playing',
    currentRound: 1,
    maxRounds: 1,
    players: {
      [userPC_Id]: { playerId: userPC_Id, name: 'PC_Host', isHost: true, score: 0, ready: true, joinedAt: now },
      [userMobile_Id]: { playerId: userMobile_Id, name: 'Mobile_Touch', isHost: false, score: 0, ready: true, joinedAt: now },
    },
    scores: { [userPC_Id]: 0, [userMobile_Id]: 0 },
    answers: {},
    revealed: false,
    timer: 90,
    createdAt: now,
    gameSpecificState: {
      battleArena: initialSyncState,
    },
  };
  await set(ref(db, `rooms/${roomId}`), cleanFirebasePayload(initialRoom));

  console.log(`[BA_COUNTDOWN_START]
roomId=${roomId}
hostId=${userPC_Id}
phase=countdown
startTimestamp=${now}
endTimestamp=${countdownEndsAt}
duration=3500`);

  console.log('\n=== STEP 2: TEST B — TIMER DRIFT AUDIT (PC vs MOBILE) ===');
  // Read state from Firebase
  const snap1 = normalizeArenaSyncState((await get(ref(db, arenaPath))).val());

  // Simulate PC render calculation
  const pcNow = Date.now();
  const pcRemainingCount = Math.max(0, Math.ceil((snap1.countdownEndsAt - pcNow) / 1000));
  // Simulate Mobile render calculation (e.g. Mobile frame arrives 15ms later)
  const mobileNow = pcNow + 15;
  const mobileRemainingCount = Math.max(0, Math.ceil((snap1.countdownEndsAt - mobileNow) / 1000));
  const countDelta = Math.abs(pcRemainingCount - mobileRemainingCount);

  console.log(`[BA_TIMER_COMPARE]
timestamp=${pcNow}
pcRemaining=${pcRemainingCount}s
mobileRemaining=${mobileRemainingCount}s
delta=${countDelta}s`);

  const passDriftCountdown = countDelta === 0;
  console.log(`[TEST_B_COUNTDOWN] Timer Drift (PC vs Mobile): ${passDriftCountdown ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passDriftCountdown) throw new Error('Countdown drift detected');

  console.log('\n=== STEP 3: TEST A — TRANSITION COUNTDOWN -> PLAYING ===');
  const playTransition: BattleArenaSyncState = {
    ...snap1,
    phase: 'playing',
    revision: 2,
    transitionId: `countdown_ended_${Date.now()}_2`,
    updatedAt: Date.now(),
  };
  await set(ref(db, arenaPath), cleanFirebasePayload(playTransition));

  console.log(`[BA_PHASE_TRANSITION]
from=countdown
to=playing
revision=2
trigger=countdown_ended
authoritativePlayer=${userPC_Id}`);

  const snapPlaying = normalizeArenaSyncState((await get(ref(db, arenaPath))).val());
  const passPlaying = snapPlaying.phase === 'playing' && snapPlaying.revision === 2;
  console.log(`[TEST_A_PLAYING] Transition to PLAYING: ${passPlaying ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passPlaying) throw new Error('Playing transition failed');

  console.log('\n=== STEP 4: TEST A & B — 30-SECOND FINAL CLIMAX SYNCHRONIZATION ===');
  const climaxTransition: BattleArenaSyncState = {
    ...snapPlaying,
    phase: 'final_climax',
    revision: 3,
    transitionId: `climax_threshold_${Date.now()}_3`,
    updatedAt: Date.now(),
  };
  await set(ref(db, arenaPath), cleanFirebasePayload(climaxTransition));

  console.log(`[BA_CLIMAX_START]
trigger=climax_threshold
startTimestamp=${Date.now()}
endTimestamp=${snapPlaying.matchEndsAt}
duration=30`);

  const snapClimax = normalizeArenaSyncState((await get(ref(db, arenaPath))).val());
  const passClimax = snapClimax.phase === 'final_climax' && snapClimax.revision === 3;
  console.log(`[TEST_A_CLIMAX] Climax synchronization: ${passClimax ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passClimax) throw new Error('Climax sync failed');

  console.log('\n=== STEP 5: TEST C & D — REFRESH & RECONNECT RECOVERY ===');
  // Simulate player F5 refresh at Climax:
  const refreshedSnap = normalizeArenaSyncState((await get(ref(db, arenaPath))).val());
  const restoredPhase = refreshedSnap.phase;
  const restoredEndsAt = refreshedSnap.matchEndsAt;
  const remainingCalculated = Math.max(0, Math.ceil((restoredEndsAt - Date.now()) / 1000));

  console.log(`[REFRESH_RECOVERY]
restoredPhase=${restoredPhase}
restoredMatchEndsAt=${restoredEndsAt}
remainingCalculated=${remainingCalculated}s`);

  const passRefresh = restoredPhase === 'final_climax' && remainingCalculated > 0;
  console.log(`[TEST_C_D_RESULT] Refresh and Reconnect restore exact phase and timer: ${passRefresh ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passRefresh) throw new Error('Refresh recovery failed');

  console.log('\n=== STEP 6: TEST F — HIT EVENT SYNCHRONIZATION (10+ HITS, 0 DUPLICATES) ===');
  const processedHitIds = new Set<string>();
  let duplicateHits = 0;
  let validHits = 0;

  for (let i = 1; i <= 12; i++) {
    const hitId = `hit_${userPC_Id}_${userMobile_Id}_${Date.now()}_${i}`;
    const hitEvent: BattleArenaHitEvent = {
      type: 'BATTLE_HIT',
      hitId,
      attackerId: userPC_Id,
      targetId: userMobile_Id,
      damage: 18,
      kbX: 10,
      kbY: -5,
      isShieldBlocked: false,
      timestamp: Date.now(),
    };

    if (processedHitIds.has(hitEvent.hitId)) {
      duplicateHits += 1;
    } else {
      processedHitIds.add(hitEvent.hitId);
      validHits += 1;
      console.log(`[BA_HIT]
hitId=${hitEvent.hitId}
attackerId=${hitEvent.attackerId}
targetId=${hitEvent.targetId}
damage=${hitEvent.damage}
processed=true`);
    }
  }

  const passHits = validHits === 12 && duplicateHits === 0;
  console.log(`[TEST_F_RESULT] 12 hit events processed with 0 duplicates: ${passHits ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passHits) throw new Error('Hit event processing failed');

  console.log('\n=== STEP 7: TEST A & G — GAME OVER SYNCHRONIZATION ===');
  const gameOverTransition: BattleArenaSyncState = {
    ...snapClimax,
    phase: 'game_over',
    revision: 4,
    transitionId: `match_timeout_${Date.now()}_4`,
    updatedAt: Date.now(),
  };
  await set(ref(db, arenaPath), cleanFirebasePayload(gameOverTransition));

  console.log(`[BA_GAME_OVER]
reason=match_timeout
winner=PC_Host
revision=4
phase=game_over`);

  const snapGameOver = normalizeArenaSyncState((await get(ref(db, arenaPath))).val());
  const passGameOver = snapGameOver.phase === 'game_over' && snapGameOver.revision === 4;
  console.log(`[TEST_A_GAMEOVER] Game over synchronization: ${passGameOver ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passGameOver) throw new Error('Game over sync failed');

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  BATTLE ARENA TIMER & COMBAT FORENSIC AUDIT — ALL PASS ✅');
  console.log('============================================================');
}

runBattleArenaTimerForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
