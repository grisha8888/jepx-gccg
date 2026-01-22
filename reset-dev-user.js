const { execSync } = require('child_process');

// Connect to PostgreSQL directly and delete the dev user
const psqlCommand = `
psql postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading << 'SQL'
-- Delete account records for dev user
DELETE FROM account WHERE "userId" = (SELECT id FROM "user" WHERE email = 'dev@test.local');

-- Delete the dev user
DELETE FROM "user" WHERE email = 'dev@test.local';

SELECT 'Dev user deleted successfully' as result;
SQL
`;

try {
  execSync(psqlCommand, { stdio: 'inherit' });
  console.log('Dev user deleted successfully');
} catch (error) {
  console.error('Error:', error.message);
}
