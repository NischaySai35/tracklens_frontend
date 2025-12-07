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

    // Helper to ensure collection exists and has correct schema
    async function ensureCollection(name, schemaFields, rules = {}) {
      let collection;
      try {
        collection = await pb.collections.getFirstListItem(`name="${name}"`);
        console.log(`📋 Collection "${name}" exists (ID: ${collection.id})`);
        console.log(`   Current fields: ${collection.schema?.length || 0}`);
      } catch (error) {
        if (error.status === 404) {
          // Create collection first without schema
          console.log(`📦 Creating collection "${name}"...`);
          collection = await pb.collections.create({
            name: name,
            type: 'base',
            schema: [],
            ...rules
          });
          console.log(`✅ Collection "${name}" created`);
        } else {
          throw error;
        }
      }

      // Now add/update fields
      console.log(`   Setting up ${schemaFields.length} fields...`);
      
      // Get current schema
      const currentSchema = collection.schema || [];
      const currentFieldNames = currentSchema.map(f => f.name);
      
      // Build new schema - merge existing with new, preserving IDs
      const newSchema = schemaFields.map(fieldDef => {
        const existing = currentSchema.find(f => f.name === fieldDef.name);
        if (existing) {
          // Preserve ID and merge
          return { ...fieldDef, id: existing.id };
        }
        return fieldDef;
      });

      // Update collection with new schema
      try {
        const updatePayload = {
          schema: newSchema,
          ...rules
        };
        
        console.log(`   Updating schema...`);
        const updated = await pb.collections.update(collection.id, updatePayload);
        
        // Verify
        const verified = await pb.collections.getOne(collection.id);
        const fieldCount = verified.schema?.length || 0;
        const fieldList = verified.schema?.map(f => f.name).join(', ') || 'none';
        
        if (fieldCount > 0) {
          console.log(`   ✅ Success! ${fieldCount} fields: ${fieldList}`);
        } else {
          console.log(`   ⚠️  Warning: Schema update returned 0 fields`);
          console.log(`   Response schema:`, JSON.stringify(verified.schema, null, 2));
        }
        
        return verified;
      } catch (updateError) {
        console.error(`   ❌ Failed to update schema:`, updateError.message);
        if (updateError.data) {
          console.error(`   Details:`, JSON.stringify(updateError.data, null, 2));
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
    console.log('');

    // 2. Expenses collection
    console.log('2️⃣  Setting up expenses collection...');
    const expensesCollection = await ensureCollection('expenses', [
      {
        name: 'user_id',
        type: 'relation',
        required: true,
        options: {
          collectionId: usersCollection.id,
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
    console.log('');

    // 3. Investments collection
    console.log('3️⃣  Setting up investments collection...');
    const investmentsCollection = await ensureCollection('investments', [
      {
        name: 'user_id',
        type: 'relation',
        required: true,
        options: {
          collectionId: usersCollection.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ['email']
        }
      },
      { name: 'company_name', type: 'text', required: true, options: {} }
    ]);
    console.log('');

    // 4. Investment Installments collection
    console.log('4️⃣  Setting up investment_installments collection...');
    await ensureCollection('investment_installments', [
      {
        name: 'investment_id',
        type: 'relation',
        required: true,
        options: {
          collectionId: investmentsCollection.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ['company_name']
        }
      },
      { name: 'amount', type: 'number', required: true, options: { min: 0 } },
      { name: 'date', type: 'date', required: false, options: {} }
    ]);
    console.log('');

    // 5. User Income collection
    console.log('5️⃣  Setting up user_income collection...');
    await ensureCollection('user_income', [
      {
        name: 'user_id',
        type: 'relation',
        required: true,
        unique: true,
        options: {
          collectionId: usersCollection.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ['email']
        }
      },
      { name: 'total_income', type: 'number', required: false, options: { min: 0 } },
      { name: 'updated_at', type: 'date', required: false, options: {} }
    ]);
    console.log('');

    console.log('✨ PocketBase setup completed!');
    console.log(`\n📍 API URL: ${POCKETBASE_URL}/api/`);
    console.log(`\n💡 Tip: Check your PocketBase admin dashboard to verify fields were created.`);
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.data) {
      console.error('Details:', JSON.stringify(error.data, null, 2));
    }
    process.exit(1);
  }
}

setupPocketBase();

