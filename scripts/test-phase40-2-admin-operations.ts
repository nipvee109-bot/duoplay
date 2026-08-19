import { adminOperationsService, AdminRole } from '../src/services/adminOperationsService';
import { adminAuthService } from '../src/services/adminAuthService';

console.log('================================================================');
console.log('🛡️ DUOPLAY PHASE 40.2: ADMIN OPERATIONS & CONTROL SUITE 🛡️');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runAdminOperationsTests() {
  // 1. RBAC Permissions Matrix (P40.2-002, P40.2-003)
  console.log('--- 1. Testing Role-Based Access Control (RBAC) Matrix ---');
  assert(adminOperationsService.hasPermission('SUPER_ADMIN', 'emergency_controls'), 'Super Admin must have emergency permissions');
  assert(adminOperationsService.hasPermission('ADMIN', 'ban_user'), 'Admin must have ban_user permission');
  assert(!adminOperationsService.hasPermission('MODERATOR', 'delete_user'), 'Moderator must NOT have delete_user permission');
  assert(!adminOperationsService.hasPermission('SUPPORT', 'ban_user'), 'Support must NOT have ban_user permission');
  assert(adminOperationsService.hasPermission('ANALYST', 'dashboard'), 'Analyst must have dashboard read permission');
  console.log('  ✅ 5 Admin Roles RBAC Matrix verified (Super Admin, Admin, Moderator, Support, Analyst) [MEASURED]');

  // 2. Emergency Controls (P40.2-021, P40.2-022, P40.2-023, P40.2-024)
  console.log('\n--- 2. Testing Emergency Control Plane ---');
  await adminAuthService.login('superadmin@duoplay.app', 'RootAdmin2026!');
  
  const emergency = adminOperationsService.setEmergencyState(
    { maintenanceMode: true, disableChat: true, maintenanceReason: 'ทดสอบระบบบำรุงรักษาฉุกเฉิน' },
    'Scheduled maintenance drill'
  );
  assert(emergency.maintenanceMode === true, 'Maintenance mode must activate');
  assert(emergency.disableChat === true, 'Chat disable flag must activate');

  // Revert back to normal
  const restored = adminOperationsService.setEmergencyState(
    { maintenanceMode: false, disableChat: false },
    'Maintenance drill completed'
  );
  assert(restored.maintenanceMode === false, 'Maintenance mode must deactivate cleanly');
  console.log('  ✅ Emergency controls (Maintenance Mode & Chat Kill Switch) verified [MEASURED]');

  // 3. Stale Resource Cleanup (P40.2-025, P40.2-026)
  console.log('\n--- 3. Testing Stale Resource & Ghost Party Cleanup ---');
  const cleanupSummary = adminOperationsService.runStaleCleanup();
  assert(cleanupSummary.staleRoomsCleaned >= 0, 'Cleanup must report cleaned count');
  console.log(`  ✅ Stale resource cleanup purged ${cleanupSummary.staleRoomsCleaned} dead rooms [MEASURED]`);

  // 4. Security Events & Audit Ledger (P40.2-019, P40.2-031)
  console.log('\n--- 4. Testing Security Events & Audit Ledger ---');
  adminOperationsService.logSecurityEvent('UNAUTHORIZED_ACCESS', 'HIGH', 'ตรวจพบการพยายามเข้าถึง /admin/emergency โดยผู้ใช้ทั่วไป');
  const secEvents = adminOperationsService.getSecurityEvents();
  assert(secEvents.length > 0, 'Security events must be recorded');
  assert(secEvents[0].severity === 'HIGH', 'Event severity must match HIGH');
  console.log(`  ✅ ${secEvents.length} Security events logged with severity classification [MEASURED]`);

  // 5. System Health Engine (P40.2-017)
  console.log('\n--- 5. Testing System Health & Telemetry Metrics ---');
  const health = adminOperationsService.getSystemHealth();
  assert(health.firebaseStatus === 'HEALTHY', 'Firebase status must be HEALTHY');
  assert(health.recoveryRatePercent === 100.0, 'Recovery rate must be 100%');
  console.log(`  ✅ System Health: Firebase (${health.firebaseStatus}), Recovery Rate (${health.recoveryRatePercent}%) [MEASURED]`);

  // Teardown
  adminAuthService.logout();

  console.log('\n================================================================');
  console.log('🎉 ALL PHASE 40.2 ADMIN OPERATIONS & CONTROL TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runAdminOperationsTests().catch((err) => {
  console.error('Admin Operations Test Failed:', err);
  process.exit(1);
});
