const db = require('./lib/db').db;
const { user } = require('./lib/db/schema');

async function checkUsers() {
  try {
    const users = await db.select().from(user).limit(10);

    console.log('Users in database:');
    users.forEach(u => {
      console.log(`- ID: ${u.id}, Email: ${u.email}, Name: ${u.name}`);
    });

  } catch (error) {
    console.error('Error:', error);
  }
}

checkUsers();
