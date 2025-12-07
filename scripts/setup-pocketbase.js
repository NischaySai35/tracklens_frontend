import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function ensureCollection(name, collectionData) {
  let collection;
  
  try {
    // Try to get existing collection
    collection = await pb.collections.getFirstListItem(`name="${name}"`);
    console.log(`\n📋 Collection "${name}" exists (ID: ${collection.id})`);
    const userFields = collection.schema?.filter(f => !f.system) || [];
    console.log(`   Current user-defined fields: ${userFields.length}`);
    
    if (userFields.length > 0) {
      const existingFieldNames = userFields.map(f => f.name).join(', ');
      console.log(`   Existing field names: ${existingFieldNames}`);
    }
    
  } catch (error) {
    if (error.status === 404) {
      // Collection doesn't exist, create it
      console.log(`\n📋 Creating new collection "${name}"...`);
      collection = await pb.collections.create(collectionData);
      const userFields = collection.schema?.filter(f => !f.system) || [];
      console.log(`✅ Created collection "${name}" with ${userFields.length} user-defined fields`);
      return collection;
    }
    throw error;
  }
  
  // Collection exists - update it with the complete schema
  console.log(`\n🔄 Updating collection "${name}" fields...`);
  
  // Get the users collection ID if we need it for relations
  let usersCollectionId = null;
  if (collectionData.schema.some(f => f.type === 'relation' && f.name === 'user_id')) {
    try {
      const usersCol = await pb.collections.getFirstListItem('name="users"');
      usersCollectionId = usersCol.id;
      console.log(`   Found users collection ID: ${usersCollectionId}`);
    } catch (e) {
      console.log(`   ⚠️  Users collection not found yet`);
    }
  }
  
  // Get investments collection ID if needed
  let investmentsCollectionId = null;
  if (collectionData.schema.some(f => f.type === 'relation' && f.name === 'investment_id')) {
    try {
      const invCol = await pb.collections.getFirstListItem('name="investments"');
      investmentsCollectionId = invCol.id;
      console.log(`   Found investments collection ID: ${investmentsCollectionId}`);
    } catch (e) {
      console.log(`   ⚠️  Investments collection not found yet`);
    }
  }
  
  // Prepare schema fields with correct collection IDs for relations
  const existingSchema = collection.schema || [];
  const existingFieldNames = existingSchema.map(f => f.name);
  
  const preparedSchema = collectionData.schema.map(field => {
    // Check if field already exists to preserve its ID
    const existingField = existingSchema.find(f => f.name === field.name);
    const fieldDef = existingField ? { ...field, id: existingField.id } : { ...field };
    
    // Set collection ID for relations
    if (field.type === 'relation') {
      if (field.name === 'user_id' && usersCollectionId) {
        fieldDef.collectionId = usersCollectionId;
        fieldDef.cascadeDelete = field.options?.cascadeDelete || true;
        fieldDef.minSelect = field.options?.minSelect || null;
        fieldDef.maxSelect = field.options?.maxSelect || 1;
        fieldDef.displayFields = field.options?.displayFields || [];
      } else if (field.name === 'investment_id' && investmentsCollectionId) {
        fieldDef.collectionId = investmentsCollectionId;
        fieldDef.cascadeDelete = field.options?.cascadeDelete || true;
        fieldDef.minSelect = field.options?.minSelect || null;
        fieldDef.maxSelect = field.options?.maxSelect || 1;
        fieldDef.displayFields = field.options?.displayFields || [];
      }
      // Remove options object for relations, use direct properties
      delete fieldDef.options;
    }
    
    return fieldDef;
  });
  
  console.log(`   Setting ${preparedSchema.length} fields:`);
  preparedSchema.forEach(f => {
    if (f.type === 'relation') {
      console.log(`     - ${f.name} (${f.type}) -> collection: ${f.collectionId || 'TBD'}`);
    } else {
      console.log(`     - ${f.name} (${f.type})`);
    }
  });
  
  try {
    const updateData = {
      schema: preparedSchema,
      listRule: collectionData.listRule || '',
      viewRule: collectionData.viewRule || '',
      createRule: collectionData.createRule || '',
      updateRule: collectionData.updateRule || '',
      deleteRule: collectionData.deleteRule || ''
    };
    
    const updated = await pb.collections.update(collection.id, updateData);
    
    // Verify
    const verified = await pb.collections.getOne(collection.id);
    const userFields = verified.schema?.filter(f => !f.system) || [];
    const fieldCount = userFields.length;
    const fieldNames = userFields.map(f => f.name).join(', ') || 'none';
    
    console.log(`\n✅ Updated "${name}" - Now has ${fieldCount} user-defined fields`);
    console.log(`   Fields: ${fieldNames}`);
    
    return verified;
  } catch (updateError) {
    console.error(`\n❌ Failed to update collection "${name}":`);
    console.error(`   Error: ${updateError.message}`);
    if (updateError.data) {
      console.error(`   Details:`, JSON.stringify(updateError.data, null, 2));
    }
    throw updateError;
  }
}

