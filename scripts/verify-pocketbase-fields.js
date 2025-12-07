import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function verifyFields() {
  try {
    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log('✅ Authenticated successfully!\n');

    const collections = [
      {
        name: 'users',
        expectedFields: ['name', 'email', 'phone']
      },
      {
        name: 'expenses',
        expectedFields: ['user_id', 'amount', 'category', 'note', 'date']
      },
      {
        name: 'investments',
        expectedFields: ['user_id', 'company_name']
      },
      {
        name: 'investment_installments',
        expectedFields: ['investment_id', 'amount', 'date']
      },
      {
        name: 'user_income',
        expectedFields: ['user_id', 'total_income', 'updated_at']
      }
    ];

    console.log('📋 Verifying collections and fields...\n');
    
    let allValid = true;

    for (const collectionInfo of collections) {
      try {
        const collection = await pb.collections.getFirstListItem(`name="${collectionInfo.name}"`);
        const userFields = (collection.fields || []).filter(f => !f.system);
        const fieldNames = userFields.map(f => f.name);
        
        console.log(`\n${collectionInfo.name.toUpperCase()}`);
        console.log(`   Collection ID: ${collection.id}`);
        console.log(`   User-defined fields: ${userFields.length}`);
        console.log(`   Field names: ${fieldNames.length > 0 ? fieldNames.join(', ') : 'none'}`);
        
        // Check if all expected fields are present
        const missingFields = collectionInfo.expectedFields.filter(
          expected => !fieldNames.includes(expected)
        );
        
        if (missingFields.length === 0 && fieldNames.length === collectionInfo.expectedFields.length) {
          console.log(`   ✅ All expected fields are present!`);
          
          // Show field details
          userFields.forEach(field => {
            const details = [];
            if (field.required) details.push('required');
            if (field.unique) details.push('unique');
            if (field.type === 'relation') {
              details.push(`relation->${field.collectionId || 'unknown'}`);
            }
            if (field.type === 'select' && field.options?.values) {
              details.push(`values: ${field.options.values.join(', ')}`);
            }
            console.log(`      - ${field.name} (${field.type})${details.length > 0 ? ` [${details.join(', ')}]` : ''}`);
          });
        } else {
          console.log(`   ⚠️  Missing fields: ${missingFields.join(', ') || 'none'}`);
          console.log(`   Expected: ${collectionInfo.expectedFields.join(', ')}`);
          console.log(`   Found: ${fieldNames.join(', ') || 'none'}`);
          allValid = false;
        }
      } catch (error) {
        console.error(`   ❌ Error checking ${collectionInfo.name}: ${error.message}`);
        allValid = false;
      }
    }

    console.log('\n' + '='.repeat(50));
    if (allValid) {
      console.log('✅ All collections have the correct fields!');
      console.log('\n🎉 Your PocketBase setup is complete and ready to use!');
    } else {
      console.log('⚠️  Some collections are missing fields.');
      console.log('Please check the collections listed above and add the missing fields.');
    }
    console.log('='.repeat(50));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.data) {
      console.error('Details:', JSON.stringify(error.data, null, 2));
    }
    process.exit(1);
  }
}

verifyFields();


