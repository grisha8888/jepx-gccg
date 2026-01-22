/**
 * Feature #141: Verify test user creation in database
 *
 * This script verifies that:
 * 1. Test user test@nocodegdn.com exists in the database
 * 2. The user has a properly hashed password
 * 3. The user's email is verified
 * 4. The password hash format is correct (salt:hash)
 */

import { execSync } from 'child_process';
import { writeFileSync } from 'fs';

function runQueryFile(sqlContent) {
  try {
    // Write query to temp file and execute it
    const tempFile = '/tmp/query-141.sql';
    writeFileSync(tempFile, sqlContent);
    const result = execSync(
      `docker exec -i jepx-postgres psql -U postgres -d jepx_shadow_trading -t < ${tempFile}`,
      { encoding: 'utf-8' }
    );
    return result.trim();
  } catch (error) {
    console.error('Query failed:', error.message);
    return null;
  }
}

function verifyFeature141() {
  console.log('=== Feature #141 Verification: Verify test user creation in database ===\n');

  let passCount = 0;
  let failCount = 0;

  // Step 1: Query for the test user
  console.log('Step 1: Querying for test user test@nocodegdn.com...');
  const userQuery = `
    SELECT u.id, u.name, u.email, u.email_verified
    FROM "user" AS u
    WHERE u.email = 'test@nocodegdn.com'
    LIMIT 1
  `;
  const userResult = runQueryFile(userQuery);

  if (!userResult || userResult.includes('(0 rows)')) {
    console.log('❌ FAIL: Test user not found in database\n');
    failCount++;
    return { passCount, failCount, total: 1 };
  }

  // Parse user data
  const userLines = userResult.split('\n').filter(l => l.trim() && !l.includes('---'));
  if (userLines.length === 0) {
    console.log('❌ FAIL: Could not parse user data\n');
    failCount++;
    return { passCount, failCount, total: 1 };
  }

  const userData = userLines[0].trim().split(/\s*\|\s*/);
  const [userId, userName, userEmail, emailVerified] = [
    userData[0],
    userData[1],
    userData[2],
    userData[3]
  ];

  console.log(`✅ PASS: Test user found with ID: ${userId}`);
  console.log(`   - Name: ${userName}`);
  console.log(`   - Email: ${userEmail}`);
  console.log(`   - Email Verified: ${emailVerified === 't' ? 'Yes' : 'No'}`);
  passCount++;

  // Step 2: Verify password hash exists
  console.log('\nStep 2: Verifying password hash exists...');
  const hashQuery = `
    SELECT a.password, LENGTH(a.password) as len
    FROM account AS a
    WHERE a.user_id = '${userId}'
  `;
  const hashResult = runQueryFile(hashQuery);

  if (!hashResult || hashResult.includes('(0 rows)')) {
    console.log('❌ FAIL: No password hash found for test user\n');
    failCount++;
  } else {
    const hashLines = hashResult.split('\n').filter(l => l.trim() && !l.includes('---'));
    const hashData = hashLines[0].trim().split(/\s*\|\s*/);
    const passwordHash = hashData[0];
    const hashLength = parseInt(hashData[1], 10);

    console.log(`✅ PASS: Password hash exists (${hashLength} characters)`);
    passCount++;

    // Step 3: Verify hash format
    console.log('\nStep 3: Verifying hash format (should be {salt}:{hash})...');
    const hashParts = passwordHash.split(':');
    if (hashParts.length !== 2) {
      console.log('❌ FAIL: Hash format incorrect (expected {salt}:{hash})\n');
      failCount++;
    } else {
      const [salt, hash] = hashParts;
      console.log(`✅ PASS: Hash format correct`);
      console.log(`   - Salt: ${salt.substring(0, 16)}... (${salt.length} chars)`);
      console.log(`   - Hash: ${hash.substring(0, 16)}... (${hash.length} chars)`);
      passCount++;

      // Step 4: Verify salt and hash lengths
      console.log('\nStep 4: Verifying salt and hash lengths...');
      if (salt.length !== 32) {
        console.log(`❌ FAIL: Salt length incorrect (expected 32, got ${salt.length})\n`);
        failCount++;
      } else if (hash.length !== 128) {
        console.log(`❌ FAIL: Hash length incorrect (expected 128, got ${hash.length})\n`);
        failCount++;
      } else {
        console.log('✅ PASS: Salt (32 chars) and hash (128 chars) lengths correct');
        passCount++;
      }
    }
  }

  // Step 5: Verify email is verified
  console.log('\nStep 5: Verifying email is verified...');
  if (emailVerified !== 't') {
    console.log('❌ FAIL: Email is not verified\n');
    failCount++;
  } else {
    console.log('✅ PASS: Email is verified');
    passCount++;
  }

  // Step 6: Verify user has a name
  console.log('\nStep 6: Verifying user has a name...');
  if (!userName || userName.trim() === '') {
    console.log('❌ FAIL: User name is empty\n');
    failCount++;
  } else {
    console.log(`✅ PASS: User has name: ${userName}`);
    passCount++;
  }

  // Step 7: Verify there's only one test user
  console.log('\nStep 7: Verifying no duplicate test users...');
  const countQuery = `
    SELECT COUNT(*)::int as count
    FROM "user" AS u
    WHERE u.email = 'test@nocodegdn.com'
  `;
  const countResult = runQueryFile(countQuery);
  const duplicateCount = parseInt(countResult.trim(), 10);

  if (duplicateCount > 1) {
    console.log(`❌ FAIL: Found ${duplicateCount} test users (expected 1)\n`);
    failCount++;
  } else {
    console.log('✅ PASS: Exactly one test user exists');
    passCount++;
  }

  const total = passCount + failCount;
  console.log('\n=== Feature #141 Verification Summary ===');
  console.log(`Total Checks: ${total}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${failCount}`);
  console.log(`Status: ${failCount === 0 ? '✅ PASSING' : '❌ FAILING'}\n`);

  return { passCount, failCount, total };
}

// Run verification
const result = verifyFeature141();
if (result.failCount > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
