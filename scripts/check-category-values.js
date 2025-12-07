import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function checkCategory() {
  try {
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    
    const collection = await pb.collections.getFirstListItem('name="expenses"');
    const categoryField = collection.fields?.find(f => f.name === 'category');
    
    console.log('Category field details:');
    console.log(JSON.stringify(categoryField, null, 2));
    
    if (categoryField?.options) {
      console.log('\nCategory options:');
      console.log(JSON.stringify(categoryField.options, null, 2));
    }
    
    // Try to get an existing expense to see what category values work
    try {
      const existing = await pb.collection('expenses').getFirstListItem('');
      console.log('\nExisting expense category:', existing.category);
    } catch (e) {
      console.log('\nNo existing expenses found');
    }
    
  } catch (error) {
    console.error('Error:', error);
  }
}

checkCategory();


