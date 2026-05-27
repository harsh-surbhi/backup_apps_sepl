// Script to generate actual bcrypt password hashes
// Run this with Node.js to generate real password hashes

const bcrypt = require('bcrypt');

const users = [
  { email: 'john.smith@email.com', password: 'password123' },
  { email: 'jane.smith@email.com', password: 'password123' },
  { email: 'mike.smith@email.com', password: 'password123' },
  { email: 'sarah.smith@email.com', password: 'password123' }
];

async function generateHashes() {
  console.log('-- Generated password hashes for sample users\n');
  
  for (const user of users) {
    const hash = await bcrypt.hash(user.password, 10);
    console.log(`-- ${user.email}: ${user.password}`);
    console.log(`UPDATE users SET password = '${hash}' WHERE email = '${user.email}';`);
    console.log('');
  }
}

generateHashes();
