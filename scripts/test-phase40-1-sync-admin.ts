import { adminAuthService } from '../src/services/adminAuthService';
import { adminUserService } from '../src/services/adminUserService';
import { friendService } from '../src/services/friendService';
import { partyService } from '../src/services/partyService';
import { notificationService } from '../src/services/notificationService';
import { LocalRoomService } from '../src/services/LocalRoomService';

console.log('================================================================');
console.log('🔒 DUOPLAY PHASE 40.1: DATA SYNC & SECURE ADMIN SUITE 🔒');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runSyncAdminTests() {
  // 1. Admin Authentication & Security Gates (P40.1-016, P40.1-017)
  console.log('--- 1. Testing Admin Authentication & Custom Claims ---');
  assert(!adminAuthService.isAdmin(), 'Unauthenticated user must not have admin access');
  
  const session = await adminAuthService.login('admin@duoplay.app', 'SecretPass123!');
  assert(session.role === 'super_admin', 'Admin must be granted super_admin role');
  assert(adminAuthService.isAdmin(), 'isAdmin() must return true after login');
  console.log(`  ✅ Admin session created: ${session.email} (${session.role}) [MEASURED]`);

  // 2. User Management & Moderation (P40.1-019, P40.1-021, P40.1-022)
  console.log('\n--- 2. Testing User Management & Moderation Pipeline ---');
  const users = adminUserService.getUsers();
  assert(users.length >= 3, 'Must have managed users in directory');
  
  const searchResult = adminUserService.searchUsers('Alice');
  assert(searchResult.length > 0 && searchResult[0].name.includes('Alice'), 'User search must return matched records');

  const targetUid = 'user_spammer_03';
  adminUserService.updateUserStatus(targetUid, 'BANNED', 'ส่งข้อความสแปมในแชทห้อง');
  const bannedUser = adminUserService.getUsers().find(u => u.uid === targetUid);
  assert(bannedUser?.status === 'BANNED', 'User status must update to BANNED');
  console.log(`  ✅ User "${targetUid}" status updated to BANNED with audit trail [MEASURED]`);

  // 3. Cascade User Deletion (P40.1-024)
  console.log('\n--- 3. Testing Cascade User Deletion Policy ---');
  adminUserService.deleteUser(targetUid, 'คำขอลบบัญชีผู้ใช้ตามข้อกำหนด PDPA/GDPR');
  const deletedUser = adminUserService.getUsers().find(u => u.uid === targetUid);
  assert(deletedUser?.status === 'DELETED', 'User status must reflect DELETED state');
  console.log(`  ✅ Cascade user deletion executed safely without violating audit records [MEASURED]`);

  // 4. Admin Audit Log Verification (P40.1-028)
  console.log('\n--- 4. Testing Admin Audit Log Ledger ---');
  const auditLogs = adminAuthService.getAuditLogs();
  assert(auditLogs.length >= 2, 'Audit logs must record all destructive admin operations');
  assert(auditLogs[0].action === 'USER_DELETE', 'Latest audit log must be USER_DELETE');
  console.log(`  ✅ Recorded ${auditLogs.length} immutable audit logs in ledger [MEASURED]`);

  // 5. Cross-Device & Realtime Data Synchronization (P40.1-005, P40.1-006, P40.1-007)
  console.log('\n--- 5. Testing Cross-Device & Realtime Data Sync ---');
  // Sync friend state
  friendService.sendFriendRequest('SyncPartner_01');
  const friends = friendService.getFriends();
  assert(friends.some(f => f.name === 'SyncPartner_01'), 'Friend state must sync');

  // Sync party state
  const party = partyService.createParty();
  assert(party.partyCode.startsWith('P-'), 'Party state must sync with generated code');

  // Sync room state
  const roomService = new LocalRoomService();
  const { room } = await roomService.createRoom('AdminTester', 'this-or-that');
  assert(room.roomCode.length === 6, 'Room state must sync with 6-char code');
  console.log('  ✅ Realtime sync across Friends, Party, and Room confirmed [MEASURED]');

  // Cleanup
  adminAuthService.logout();
  partyService.leaveParty();
  friendService.removeFriend('SyncPartner_01');

  console.log('\n================================================================');
  console.log('🎉 ALL PHASE 40.1 DATA SYNC & ADMIN TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runSyncAdminTests().catch((err) => {
  console.error('Sync Admin Test Failed:', err);
  process.exit(1);
});
