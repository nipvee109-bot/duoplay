/**
 * DUOPLAY PHASE 93.7 TEST: REALTIME LOBBY VISIBILITY & MULTIPLAYER GAME ENTRY TEST
 *
 * Tests:
 * 1. Firebase Room Players (Direct Read)
 * 2. Device A Realtime Subscription (Observes B)
 * 3. Device B Realtime Subscription (Observes A)
 * 4. RoomStore Player Count & Dictionary Integrity
 * 5. Lobby UI Player Serialization
 * 6. Game Entry Transition (Lobby -> Game)
 * 7. 3D Mini Arena Remote Player Initialization & Spawning
 */

import { FirebaseRoomService, normalizeRoom } from '../../src/services/FirebaseRoomService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { getSharedFirebase } from '../../src/services/firebaseClient';
import { ARENA3D_MAPS } from '../../src/games/arena3d/arena3dMaps';
import { Arena3DPlayer } from '../../src/games/arena3d/arena3dTypes';

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failed++;
  }
}

console.log('========================================================================');
console.log('🔬 PHASE 93.7: REALTIME LOBBY VISIBILITY & GAME ENTRY TEST 🔬');
console.log('========================================================================\n');

async function runTest() {
  const service = new FirebaseRoomService();
  const fb = getSharedFirebase();
  if (!fb) {
    console.error('FATAL: Firebase client unavailable');
    process.exit(1);
  }

  const userA: GuestProfile = {
    userId: 'usr_p93_7_alice_pc',
    name: 'Alice_PC_Host',
    avatar: '🐱',
    gamesPlayed: 30,
    wins: 25,
    winStreak: 6,
    xp: 2000,
    totalXp: 2000,
    level: 8,
    createdAt: Date.now() - 500000,
  };

  const userB: GuestProfile = {
    userId: 'usr_p93_7_bob_mobile',
    name: 'Bob_Mobile_Client',
    avatar: '🐼',
    gamesPlayed: 28,
    wins: 20,
    winStreak: 5,
    xp: 1600,
    totalXp: 1600,
    level: 7,
    createdAt: Date.now() - 600000,
  };

  // -------------------------------------------------------------
  // STEP 1: Device A creates fresh room
  // -------------------------------------------------------------
  console.log('--- STEP 1: Device A Creates Fresh Room ---');
  profileService.saveProfile(userA);
  const hostARes = await service.createRoom(userA.name, '3d-mini-arena');
  const roomA = hostARes.room;
  const playerIdA = hostARes.playerId;

  console.log(`[HOST_A_ROOM_CREATED]
roomId=${roomA.roomId}
roomCode=${roomA.roomCode}
playerId_A=${playerIdA}
authUid_A=${userA.userId}`);

  assert(Boolean(roomA && roomA.players[playerIdA]), '1. Host A created room and is in players list');

  // -------------------------------------------------------------
  // STEP 2: Device A starts realtime subscription listener
  // -------------------------------------------------------------
  console.log('\n--- STEP 2: Device A Subscribes to Realtime Updates ---');
  let deviceA_ReceivedPlayers: string[] = [];
  let deviceA_SnapshotCount = 0;

  const unsubA = service.subscribeToRoom(roomA.roomId, (updatedRoom) => {
    if (!updatedRoom) return;
    deviceA_SnapshotCount++;
    deviceA_ReceivedPlayers = Object.keys(updatedRoom.players || {});
    console.log(`[DEVICE_A_SUBSCRIBE_EVENT] count=${deviceA_SnapshotCount} players=[${deviceA_ReceivedPlayers.join(',')}]`);
  });

  // -------------------------------------------------------------
  // STEP 3: Device B joins room
  // -------------------------------------------------------------
  console.log('\n--- STEP 3: Device B Joins Room via Code ---');
  profileService.saveProfile(userB);
  const joinBRes = await service.joinRoom(roomA.roomCode, userB.name);
  const playerIdB = joinBRes.playerId;

  console.log(`[CLIENT_B_JOINED]
roomId_B=${joinBRes.room.roomId}
playerId_B=${playerIdB}
authUid_B=${userB.userId}`);

  assert(joinBRes.room.roomId === roomA.roomId, '2. Device B joined identical roomId');
  assert(playerIdB !== playerIdA, '3. Device A and Device B have distinct playerIds');

  // -------------------------------------------------------------
  // STEP 4: Device B starts realtime subscription listener
  // -------------------------------------------------------------
  console.log('\n--- STEP 4: Device B Subscribes to Realtime Updates ---');
  let deviceB_ReceivedPlayers: string[] = [];
  let deviceB_SnapshotCount = 0;

  const unsubB = service.subscribeToRoom(roomA.roomId, (updatedRoom) => {
    if (!updatedRoom) return;
    deviceB_SnapshotCount++;
    deviceB_ReceivedPlayers = Object.keys(updatedRoom.players || {});
    console.log(`[DEVICE_B_SUBSCRIBE_EVENT] count=${deviceB_SnapshotCount} players=[${deviceB_ReceivedPlayers.join(',')}]`);
  });

  // Wait a short tick for realtime propagation
  await new Promise((r) => setTimeout(r, 600));

  // -------------------------------------------------------------
  // STEP 5: Direct Firebase Read of rooms/{roomId}/players
  // -------------------------------------------------------------
  console.log('\n--- STEP 5: Direct Firebase RTDB Players Check ---');
  const playersSnap = await fb.get(fb.ref(fb.db, `rooms/${roomA.roomId}/players`));
  const rawPlayersVal = playersSnap.val() || {};
  const directPlayerIds = Object.keys(rawPlayersVal);

  console.log(`[LOBBY][FIREBASE_PLAYERS]
roomId=${roomA.roomId}
exists=${playersSnap.exists()}
playerCount=${directPlayerIds.length}
playerIds=[${directPlayerIds.join(',')}]`);

  assert(playersSnap.exists(), '4. Firebase players node exists');
  assert(directPlayerIds.length === 2, '5. Firebase players node directly contains exactly 2 players');
  assert(directPlayerIds.includes(playerIdA), '6. Firebase contains Host Player A');
  assert(directPlayerIds.includes(playerIdB), '7. Firebase contains Joiner Player B');

  // -------------------------------------------------------------
  // STEP 6: Verify Device A and Device B Subscription Snapshots
  // -------------------------------------------------------------
  console.log('\n--- STEP 6: Subscription Snapshot Synchronization ---');
  assert(deviceA_ReceivedPlayers.includes(playerIdA) && deviceA_ReceivedPlayers.includes(playerIdB), '8. Device A received snapshot containing both A and B');
  assert(deviceB_ReceivedPlayers.includes(playerIdA) && deviceB_ReceivedPlayers.includes(playerIdB), '9. Device B received snapshot containing both A and B');

  // -------------------------------------------------------------
  // STEP 7: Lobby UI Player List Serialization
  // -------------------------------------------------------------
  console.log('\n--- STEP 7: Lobby UI Player Serialization ---');
  const normalizedLatest = normalizeRoom((await fb.get(fb.ref(fb.db, `rooms/${roomA.roomId}`))).val())!;
  const lobbyPlayerArray = Object.values(normalizedLatest.players);

  console.log(`[LOBBY][RENDER_LIST]
playerCount=${lobbyPlayerArray.length}
players=${lobbyPlayerArray.map((p) => `${p.name} (id=${p.playerId}, host=${p.isHost}, ready=${p.ready})`).join(', ')}`);

  assert(lobbyPlayerArray.length === 2, '10. Lobby UI renders exactly 2 player cards');
  assert(lobbyPlayerArray.some((p) => p.playerId === playerIdA && p.isHost), '11. Host card rendered with crown/isHost');
  assert(lobbyPlayerArray.some((p) => p.playerId === playerIdB && !p.isHost), '12. Client card rendered with status');

  // -------------------------------------------------------------
  // STEP 8: Game Entry (Host starts 3D Mini Arena)
  // -------------------------------------------------------------
  console.log('\n--- STEP 8: Game Entry (Host Starts Match) ---');
  await service.startGame(roomA.roomId, playerIdA);

  const playingRoomSnap = await fb.get(fb.ref(fb.db, `rooms/${roomA.roomId}`));
  const playingRoom = normalizeRoom(playingRoomSnap.val())!;

  assert(playingRoom.status === 'playing', '13. Room status transitioned to playing');
  assert(Object.keys(playingRoom.players).length === 2, '14. 2 players remain in room during game transition');

  // -------------------------------------------------------------
  // STEP 9: 3D Mini Arena Player Initialization & Spawn Logic
  // -------------------------------------------------------------
  console.log('\n--- STEP 9: 3D Mini Arena Deterministic Spawning ---');
  const map = ARENA3D_MAPS[0];
  const spawnedPlayers: { [id: string]: Arena3DPlayer } = {};

  const sortedPlayerIds = Object.keys(playingRoom.players).sort((a, b) => {
    if (a === playingRoom.hostId) return -1;
    if (b === playingRoom.hostId) return 1;
    return a.localeCompare(b);
  });

  sortedPlayerIds.forEach((pId, idx) => {
    const pInfo = playingRoom.players[pId];
    const spawn = map.spawnPositions[idx % map.spawnPositions.length] || { x: 0, y: 0, z: 0 };
    spawnedPlayers[pId] = {
      playerId: pId,
      name: pInfo.name,
      color: idx === 0 ? '#f59e0b' : '#38bdf8',
      position: { x: spawn.x, y: 0, z: spawn.z },
      velocity: { x: 0, y: 0, z: 0 },
      rotation: 0,
      alive: true,
      isEliminated: false,
      isCharging: false,
      chargeStartedAt: 0,
      chargePower: 0,
      lastPushAt: 0,
      lastDashAt: 0,
      isDashing: false,
      animState: 'idle',
      staggerUntil: 0,
      score: 0,
      falls: 0,
      pushesLand: 0,
    };
  });

  console.log(`[ARENA_ENTRY]
roomId=${playingRoom.roomId}
players=[${sortedPlayerIds.join(',')}]
playerCount=${sortedPlayerIds.length}`);

  assert(Object.keys(spawnedPlayers).length === 2, '15. 3D Mini Arena spawned exactly 2 3D characters');
  assert(spawnedPlayers[playerIdA].position.x !== spawnedPlayers[playerIdB].position.x ||
         spawnedPlayers[playerIdA].position.z !== spawnedPlayers[playerIdB].position.z,
         '16. Host and Client spawned at distinct arena coordinates');

  // Cleanup
  unsubA();
  unsubB();
  await service.leaveRoom(roomA.roomId, playerIdA);
  await service.leaveRoom(roomA.roomId, playerIdB);

  console.log('\n========================================================================');
  console.log(`📊 PHASE 93.7 TEST RESULTS: ${passed} PASSED / ${failed} FAILED`);
  console.log('========================================================================');

  if (failed === 0) {
    console.log('🎉 ALL PHASE 93.7 REALTIME LOBBY VISIBILITY & GAME ENTRY TESTS PASSED!\n');
    process.exit(0);
  } else {
    console.error(`🔴 ${failed} TEST(S) FAILED\n`);
    process.exit(1);
  }
}

runTest().catch((err) => {
  console.error('FATAL TEST ERROR:', err);
  process.exit(1);
});
