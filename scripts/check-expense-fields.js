import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function checkFields() {
  try {
    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log('✅ Authenticated successfully!\n');
    
    const collection = await pb.collections.getFirstListItem('name="expenses"');
    console.log('📋 Expenses collection fields:\n');
    
    collection.fields?.forEach(field => {
      if (!field.system) {
        console.log(`Field: ${field.name}`);
        console.log(`  Type: ${field.type}`);
        console.log(`  Required: ${field.required || false}`);
        if (field.type === 'select' && field.options?.values) {
          console.log(`  Values: ${JSON.stringify(field.options.values)}`);
        }
        if (field.type === 'relation') {
          console.log(`  Collection ID: ${field.collectionId}`);
        }
        console.log('');
      }
    });
    
  } catch (error) {
    console.error('Error:', error);
  }
}

checkFields();


