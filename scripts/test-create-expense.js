import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';

const pb = new PocketBase(POCKETBASE_URL);

async function testCreateExpense() {
  try {
    console.log('Testing expense creation...\n');
    
    // Get a user first
    const users = await pb.collection('users').getFullList();
    if (users.length === 0) {
      console.log('❌ No users found. Please create a user first.');
      return;
    }
    
    const userId = users[0].id;
    console.log(`Using user: ${users[0].email} (ID: ${userId})\n`);
    
    // Try creating an expense with minimal fields
    console.log('1. Trying to create expense with minimal fields...');
    try {
      const expense = await pb.collection('expenses').create({
        user_id: userId,
        amount: 50,
        category: 'Food'
      });
      console.log('   ✅ Success! Created expense:', expense.id);
      console.log('   Expense data:', JSON.stringify(expense, null, 2));
    } catch (error) {
      console.error('   ❌ Error:', error.message);
      if (error.data) {
        console.error('   Error data:', JSON.stringify(error.data, null, 2));
      }
    }
    
    // Try with all fields
    console.log('\n2. Trying to create expense with all fields...');
    try {
      const expense = await pb.collection('expenses').create({
        user_id: userId,
        amount: 100,
        category: 'Education',
        note: 'Test note',
        date: new Date().toISOString().split('T')[0]
      });
      console.log('   ✅ Success! Created expense:', expense.id);
    } catch (error) {
      console.error('   ❌ Error:', error.message);
      if (error.data) {
        console.error('   Error data:', JSON.stringify(error.data, null, 2));
      }
    }
    
    // Check collection structure
    console.log('\n3. Checking expenses collection structure...');
    try {
      const collection = await pb.collections.getFirstListItem('name="expenses"');
      console.log('   Collection fields:');
      collection.fields?.forEach(field => {
        if (!field.system) {
          console.log(`     - ${field.name} (${field.type}) - required: ${field.required || false}`);
        }
      });
    } catch (error) {
      console.error('   Error:', error.message);
    }
    
  } catch (error) {
    console.error('Error:', error);
  }
}

testCreateExpense();


