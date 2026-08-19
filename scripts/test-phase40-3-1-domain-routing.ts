import fs from 'fs';
import path from 'path';

console.log('================================================================');
console.log('🌐 DUOPLAY PHASE 40.3.1: DOMAIN, SPA ROUTING & ADMIN ACCESS 🌐');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runDomainRoutingTests() {
  // 1. SPA Redirect Configuration Audit (D40.9)
  console.log('--- 1. Testing SPA Redirect Rules & Hosting Config ---');
  const redirectsPath = path.resolve(process.cwd(), 'public/_redirects');
  assert(fs.existsSync(redirectsPath), 'public/_redirects must exist for Netlify SPA routing');
  const redirectsContent = fs.readFileSync(redirectsPath, 'utf8');
  assert(redirectsContent.includes('/index.html'), '_redirects must redirect all paths to /index.html');
  console.log('  ✅ public/_redirects verified (/* -> /index.html 200)');

  const netlifyTomlPath = path.resolve(process.cwd(), 'netlify.toml');
  assert(fs.existsSync(netlifyTomlPath), 'netlify.toml must exist');
  const netlifyContent = fs.readFileSync(netlifyTomlPath, 'utf8');
  assert(netlifyContent.includes('to = "/index.html"'), 'netlify.toml must specify SPA redirect to /index.html');
  console.log('  ✅ netlify.toml verified with SPA fallback');

  // 2. Production Build Artifacts Audit (D40.3, D40.4)
  console.log('\n--- 2. Testing Production Distribution Bundle ---');
  const distHtmlPath = path.resolve(process.cwd(), 'dist/index.html');
  assert(fs.existsSync(distHtmlPath), 'dist/index.html must exist after build');
  
  const distAssetsPath = path.resolve(process.cwd(), 'dist/assets');
  assert(fs.existsSync(distAssetsPath), 'dist/assets must exist');
  const assetFiles = fs.readdirSync(distAssetsPath);
  
  const hasAdminLoginChunk = assetFiles.some(f => f.startsWith('AdminLogin-'));
  const hasAdminDashboardChunk = assetFiles.some(f => f.startsWith('AdminDashboard-'));
  assert(hasAdminLoginChunk, 'dist/assets must contain compiled AdminLogin chunk');
  assert(hasAdminDashboardChunk, 'dist/assets must contain compiled AdminDashboard chunk');
  console.log(`  ✅ Production bundle verified with compiled AdminLogin and AdminDashboard chunks (${assetFiles.length} asset chunks)`);

  // 3. SPA Route Definitions Audit (D40.10, D40.13, D40.14)
  console.log('\n--- 3. Testing SPA Route Tree in App.tsx ---');
  const appPath = path.resolve(process.cwd(), 'src/App.tsx');
  const appContent = fs.readFileSync(appPath, 'utf8');
  assert(appContent.includes('path="admin/login"'), 'App.tsx must define admin/login route');
  assert(appContent.includes('path="admin"'), 'App.tsx must define admin dashboard route');
  assert(appContent.includes('path="friends"'), 'App.tsx must define friends route');
  assert(appContent.includes('path="games"'), 'App.tsx must define games route');
  console.log('  ✅ Route definitions verified: /admin/login, /admin, /friends, /games');

  console.log('\n================================================================');
  console.log('🎉 ALL PHASE 40.3.1 DOMAIN & SPA ROUTING TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runDomainRoutingTests().catch((err) => {
  console.error('Domain Routing Test Failed:', err);
  process.exit(1);
});
