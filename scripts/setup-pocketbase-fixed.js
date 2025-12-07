import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function setupPocketBase() {
  try {
    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log('✅ Authenticated successfully!\n');

    // Helper function to create or update collection with fields
    async function ensureCollection(name, fields, rules = {}) {
      let collection;
      try {
        collection = await pb.collections.getFirstListItem(`name="${name}"`);
        console.log(`📋 Collection "${name}" exists (ID: ${collection.id})`);
        const existingUserFields = (collection.fields || []).filter(f => !f.system);
        console.log(`   Current user-defined fields: ${existingUserFields.length}`);
        
        if (existingUserFields.length > 0) {
          console.log(`   Existing: ${existingUserFields.map(f => f.name).join(', ')}`);
        }
      } catch (error) {
        if (error.status === 404) {
          console.log(`📦 Creating collection "${name}"...`);
          // Create collection first
          collection = await pb.collections.create({
            name: name,
            type: 'base',
            schema: [],
            ...rules
          });
          console.log(`✅ Collection created`);
        } else {
          throw error;
        }
      }

      // Now update with fields - must include existing system fields
      const existingFields = (collection.fields || []).map(f => ({ ...f }));
      const allFields = [...existingFields, ...fields];
      
      console.log(`   Updating with ${fields.length} new fields...`);
      
      try {
        const updateResult = await pb.collections.update(collection.id, {
          schema: allFields
        });
        
        // Verify
        const verified = await pb.collections.getOne(collection.id);
        const userFields = (verified.fields || []).filter(f => !f.system);
        
        if (userFields.length > 0) {
          console.log(`   ✅ Success! Now has ${userFields.length} user-defined fields: ${userFields.map(f => f.name).join(', ')}\n`);
        } else {
          console.log(`   ⚠️  Warning: Update completed but no user fields found`);
          console.log(`   Response fields:`, JSON.stringify(verified.fields?.map(f => ({ name: f.name, type: f.type, system: f.system })), null, 2));
          console.log('');
        }
        
        return verified;
      } catch (updateError) {
        console.error(`   ❌ Failed to update: ${updateError.message}`);
        if (updateError.data) {
          console.error(`   Error details:`, JSON.stringify(updateError.data, null, 2));
        }
        if (updateError.response) {
          console.error(`   Response:`, JSON.stringify(updateError.response, null, 2));
        }
        throw updateError;
      }
    }

    console.log('📦 Setting up collections...\n');

    // 1. Users collection
    console.log('1️⃣  Setting up users collection...');
    const usersCollection = await ensureCollection('users', [
      { name: 'name', type: 'text', required: true, options: {} },
      { name: 'email', type: 'email', required: true, unique: true, options: {} },
      { name: 'phone', type: 'text', required: true, options: {} }
    ]);
    const usersId = usersCollection.id;

    // 2. Expenses collection
    console.log('2️⃣  Setting up expenses collection...');
    await ensureCollection('expenses', [
      {
        name: 'user_id',
        type: 'relation',
        required: true,
        options: {
          collectionId: usersId,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ['email']
        }
      },
      { name: 'amount', type: 'number', required: true, options: { min: 0 } },
      {
        name: 'category',
        type: 'select',
        required: true,
        options: {
          values: ['Food', 'Education', 'Skills', 'Fun Activity', 'Savings', 'Grocery', 'Clothing'],
          maxSelect: 1
        }
      },
      { name: 'note', type: 'text', required: false, options: {} },
      { name: 'date', type: 'date', required: false, options: {} }
    ]);

    // 3. Investments collection
    console.log('3️⃣  Setting up investments collection...');
    const investmentsCollection = await ensureCollection('investments', [
      {
        name: 'user_id',
        type: 'relation',
        required: true,
        options: {
          collectionId: usersId,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ['email']
        }
      },
      { name: 'company_name', type: 'text', required: true, options: {} }
    ]);
    const investmentsId = investmentsCollection.id;

    // 4. Investment Installments collection
    console.log('4️⃣  Setting up investment_installments collection...');
    await ensureCollection('investment_installments', [
      {
        name: 'investment_id',
        type: 'relation',
        required: true,
        options: {
          collectionId: investmentsId,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ['company_name']
        }
      },
      { name: 'amount', type: 'number', required: true, options: { min: 0 } },
      { name: 'date', type: 'date', required: false, options: {} }
    ]);

    // 5. User Income collection
    console.log('5️⃣  Setting up user_income collection...');
    await ensureCollection('user_income', [
      {
        name: 'user_id',
        type: 'relation',
        required: true,
        unique: true,
        options: {
          collectionId: usersId,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ['email']
        }
      },
      { name: 'total_income', type: 'number', required: false, options: { min: 0 } },
      { name: 'updated_at', type: 'date', required: false, options: {} }
    ]);

    console.log('\n✨ PocketBase setup completed!');
    console.log(`\n📍 API URL: ${POCKETBASE_URL}/api/`);
    console.log(`📱 Admin Dashboard: ${POCKETBASE_URL}/_/`);
    console.log(`\n💡 Please check the admin dashboard to verify all fields were created.`);
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.data) {
      console.error('Error data:', JSON.stringify(error.data, null, 2));
    }
    if (error.response) {
      console.error('Response:', JSON.stringify(error.response, null, 2));
    }
    process.exit(1);
  }
}

setupPocketBase();

