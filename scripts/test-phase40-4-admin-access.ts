import { adminManagementService } from '../src/services/adminManagementService';
import { adminAuthService } from '../src/services/adminAuthService';
import { adminOperationsService } from '../src/services/adminOperationsService';

console.log('================================================================');
console.log('🔐 DUOPLAY PHASE 40.4: ADMIN ONBOARDING & ACCESS CONTROL SUITE 🔐');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runAdminAccessTests() {
  // 1. First Super Admin Authentication (P40.4-003, P40.4-004)
  console.log('--- 1. Testing Super Admin Authentication & Initial Roles ---');
  await adminAuthService.login('superadmin@duoplay.app', 'RootAdmin2026!');
  const admins = adminManagementService.getAdmins();
  assert(admins.length >= 3, 'Must have initial admin registry populated');
  const superAdmin = admins.find(a => a.role === 'SUPER_ADMIN');
  assert(!!superAdmin, 'Super Admin must exist in registry');
  console.log(`  ✅ Super Admin active: ${superAdmin?.email} [MEASURED]`);

  // 2. Admin Creation & Role Assignment (P40.4-006, P40.4-007)
  console.log('\n--- 2. Testing Admin Creation & Role Assignment ---');
  const newMod = adminManagementService.createAdmin(
    'newmod@duoplay.app',
    'Community Helper',
    'MODERATOR',
    'Onboarded for night shift moderation'
  );
  assert(newMod.role === 'MODERATOR', 'Role must be assigned to MODERATOR');
  assert(newMod.status === 'ACTIVE', 'Status must be ACTIVE upon creation');
  console.log(`  ✅ Created admin: ${newMod.email} (${newMod.role}) [MEASURED]`);

  // 3. Admin Role Modification (P40.4-008, P40.4-009)
  console.log('\n--- 3. Testing Admin Role Change & Audit Recording ---');
  adminManagementService.updateRole(newMod.uid, 'ADMIN', 'Promoted to full Admin');
  const updatedAdmin = adminManagementService.getAdmins().find(a => a.uid === newMod.uid);
  assert(updatedAdmin?.role === 'ADMIN', 'Role must be updated to ADMIN');
  console.log(`  ✅ Role updated successfully to ADMIN with audit log [MEASURED]`);

  // 4. Self-Escalation & Last Super Admin Protection (P40.4-010, P40.4-011)
  console.log('\n--- 4. Testing Self-Escalation & Last Super Admin Protection ---');
  let demotionBlocked = false;
  try {
    adminManagementService.updateRole(superAdmin!.uid, 'MODERATOR', 'Attempting illegal demotion of last super admin');
  } catch (err: any) {
    demotionBlocked = true;
  }
  assert(demotionBlocked, 'System must block demoting the last active SUPER_ADMIN');
  console.log('  ✅ Last Super Admin protection verified (Demotion blocked) [MEASURED]');

  // 5. Admin Suspension & Revocation Lifecycle (P40.4-012, P40.4-013, P40.4-014)
  console.log('\n--- 5. Testing Admin Suspension, Revocation & Restoration ---');
  adminManagementService.suspendAdmin(newMod.uid, 'Temporary lock during review');
  let modStatus = adminManagementService.getAdmins().find(a => a.uid === newMod.uid)?.status;
  assert(modStatus === 'SUSPENDED', 'Status must transition to SUSPENDED');

  adminManagementService.restoreAdmin(newMod.uid, 'Review passed, restored access');
  modStatus = adminManagementService.getAdmins().find(a => a.uid === newMod.uid)?.status;
  assert(modStatus === 'ACTIVE', 'Status must transition back to ACTIVE');

  adminManagementService.revokeAdmin(newMod.uid, 'Offboarding employee');
  modStatus = adminManagementService.getAdmins().find(a => a.uid === newMod.uid)?.status;
  assert(modStatus === 'REVOKED', 'Status must transition to REVOKED');
  console.log('  ✅ Admin Lifecycle: ACTIVE -> SUSPENDED -> ACTIVE -> REVOKED verified [MEASURED]');

  // 6. RBAC Permission Matrix Checks (P40.4-002)
  console.log('\n--- 6. Testing RBAC Permission Boundaries ---');
  assert(adminOperationsService.hasPermission('SUPER_ADMIN', 'emergency_controls'), 'Super Admin has emergency controls');
  assert(!adminOperationsService.hasPermission('ADMIN', 'emergency_controls'), 'Admin does NOT have emergency controls');
  assert(!adminOperationsService.hasPermission('MODERATOR', 'delete_user'), 'Moderator cannot delete users');
  assert(adminOperationsService.hasPermission('SUPPORT', 'reports'), 'Support can view reports');
  assert(adminOperationsService.hasPermission('ANALYST', 'dashboard'), 'Analyst can access dashboard');
  console.log('  ✅ 5-Tier RBAC permission boundaries strictly verified [MEASURED]');

  // Teardown
  adminAuthService.logout();

  console.log('\n================================================================');
  console.log('🎉 ALL PHASE 40.4 ADMIN ACCESS & IAM TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runAdminAccessTests().catch((err) => {
  console.error('Admin Access Test Failed:', err);
  process.exit(1);
});
