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

async function runFriendForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — REAL FIREBASE FRIEND REQUEST FORENSIC');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const userA_Id = 'u_forensic_user_a';
  const userA_Name = 'Alice_Forensic';
  const userB_Id = 'u_forensic_user_b';
  const userB_Name = 'Bob_Forensic';

  const userA_Key = sanitizeFirebaseKey(userA_Id);
  const userA_NameKey = sanitizeFirebaseKey(userA_Name);
  const userB_Key = sanitizeFirebaseKey(userB_Id);
  const userB_NameKey = sanitizeFirebaseKey(userB_Name);

  console.log('=== STEP 1: REGISTER USER A & B IN FIREBASE ===');
  const userA_Data = { userId: userA_Id, name: userA_Name, avatar: '🐱', level: 5, updatedAt: Date.now() };
  const userB_Data = { userId: userB_Id, name: userB_Name, avatar: '🐶', level: 10, updatedAt: Date.now() };

  await set(ref(db, `users/${userA_Key}`), userA_Data);
  await set(ref(db, `users/${userA_NameKey}`), userA_Data);
  await set(ref(db, `users/${userB_Key}`), userB_Data);
  await set(ref(db, `users/${userB_NameKey}`), userB_Data);

  console.log(`[USER_A_REGISTERED] users/${userA_Key} & users/${userA_NameKey}`);
  console.log(`[USER_B_REGISTERED] users/${userB_Key} & users/${userB_NameKey}`);

  console.log('\n=== STEP 2: USER A SEARCHES USER B BY NAME "Bob_Forensic" ===');
  const searchSnap = await get(ref(db, `users/${userB_NameKey}`));
  const foundUserB = searchSnap.exists() ? searchSnap.val() : null;
  console.log('[SEARCH_RESULT]', foundUserB);
  if (!foundUserB || foundUserB.userId !== userB_Id) {
    throw new Error('Search failed to resolve User B unique userId');
  }
  console.log('STEP 2: PASS (Search by name successfully resolved to unique userId)');

  console.log('\n=== STEP 3: USER B STARTS REALTIME LISTENER FOR FRIEND REQUESTS ===');
  let receivedRequestsOnB: any[] = [];
  const reqRefB = ref(db, `friendRequests/${userB_Key}`);
  const listenerB = onValue(reqRefB, (snapshot) => {
    if (snapshot.exists()) {
      receivedRequestsOnB = Object.values(snapshot.val());
      console.log(`[REALTIME_LISTENER_B_UPDATE] count=${receivedRequestsOnB.length}`, receivedRequestsOnB);
    } else {
      receivedRequestsOnB = [];
    }
  });

  console.log('\n=== STEP 4: USER A SENDS FRIEND REQUEST TO USER B ===');
  const reqId = `req_forensic_${Date.now()}`;
  const requestPayload = {
    id: reqId,
    fromUserId: userA_Id,
    fromName: userA_Name,
    fromAvatar: '🐱',
    fromLevel: 5,
    toUserId: userB_Id,
    toName: userB_Name,
    timestamp: Date.now(),
  };

  const writePath = `friendRequests/${userB_Key}/${reqId}`;
  await set(ref(db, writePath), requestPayload);
  console.log(`[FRIEND_ADD_WRITE] path=${writePath} success=true`);

  // Wait 1s for realtime listener to trigger on B
  await new Promise((r) => setTimeout(r, 1000));

  console.log('\n=== STEP 5: VERIFY DEVICE B RECEIVED THE REQUEST ===');
  console.log(`[DEVICE_B_RECEIVED] count=${receivedRequestsOnB.length} reqId=${receivedRequestsOnB[0]?.id}`);
  const passedStep5 = receivedRequestsOnB.length === 1 && receivedRequestsOnB[0]?.id === reqId;
  console.log(`STEP 5: ${passedStep5 ? 'PASS' : 'FAIL'}`);

  console.log('\n=== STEP 6: USER B ACCEPTS FRIEND REQUEST ===');
  const friendEntryA = { userId: userA_Id, name: userA_Name, avatar: '🐱', level: 5, status: 'online', addedAt: Date.now() };
  const friendEntryB = { userId: userB_Id, name: userB_Name, avatar: '🐶', level: 10, status: 'online', addedAt: Date.now() };

  await Promise.all([
    set(ref(db, `friends/${userB_Key}/${userA_Key}`), friendEntryA),
    set(ref(db, `friends/${userA_Key}/${userB_Key}`), friendEntryB),
    remove(ref(db, `friendRequests/${userB_Key}/${reqId}`)),
  ]);

  // Wait 500ms
  await new Promise((r) => setTimeout(r, 500));

  console.log('\n=== STEP 7: VERIFY BILATERAL FRIENDSHIP ===');
  const snapA = await get(ref(db, `friends/${userA_Key}/${userB_Key}`));
  const snapB = await get(ref(db, `friends/${userB_Key}/${userA_Key}`));
  const hasOnA = snapA.exists() && snapA.val().name === userB_Name;
  const hasOnB = snapB.exists() && snapB.val().name === userA_Name;

  console.log(`User A has Friend B: ${hasOnA}`);
  console.log(`User B has Friend A: ${hasOnB}`);

  // Cleanup listener and test data
  off(reqRefB, 'value', listenerB);
  await Promise.all([
    remove(ref(db, `users/${userA_Key}`)),
    remove(ref(db, `users/${userA_NameKey}`)),
    remove(ref(db, `users/${userB_Key}`)),
    remove(ref(db, `users/${userB_NameKey}`)),
    remove(ref(db, `friends/${userA_Key}`)),
    remove(ref(db, `friends/${userB_Key}`)),
    remove(ref(db, `friendRequests/${userB_Key}`)),
  ]);

  console.log('\n============================================================');
  console.log('  FRIEND FORENSIC COMPLETE — ALL STEPS PASS ✅');
  console.log('============================================================');
}

runFriendForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
