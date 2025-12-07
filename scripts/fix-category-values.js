import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function fixCategoryValues() {
  try {
    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log('✅ Authenticated successfully!\n');
    
    const collection = await pb.collections.getFirstListItem('name="expenses"');
    console.log('📋 Updating category field values...\n');
    
    // Find the category field
    const categoryField = collection.fields.find(f => f.name === 'category');
    if (!categoryField) {
      console.log('❌ Category field not found!');
      return;
    }
    
    // Update the field with correct values
    const updatedFields = collection.fields.map(field => {
      if (field.name === 'category') {
        return {
          ...field,
          options: {
            ...field.options,
            values: ['Food', 'Education', 'Skills', 'Fun Activity', 'Savings', 'Grocery', 'Clothing'],
            maxSelect: 1
          }
        };
      }
      return field;
    });
    
    await pb.collections.update(collection.id, {
      schema: updatedFields
    });
    
    console.log('✅ Updated category field values to:');
    console.log('   Food, Education, Skills, Fun Activity, Savings, Grocery, Clothing');
    console.log('\n✨ Category values fixed!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.data) {
      console.error('Details:', JSON.stringify(error.data, null, 2));
    }
  }
}

fixCategoryValues();


