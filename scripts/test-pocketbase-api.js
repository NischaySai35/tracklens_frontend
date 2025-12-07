import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function test() {
  try {
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log('✅ Authenticated');
    
    // Get a collection to see its current structure
    const collection = await pb.collections.getFirstListItem('name="users"');
    console.log('\n📋 Current collection structure:');
    console.log(JSON.stringify(collection, null, 2));
    
    // Try to update with a simple field
    console.log('\n🔄 Attempting to add a test field...');
    
    // Include existing system fields (preserve all properties) + new field
    const existingFields = (collection.fields || []).map(f => ({ ...f }));
    const newField = {
      name: 'name',
      type: 'text',
      required: true,
      options: {}
    };
    
    const allFields = [...existingFields, newField];
    
    console.log('   Updating with fields:', JSON.stringify(allFields.map(f => ({ name: f.name, type: f.type })), null, 2));
    
    const updateResult = await pb.collections.update(collection.id, {
      schema: allFields
    });
    
    console.log('\n✅ Update result:');
    console.log(JSON.stringify(updateResult, null, 2));
    
    // Verify
    const verified = await pb.collections.getOne(collection.id);
    console.log('\n📊 Verified schema:');
    console.log(JSON.stringify(verified.schema, null, 2));
    
  } catch (error) {
    console.error('❌ Error:', error);
    if (error.data) {
      console.error('Error data:', JSON.stringify(error.data, null, 2));
    }
  }
}

test();
