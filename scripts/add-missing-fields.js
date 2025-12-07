import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function addMissingFields() {
  try {
    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log('✅ Authenticated successfully!\n');

    // Get user_income collection
    const collection = await pb.collections.getFirstListItem('name="user_income"');
    console.log(`📋 Found user_income collection (ID: ${collection.id})`);
    
    const existingFields = collection.fields || [];
    const existingFieldNames = existingFields.map(f => f.name);
    
    console.log(`   Current fields: ${existingFieldNames.join(', ')}`);
    
    // Fields to add
    const fieldsToAdd = [];
    
    if (!existingFieldNames.includes('total_income')) {
      fieldsToAdd.push({
        name: 'total_income',
        type: 'number',
        required: false,
        options: { min: 0 }
      });
      console.log('   ➕ Will add: total_income (number, min: 0)');
    }
    
    if (!existingFieldNames.includes('updated_at')) {
      fieldsToAdd.push({
        name: 'updated_at',
        type: 'date',
        required: false,
        options: {}
      });
      console.log('   ➕ Will add: updated_at (date)');
    }
    
    if (fieldsToAdd.length === 0) {
      console.log('\n✅ All fields already exist!');
      return;
    }
    
    console.log(`\n⚠️  Note: Please add these fields manually in the PocketBase admin dashboard:`);
    console.log(`   1. total_income - Type: Number, Required: No, Min: 0`);
    console.log(`   2. updated_at - Type: Date, Required: No`);
    console.log(`\n   Dashboard: ${POCKETBASE_URL}/_/`);
    console.log(`   Collection: user_income`);
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.data) {
      console.error('Details:', JSON.stringify(error.data, null, 2));
    }
  }
}

addMissingFields();


