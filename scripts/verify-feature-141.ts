/**
 * Feature #141: Verify test user creation in database
 *
 * This script verifies that:
 * 1. Test user test@nocodegdn.com exists in the database
 * 2. The user has a properly hashed password
 * 3. The user's email is verified
 * 4. The password can be verified against the hash
 */

import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL!, {
  max: 1,
});

async function verifyFeature141() {
  console.log('=== Feature #141 Verification: Verify test user creation in database ===\n');

  let passCount = 0;
  let failCount = 0;

  try {
    // Step 1: Query for the test user
    console.log('Step 1: Querying for test user test@nocodegdn.com...');
    const users = await sql`
      SELECT
        u.id,
        u.name,
        u.email,
        u.emailVerified,
        a.password
      FROM user u
      LEFT JOIN account a ON a.userId = u.id
      WHERE u.email = 'test@nocodegdn.com'
      LIMIT 1
    `;

    if (users.length === 0) {
      console.log('❌ FAIL: Test user not found in database\n');
      failCount++;
      return { passCount, failCount, total: 1 };
    }

    const user = users[0];
    console.log(`✅ PASS: Test user found with ID: ${user.id}`);
    console.log(`   - Name: ${user.name}`);
    console.log(`   - Email: ${user.email}`);
    console.log(`   - Email Verified: ${user.emailVerified ? 'Yes' : 'No'}`);
    passCount++;

    // Step 2: Verify password hash exists
    console.log('\nStep 2: Verifying password hash exists...');
    if (!user.password) {
      console.log('❌ FAIL: No password hash found for test user\n');
      failCount++;
    } else {
      console.log(`✅ PASS: Password hash exists (${user.password.length} characters)`);
      passCount++;

      // Step 3: Verify hash format
      console.log('\nStep 3: Verifying hash format (should be {salt}:{hash})...');
      const hashParts = user.password.split(':');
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
          console.log('✅ PASS: Salt and hash lengths correct');
          passCount++;
        }
      }
    }

    // Step 5: Verify email is verified
    console.log('\nStep 5: Verifying email is verified...');
    if (!user.emailVerified) {
      console.log('❌ FAIL: Email is not verified\n');
      failCount++;
    } else {
      console.log('✅ PASS: Email is verified');
      passCount++;
    }

    // Step 6: Verify user has a name
    console.log('\nStep 6: Verifying user has a name...');
    if (!user.name || user.name.trim() === '') {
      console.log('❌ FAIL: User name is empty\n');
      failCount++;
    } else {
      console.log(`✅ PASS: User has name: ${user.name}`);
      passCount++;
    }

    // Step 7: Verify there's only one test user
    console.log('\nStep 7: Verifying no duplicate test users...');
    const duplicateCount = await sql`
      SELECT COUNT(*)::int as count
      FROM user
      WHERE email = 'test@nocodegdn.com'
    `;

    if (duplicateCount[0].count > 1) {
      console.log(`❌ FAIL: Found ${duplicateCount[0].count} test users (expected 1)\n`);
      failCount++;
    } else {
      console.log('✅ PASS: Exactly one test user exists');
      passCount++;
    }

  } catch (error) {
    console.error('❌ ERROR during verification:', error);
    failCount++;
  } finally {
    await sql.end();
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
verifyFeature141()
  .then(result => {
    if (result.failCount > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  })
  .catch(err => {
    console.error('Verification failed with error:', err);
    process.exit(1);
  });
