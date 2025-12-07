import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function test() {
  try {
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log('✅ Authenticated\n');
    
    // Get users collection
    const collection = await pb.collections.getFirstListItem('name="users"');
    console.log('📋 Current collection:');
    console.log(`   ID: ${collection.id}`);
    console.log(`   Fields: ${(collection.fields || []).length}`);
    console.log(`   Schema: ${(collection.schema || []).length}`);
    
    // Try adding ONE simple field with minimal properties
    console.log('\n🔄 Trying to add a single "name" field...');
    
    // Try WITHOUT including existing system fields
    const newField = {
      name: 'name',
      type: 'text',
      required: false  // Start with not required
    };
    
    console.log('   New field definition:', JSON.stringify(newField, null, 2));
    console.log('   Trying update with ONLY new field (no system fields)...');
    
    try {
      // Try using 'fields' instead of 'schema'
      console.log('   Attempting update with "fields" property...');
      const result = await pb.collections.update(collection.id, {
        fields: [newField]
      });
      
      // If that doesn't work, try with existing fields
      if ((result.fields || []).filter(f => !f.system).length === 0) {
        console.log('   "fields" didn\'t work, trying "schema" with existing fields...');
        const existingFields = collection.fields || [];
        const result2 = await pb.collections.update(collection.id, {
          schema: [...existingFields, newField]
        });
        return result2;
      }
      
      return result;
      
      console.log('\n✅ Update call completed');
      console.log(`   Result fields count: ${(result.fields || []).length}`);
      console.log(`   Result schema count: ${(result.schema || []).length || 'undefined'}`);
      
      // Verify
      const verified = await pb.collections.getOne(collection.id);
      const userFields = (verified.fields || []).filter(f => !f.system);
      console.log(`\n📊 Verification:`);
      console.log(`   User-defined fields: ${userFields.length}`);
      if (userFields.length > 0) {
        console.log(`   Field names: ${userFields.map(f => f.name).join(', ')}`);
        console.log(`   ✅ SUCCESS! Field was added!`);
      } else {
        console.log(`   ❌ Field was NOT added`);
        console.log(`   All fields:`, JSON.stringify(verified.fields?.map(f => ({ name: f.name, type: f.type, system: f.system })), null, 2));
      }
      
    } catch (updateError) {
      console.error('\n❌ Update failed:');
      console.error(`   Message: ${updateError.message}`);
      if (updateError.data) {
        console.error(`   Data:`, JSON.stringify(updateError.data, null, 2));
      }
      if (updateError.response) {
        console.error(`   Response:`, JSON.stringify(updateError.response, null, 2));
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

test();

