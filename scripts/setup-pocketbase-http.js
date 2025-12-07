const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

async function setupPocketBase() {
  try {
    // Authenticate
    console.log('🔐 Authenticating...');
    const authResponse = await fetch(`${POCKETBASE_URL}/api/admins/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identity: ADMIN_EMAIL,
        password: ADMIN_PASSWORD
      })
    });
    
    if (!authResponse.ok) {
      throw new Error(`Auth failed: ${authResponse.statusText}`);
    }
    
    const authData = await authResponse.json();
    const token = authData.token;
    console.log('✅ Authenticated successfully!\n');
    
    // Helper to make authenticated requests
    async function apiRequest(endpoint, method = 'GET', body = null) {
      const options = {
        method,
        headers: {
          'Authorization': token,
          'Content-Type': 'application/json'
        }
      };
      if (body) {
        options.body = JSON.stringify(body);
      }
      const response = await fetch(`${POCKETBASE_URL}${endpoint}`, options);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(`API error: ${JSON.stringify(data)}`);
      }
      return data;
    }
    
    // Get or create users collection
    console.log('1️⃣  Setting up users collection...');
    let usersCollection;
    try {
      const collections = await apiRequest('/api/collections?filter=(name="users")');
      if (collections.items && collections.items.length > 0) {
        usersCollection = collections.items[0];
        console.log(`   Collection exists (ID: ${usersCollection.id})`);
      }
    } catch (e) {
      // Create it
      usersCollection = await apiRequest('/api/collections', 'POST', {
        name: 'users',
        type: 'base',
        schema: [
          { name: 'name', type: 'text', required: true, options: {} },
          { name: 'email', type: 'email', required: true, unique: true, options: {} },
          { name: 'phone', type: 'text', required: true, options: {} }
        ]
      });
      console.log(`   Created collection`);
    }
    
    // Update users collection with fields
    const usersFields = (usersCollection.schema || []).filter(f => !f.system);
    if (usersFields.length === 0) {
      console.log('   Adding fields...');
      const existingFields = usersCollection.schema || [];
      const newFields = [
        { name: 'name', type: 'text', required: true, options: {} },
        { name: 'email', type: 'email', required: true, unique: true, options: {} },
        { name: 'phone', type: 'text', required: true, options: {} }
      ];
      
      const updated = await apiRequest(`/api/collections/${usersCollection.id}`, 'PATCH', {
        schema: [...existingFields, ...newFields]
      });
      
      console.log(`   ✅ Updated! Fields: ${(updated.schema || []).filter(f => !f.system).map(f => f.name).join(', ') || 'none'}`);
    } else {
      console.log(`   ✅ Already has fields: ${usersFields.map(f => f.name).join(', ')}`);
    }
    
    console.log('\n✨ Setup completed!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  }
}

setupPocketBase();

