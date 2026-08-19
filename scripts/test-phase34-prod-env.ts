import fs from 'fs';
import path from 'path';

console.log('================================================================');
console.log('🌐 DUOPLAY PHASE 34: PRODUCTION ENVIRONMENT & HOSTING AUDIT 🌐');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// 1. Audit Environment Variables
console.log('--- 1. Checking Environment Variables Configuration ---');
const envPath = path.resolve('.env.local');
const envExamplePath = path.resolve('.env.example');

assert(fs.existsSync(envPath), '.env.local must exist');
assert(fs.existsSync(envExamplePath), '.env.example must exist');

const envContent = fs.readFileSync(envPath, 'utf8');
assert(envContent.includes('VITE_FIREBASE_API_KEY'), 'VITE_FIREBASE_API_KEY must be defined');
assert(envContent.includes('VITE_FIREBASE_PROJECT_ID=time-banana'), 'VITE_FIREBASE_PROJECT_ID must match production project time-banana');
assert(envContent.includes('time-banana-default-rtdb.asia-southeast1.firebasedatabase.app'), 'VITE_FIREBASE_DATABASE_URL must point to production Asia-Southeast1 cluster');
console.log('  ✅ Production Firebase Project time-banana and Asia-Southeast1 Database URL confirmed');

// 2. Scan Client Code for Localhost / Emulator Injections
console.log('\n--- 2. Scanning Client Source Code for Unwanted Localhost / Emulator Dependencies ---');
const srcDir = path.resolve('src');
let invalidReferencesCount = 0;

function scanDir(dir: string) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDir(fullPath);
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      const text = fs.readFileSync(fullPath, 'utf8');
      // Look for hardcoded http://localhost or emulator URLs in production paths
      const lines = text.split('\n');
      lines.forEach((line, idx) => {
        if ((line.includes('http://localhost') || line.includes('127.0.0.1')) && !line.includes('window.location')) {
          console.error(`⚠️ Found local reference at ${fullPath}:${idx + 1}: ${line.trim()}`);
          invalidReferencesCount++;
        }
      });
    }
  }
}

scanDir(srcDir);
assert(invalidReferencesCount === 0, `Found ${invalidReferencesCount} invalid localhost/emulator references in src/`);
console.log('  ✅ Verified 0 hardcoded localhost/emulator URLs in production source code');

// 3. SPA Routing & Netlify Fallback Validation
console.log('\n--- 3. Checking SPA Redirects in netlify.toml ---');
const netlifyPath = path.resolve('netlify.toml');
assert(fs.existsSync(netlifyPath), 'netlify.toml must exist');
const netlifyContent = fs.readFileSync(netlifyPath, 'utf8');
assert(netlifyContent.includes('from = "/*"') && netlifyContent.includes('to = "/index.html"'), 'SPA 200 redirect to /index.html must be configured');
console.log('  ✅ Verified Netlify SPA 200 rewrite rule /* -> /index.html');

console.log('\n================================================================');
console.log('🎉 ALL PRODUCTION ENVIRONMENT CHECKS PASSED! 🎉');
console.log('================================================================\n');
