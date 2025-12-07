import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function setupAPIRules() {
  try {
    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log('✅ Authenticated successfully!\n');

    const collections = ['users', 'expenses', 'investments', 'investment_installments', 'user_income'];

    console.log('📝 Setting up API rules for collections...\n');

    for (const collectionName of collections) {
      try {
        const collection = await pb.collections.getFirstListItem(`name="${collectionName}"`);
        
        console.log(`\n📋 Updating ${collectionName}...`);
        
        // Set API rules to allow public access (for development)
        // In production, you should set proper authentication rules
        const updateData = {
          listRule: '', // Empty = public access
          viewRule: '', // Empty = public access
          createRule: '', // Empty = public access
          updateRule: '', // Empty = public access
          deleteRule: '' // Empty = public access
        };

        await pb.collections.update(collection.id, updateData);
        console.log(`   ✅ Updated API rules for ${collectionName}`);
        console.log(`   Rules: list=${updateData.listRule || 'public'}, view=${updateData.viewRule || 'public'}, create=${updateData.createRule || 'public'}`);
        
      } catch (error) {
        console.error(`   ❌ Error updating ${collectionName}:`, error.message);
      }
    }

    console.log('\n✨ API rules setup completed!');
    console.log('\n⚠️  Note: These rules allow public access. For production, set proper authentication rules.');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.data) {
      console.error('Details:', JSON.stringify(error.data, null, 2));
    }
    process.exit(1);
  }
}

setupAPIRules();

