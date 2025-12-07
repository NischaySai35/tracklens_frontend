import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';

const pb = new PocketBase(POCKETBASE_URL);

async function testQuery() {
  try {
    console.log('Testing users collection query...\n');
    
    // Try without sort first
    console.log('1. Trying getFullList without sort...');
    try {
      const records = await pb.collection('users').getFullList();
      console.log(`   ✅ Success! Found ${records.length} users`);
      if (records.length > 0) {
        console.log(`   First user:`, JSON.stringify(records[0], null, 2));
      }
    } catch (error) {
      console.error('   ❌ Error:', error.message);
      if (error.data) {
        console.error('   Data:', JSON.stringify(error.data, null, 2));
      }
    }
    
    // Try with sort
    console.log('\n2. Trying getFullList with sort=-created...');
    try {
      const records = await pb.collection('users').getFullList({
        sort: '-created'
      });
      console.log(`   ✅ Success! Found ${records.length} users`);
    } catch (error) {
      console.error('   ❌ Error:', error.message);
      if (error.data) {
        console.error('   Data:', JSON.stringify(error.data, null, 2));
      }
    }
    
    // Try with different sort
    console.log('\n3. Trying getFullList with sort=-id...');
    try {
      const records = await pb.collection('users').getFullList({
        sort: '-id'
      });
      console.log(`   ✅ Success! Found ${records.length} users`);
    } catch (error) {
      console.error('   ❌ Error:', error.message);
    }
    
    // Try getList instead
    console.log('\n4. Trying getList...');
    try {
      const result = await pb.collection('users').getList(1, 50);
      console.log(`   ✅ Success! Found ${result.items.length} users`);
    } catch (error) {
      console.error('   ❌ Error:', error.message);
      if (error.data) {
        console.error('   Data:', JSON.stringify(error.data, null, 2));
      }
    }
    
  } catch (error) {
    console.error('Error:', error);
  }
}

testQuery();