async function setupPocketBase() {
  try {
    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log('✅ Authenticated successfully!');

    // 1. Users collection (no relations, create first)
    const usersCollection = await ensureCollection('users', {
      name: 'users',
      type: 'base',
      schema: [
        {
          name: 'name',
          type: 'text',
          required: true,
          options: {}
        },
        {
          name: 'email',
          type: 'email',
          required: true,
          unique: true,
          options: {}
        },
        {
          name: 'phone',
          type: 'text',
          required: true,
          options: {}
        }
      ],
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: ''
    });

    // 2. Expenses collection
    const expensesCollection = await ensureCollection('expenses', {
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
        {
          name: 'amount',
          type: 'number',
          required: true,
          options: {
            min: 0
          }
        },
        {
          name: 'category',
          type: 'select',
          required: true,
          options: {
            values: ['Food', 'Education', 'Skills', 'Fun Activity', 'Savings', 'Grocery', 'Clothing'],
            maxSelect: 1
          }
        },
        {
          name: 'note',
          type: 'text',
          required: false,
          options: {}
        },
        {
          name: 'date',
          type: 'date',
          required: false,
          options: {}
        }
      ],
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: ''
    });

    // 3. Investments collection
    const investmentsCollection = await ensureCollection('investments', {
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
        {
          name: 'company_name',
          type: 'text',
          required: true,
          options: {}
        }
      ],
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: ''
    });

    // 4. Investment Installments collection
    const installmentsCollection = await ensureCollection('investment_installments', {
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
        {
          name: 'amount',
          type: 'number',
          required: true,
          options: {
            min: 0
          }
        },
        {
          name: 'date',
          type: 'date',
          required: false,
          options: {}
        }
      ],
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: ''
    });

    // 5. User Income collection
    await ensureCollection('user_income', {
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
        {
          name: 'total_income',
          type: 'number',
          required: false,
          options: {
            min: 0
          }
        },
        {
          name: 'updated_at',
          type: 'date',
          required: false,
          options: {}
        }
      ],
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: ''
    });

    console.log('\n\n✨ PocketBase setup completed!');
    console.log('\n📊 Summary:');
    console.log('  ✅ users');
    console.log('  ✅ expenses');
    console.log('  ✅ investments');
    console.log('  ✅ investment_installments');
    console.log('  ✅ user_income');
    console.log(`\n🚀 API URL: ${POCKETBASE_URL}/api/`);
    console.log(`📱 Admin Dashboard: ${POCKETBASE_URL}/_/`);
    
  } catch (error) {
    console.error('\n\n❌ Error setting up PocketBase:');
    console.error(error);
    if (error.response) {
      console.error('Response:', JSON.stringify(error.response, null, 2));
    }
    if (error.data) {
      console.error('Error data:', JSON.stringify(error.data, null, 2));
    }
    process.exit(1);
  }
}

setupPocketBase();
