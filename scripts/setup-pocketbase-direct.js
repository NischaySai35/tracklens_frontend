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

    // Delete existing collections first (optional - comment out if you want to keep data)
    const collectionsToDelete = ['users', 'expenses', 'investments', 'investment_installments', 'user_income'];
    
    console.log('🗑️  Cleaning up existing collections...');
    for (const name of collectionsToDelete) {
      try {
        const existing = await pb.collections.getFirstListItem(`name="${name}"`);
        await pb.collections.delete(existing.id);
        console.log(`   Deleted: ${name}`);
      } catch (error) {
        if (error.status !== 404) {
          console.log(`   ${name}: ${error.status === 404 ? 'not found' : error.message}`);
        }
      }
    }
    console.log('');

    console.log('📦 Creating collections with fields...\n');

    // 1. Users collection
    console.log('1️⃣  Creating users collection...');
    const usersCollection = await pb.collections.create({
      name: 'users',
      type: 'base',
      schema: [
        { name: 'name', type: 'text', required: true, options: {} },
        { name: 'email', type: 'email', required: true, unique: true, options: {} },
        { name: 'phone', type: 'text', required: true, options: {} }
      ],
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: ''
    });
    
    // Update with fields if schema didn't work
    if ((usersCollection.fields || []).filter(f => !f.system).length === 0) {
      console.log(`   ⚠️  Schema not applied, trying fields update...`);
      await pb.collections.update(usersCollection.id, {
        schema: [
          { name: 'name', type: 'text', required: true, options: {} },
          { name: 'email', type: 'email', required: true, unique: true, options: {} },
          { name: 'phone', type: 'text', required: true, options: {} }
        ]
      });
    }
    
    // Immediately fetch to verify
    const usersVerified = await pb.collections.getOne(usersCollection.id);
    console.log(`   Created collection ID: ${usersCollection.id}`);
    const userFields = (usersVerified.fields || []).filter(f => !f.system);
    console.log(`   User-defined fields: ${userFields.length}`);
    if (userFields.length > 0) {
      console.log(`   ✅ Fields: ${userFields.map(f => f.name).join(', ')}\n`);
    } else {
      console.log(`   ⚠️  No user-defined fields found. Checking response...`);
      console.log(`   Response has ${(usersVerified.fields || []).length} total fields (including system fields)\n`);
    }

    // 2. Expenses collection
    console.log('2️⃣  Creating expenses collection...');
    const expensesCollection = await pb.collections.create({
      name: 'expenses',
      type: 'base',
      schema: [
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
      ],
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: ''
    });
    const expensesVerified = await pb.collections.getOne(expensesCollection.id);
    const expensesUserFields = (expensesVerified.fields || []).filter(f => !f.system);
    console.log(`   ✅ Created with ${expensesUserFields.length} user-defined fields`);
    console.log(`   Fields: ${expensesUserFields.map(f => f.name).join(', ') || 'none'}\n`);

    // 3. Investments collection
    console.log('3️⃣  Creating investments collection...');
    const investmentsCollection = await pb.collections.create({
      name: 'investments',
      type: 'base',
      schema: [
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
      ],
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: ''
    });
    const investmentsVerified = await pb.collections.getOne(investmentsCollection.id);
    const investmentsUserFields = (investmentsVerified.fields || []).filter(f => !f.system);
    console.log(`   ✅ Created with ${investmentsUserFields.length} user-defined fields`);
    console.log(`   Fields: ${investmentsUserFields.map(f => f.name).join(', ') || 'none'}\n`);

    // 4. Investment Installments collection
    console.log('4️⃣  Creating investment_installments collection...');
    const installmentsCollection = await pb.collections.create({
      name: 'investment_installments',
      type: 'base',
      schema: [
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
      ],
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: ''
    });
    const installmentsVerified = await pb.collections.getOne(installmentsCollection.id);
    const installmentsUserFields = (installmentsVerified.fields || []).filter(f => !f.system);
    console.log(`   ✅ Created with ${installmentsUserFields.length} user-defined fields`);
    console.log(`   Fields: ${installmentsUserFields.map(f => f.name).join(', ') || 'none'}\n`);

    // 5. User Income collection
    console.log('5️⃣  Creating user_income collection...');
    const incomeCollection = await pb.collections.create({
      name: 'user_income',
      type: 'base',
      schema: [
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
      ],
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: ''
    });
    const incomeVerified = await pb.collections.getOne(incomeCollection.id);
    const incomeUserFields = (incomeVerified.fields || []).filter(f => !f.system);
    console.log(`   ✅ Created with ${incomeUserFields.length} user-defined fields`);
    console.log(`   Fields: ${incomeUserFields.map(f => f.name).join(', ') || 'none'}\n`);

    console.log('✨ PocketBase setup completed successfully!');
    console.log(`\n📍 API URL: ${POCKETBASE_URL}/api/`);
    console.log(`\n💡 All collections have been recreated with their fields.`);
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.data) {
      console.error('Details:', JSON.stringify(error.data, null, 2));
    }
    if (error.response) {
      console.error('Response:', JSON.stringify(error.response, null, 2));
    }
    process.exit(1);
  }
}

setupPocketBase();

