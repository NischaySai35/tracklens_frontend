import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function fixCategory() {
  try {
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    
    const collection = await pb.collections.getFirstListItem('name="expenses"');
    
    // Get all fields
    const allFields = collection.fields.map(field => {
      if (field.name === 'category') {
        return {
          ...field,
          options: {
            values: ['Food', 'Education', 'Skills', 'Fun Activity', 'Savings', 'Grocery', 'Clothing'],
            maxSelect: 1
          }
        };
      }
      return field;
    });
    
    console.log('Updating category field...');
    await pb.collections.update(collection.id, {
      fields: allFields
    });
    
    // Verify
    const updated = await pb.collections.getOne(collection.id);
    const catField = updated.fields.find(f => f.name === 'category');
    console.log('\n✅ Updated category values:');
    console.log(JSON.stringify(catField.options?.values || catField.values, null, 2));
    
  } catch (error) {
    console.error('Error:', error.message);
    if (error.data) {
      console.error('Details:', JSON.stringify(error.data, null, 2));
    }
  }
}

fixCategory();


