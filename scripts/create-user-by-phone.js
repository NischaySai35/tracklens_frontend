import PocketBase from 'pocketbase';
import dotenv from 'dotenv';
dotenv.config();

const pb = new PocketBase(process.env.POCKETBASE_URL || 'http://127.0.0.1:8090');

async function run() {
  await pb.admins.authWithPassword(process.env.POCKETBASE_ADMIN_EMAIL, process.env.POCKETBASE_ADMIN_PASSWORD);
  const phone = (process.env.DEFAULT_USER_PHONE || '8147447343').replace(/[^\d]/g, '');
  try {
    const user = await pb.collection('users').getFirstListItem(`phone="${phone}"`);
    console.log('User already exists', user.id);
  } catch (e) {
    const u = await pb.collection('users').create({
      name: `SMS ${phone}`,
      email: `sms_${phone}_${Date.now()}@example.com`,
      phone,
      password: `pw_${Date.now()}`
    });
    console.log('Created user', u.id);
  }
}
run();