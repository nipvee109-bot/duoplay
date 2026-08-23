import { getSharedFirebase } from '../../src/services/firebaseClient';

async function auditLiveRooms() {
  const fb = getSharedFirebase();
  if (!fb) {
    console.error('Firebase client unavailable');
    process.exit(1);
  }

  console.log('=== AUDITING LIVE FIREBASE STATE ===');
  
  const pubSnap = await fb.get(fb.ref(fb.db, 'publicRooms'));
  const pubVal = pubSnap.exists() ? pubSnap.val() : {};
  const pubKeys = Object.keys(pubVal);
  console.log(`Found ${pubKeys.length} publicRooms in Firebase.\n`);

  let staleCount = 0;
  let validCount = 0;
  const staleRoomIds: string[] = [];

  for (const [roomId, pRoom] of Object.entries<any>(pubVal)) {
    let parentRoom: any = null;
    try {
      const rSnap = await fb.get(fb.ref(fb.db, `rooms/${roomId}`));
      if (rSnap.exists()) {
        parentRoom = rSnap.val();
      }
    } catch (e: any) {
      console.warn(`Error reading room ${roomId}:`, e?.message);
    }

    const isMissing = !parentRoom;
    const isFinished = parentRoom?.status === 'finished' || pRoom?.status === 'finished';
    const isPlaying = parentRoom?.status === 'playing' || pRoom?.status === 'playing';
    const ageHours = (Date.now() - (pRoom.updatedAt || pRoom.createdAt || 0)) / (1000 * 3600);
    const isExpired = ageHours > 3;

    const isStale = isMissing || isFinished || isPlaying || isExpired;

    console.log(`[PUBLIC_ROOM] roomId=${roomId} roomCode=${pRoom.roomCode} host=${pRoom.hostName} pStatus=${pRoom.status} age=${ageHours.toFixed(2)}h parentExists=${!isMissing} parentStatus=${parentRoom?.status} playerCount=${pRoom.playerCount} -> ${isStale ? '❌ STALE' : '✅ VALID'}`);
    
    if (isStale) {
      staleCount++;
      staleRoomIds.push(roomId);
    } else {
      validCount++;
    }
  }

  console.log(`\nSummary: Total=${pubKeys.length}, Valid=${validCount}, Stale=${staleCount}`);
  console.log('Stale room IDs:', staleRoomIds);
  process.exit(0);
}

auditLiveRooms();
