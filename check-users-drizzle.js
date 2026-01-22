const { db } = require('./lib/db');
const { user } = require('./lib/db/schema');

async function checkUsers() {
  try {
    const users = await db.select({ id: user.id, email: user.email, name: user.name }).from(user).limit(5);
    console.log('Users:', JSON.stringify(users, null, 2));
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkUsers();
