import { publicRoomService } from '../../src/services/publicRoomService';
import { getSharedFirebase } from '../../src/services/firebaseClient';

async function testReconcile() {
  const fb = getSharedFirebase()!;
  
  const snapBefore = await fb.get(fb.ref(fb.db, 'publicRooms'));
  const countBefore = snapBefore.exists() ? Object.keys(snapBefore.val()).length : 0;
  console.log(`[AUDIT] publicRooms count BEFORE reconcile: ${countBefore}`);

  const reconciled = await publicRoomService.reconcilePublicRooms();
  console.log(`[AUDIT] Valid publicRooms count returned: ${reconciled.length}`);

  // Give a small pause for async unpublish writes to complete
  await new Promise((resolve) => setTimeout(resolve, 1500));

  const snapAfter = await fb.get(fb.ref(fb.db, 'publicRooms'));
  const countAfter = snapAfter.exists() ? Object.keys(snapAfter.val()).length : 0;
  console.log(`[AUDIT] publicRooms count AFTER reconcile: ${countAfter}`);
  console.log(`[AUDIT] Removed stale rooms: ${countBefore - countAfter}`);

  process.exit(0);
}

testReconcile();
