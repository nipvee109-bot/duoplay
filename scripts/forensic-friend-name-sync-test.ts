import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, remove, onValue, off } from 'firebase/database';
import { getCanonicalUserId, sanitizeFirebaseKey } from '../src/utils/identity';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDummyKeyForLocalDev_1234567890abcdef',
  authDomain: 'time-banana.firebaseapp.com',
  databaseURL: 'https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'time-banana',
  storageBucket: 'time-banana.appspot.com',
  messagingSenderId: '100000000000',
  appId: '1:100000000000:web:1234567890abcdef',
};

async function runFriendNameSyncForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — REALTIME FRIEND NAME SYNC FORENSIC');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const userA_Id = 'u_sync_user_a';
  let userA_Name = 'Alice';
  const userB_Id = 'u_sync_user_b';
  const userB_Name = 'Bob';

  const userA_Key = sanitizeFirebaseKey(userA_Id);
  const userB_Key = sanitizeFirebaseKey(userB_Id);

  console.log('=== STEP 1: INITIALIZE USERS AND FRIENDSHIP ===');
  await set(ref(db, `users/${userA_Key}`), { userId: userA_Id, name: userA_Name, avatar: '🐱', level: 5, updatedAt: Date.now() });
  await set(ref(db, `users/${userB_Key}`), { userId: userB_Id, name: userB_Name, avatar: '🐶', level: 10, updatedAt: Date.now() });

  const initialFriendRecordOnB = {
    userId: userA_Id,
    name: userA_Name, // "Alice"
    avatar: '🐱',
    level: 5,
    status: 'online',
    addedAt: Date.now()
  };
  await set(ref(db, `friends/${userB_Key}/${userA_Key}`), initialFriendRecordOnB);
  console.log(`[FRIEND_CREATED] friends/${userB_Key}/${userA_Key} contains name=${userA_Name}`);

  console.log('\n=== STEP 2: USER B STARTS REALTIME FRIEND & PROFILE SUBSCRIBER ===');
  let currentFriendsOnB: any[] = [];
  let userProfileUnsub: any = null;

  const friendsRefB = ref(db, `friends/${userB_Key}`);
  const friendsListenerB = onValue(friendsRefB, (snapshot) => {
    if (snapshot.exists()) {
      const list: any[] = Object.values(snapshot.val());
      currentFriendsOnB = list;

      // Attach profile subscriber for each friend (mirroring friendService.subscribeFriends)
      list.forEach((f) => {
        const friendKey = sanitizeFirebaseKey(f.userId || f.name);
        if (!userProfileUnsub) {
          const profileRef = ref(db, `users/${friendKey}`);
          userProfileUnsub = onValue(profileRef, (userSnap) => {
            if (userSnap.exists()) {
              const val = userSnap.val();
              if (val && val.name) {
                currentFriendsOnB = currentFriendsOnB.map((existing) =>
                  existing.userId === f.userId ? { ...existing, name: val.name } : existing
                );
                console.log(`[REALTIME_SYNC_TRIGGERED] User B sees Friend A name updated to "${val.name}"`);
              }
            }
          });
        }
      });
    }
  });

  // Verify initial state
  await new Promise((r) => setTimeout(r, 600));
  console.log(`[INITIAL_CHECK] Friend name on B: "${currentFriendsOnB[0]?.name}" (Expected: "Alice")`);
  if (currentFriendsOnB[0]?.name !== 'Alice') {
    throw new Error('Initial friend name does not match');
  }

  console.log('\n=== STEP 3: USER A CHANGES NAME: "Alice" → "Alice_New" ===');
  userA_Name = 'Alice_New';
  await set(ref(db, `users/${userA_Key}`), { userId: userA_Id, name: userA_Name, avatar: '🐱', level: 5, updatedAt: Date.now() });

  // Wait 1s for realtime sync to trigger on User B
  await new Promise((r) => setTimeout(r, 1000));
  console.log(`[VERIFY_1] Friend name on B: "${currentFriendsOnB[0]?.name}" (Expected: "Alice_New")`);
  if (currentFriendsOnB[0]?.name !== 'Alice_New') {
    throw new Error('Failed to update friend display name to Alice_New in real time');
  }
  console.log('STEP 3: PASS ✅');

  console.log('\n=== STEP 4: USER A CHANGES NAME AGAIN: "Alice_New" → "Alice_Final" ===');
  userA_Name = 'Alice_Final';
  await set(ref(db, `users/${userA_Key}`), { userId: userA_Id, name: userA_Name, avatar: '🐱', level: 5, updatedAt: Date.now() });

  // Wait 1s for realtime sync to trigger on User B
  await new Promise((r) => setTimeout(r, 1000));
  console.log(`[VERIFY_2] Friend name on B: "${currentFriendsOnB[0]?.name}" (Expected: "Alice_Final")`);
  if (currentFriendsOnB[0]?.name !== 'Alice_Final') {
    throw new Error('Failed to update friend display name to Alice_Final in real time');
  }
  console.log('STEP 4: PASS ✅');

  // Cleanup
  off(friendsRefB, 'value', friendsListenerB);
  if (userProfileUnsub) {
    off(ref(db, `users/${userA_Key}`), 'value', userProfileUnsub);
  }

  await Promise.all([
    remove(ref(db, `users/${userA_Key}`)),
    remove(ref(db, `users/${userB_Key}`)),
    remove(ref(db, `friends/${userB_Key}`)),
  ]);

  console.log('\n============================================================');
  console.log('  FRIEND NAME SYNC FORENSIC COMPLETE — ALL PASS ✅');
  console.log('============================================================');
}

runFriendNameSyncForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
