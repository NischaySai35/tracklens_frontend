import PocketBase from 'pocketbase';

const POCKETBASE_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'poorvipt12@gmail.com';
const ADMIN_PASSWORD = 'poorvi@003';

const pb = new PocketBase(POCKETBASE_URL);

async function addDemoData() {
  try {
    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log('✅ Authenticated successfully!\n');

    console.log('📝 Adding demo data...\n');

    // 1. Create a demo user
    console.log('1️⃣  Creating demo user...');
    let user;
    try {
      // Check if demo user already exists
      user = await pb.collection('users').getFirstListItem('email="demo@example.com"');
      console.log(`   ✅ Demo user already exists (ID: ${user.id})`);
    } catch (error) {
      if (error.status === 404) {
        user = await pb.collection('users').create({
          name: 'Demo User',
          email: 'demo@example.com',
          phone: '+1234567890'
        });
        console.log(`   ✅ Created demo user (ID: ${user.id})`);
      } else {
        throw error;
      }
    }

    // 2. Set user income
    console.log('\n2️⃣  Setting user income...');
    try {
      const existingIncome = await pb.collection('user_income').getFirstListItem(`user_id="${user.id}"`);
      await pb.collection('user_income').update(existingIncome.id, {
        total_income: 5000,
        updated_at: new Date().toISOString().split('T')[0]
      });
      console.log(`   ✅ Updated income: $5000`);
    } catch (error) {
      if (error.status === 404) {
        await pb.collection('user_income').create({
          user_id: user.id,
          total_income: 5000,
          updated_at: new Date().toISOString().split('T')[0]
        });
        console.log(`   ✅ Created income: $5000`);
      } else {
        throw error;
      }
    }

    // 3. Add some expenses
    console.log('\n3️⃣  Adding demo expenses...');
    const expenses = [
      { amount: 50, category: 'Food', note: 'Lunch at restaurant', date: new Date().toISOString().split('T')[0] },
      { amount: 200, category: 'Education', note: 'Online course', date: new Date(Date.now() - 86400000).toISOString().split('T')[0] },
      { amount: 30, category: 'Grocery', note: 'Weekly groceries', date: new Date(Date.now() - 172800000).toISOString().split('T')[0] },
      { amount: 100, category: 'Skills', note: 'Programming book', date: new Date(Date.now() - 259200000).toISOString().split('T')[0] },
      { amount: 75, category: 'Fun Activity', note: 'Movie tickets', date: new Date(Date.now() - 345600000).toISOString().split('T')[0] }
    ];

    for (const expense of expenses) {
      try {
        await pb.collection('expenses').create({
          user_id: user.id,
          ...expense
        });
        console.log(`   ✅ Added expense: $${expense.amount} - ${expense.category}`);
      } catch (error) {
        console.log(`   ⚠️  Expense might already exist: ${expense.category} - ${error.message}`);
      }
    }

    // 4. Create an investment
    console.log('\n4️⃣  Creating demo investment...');
    let investment;
    try {
      investment = await pb.collection('investments').getFirstListItem(`user_id="${user.id}" && company_name="Tech Stocks"`);
      console.log(`   ✅ Investment already exists (ID: ${investment.id})`);
    } catch (error) {
      if (error.status === 404) {
        investment = await pb.collection('investments').create({
          user_id: user.id,
          company_name: 'Tech Stocks'
        });
        console.log(`   ✅ Created investment: Tech Stocks (ID: ${investment.id})`);
      } else {
        throw error;
      }
    }

    // 5. Add investment installments
    console.log('\n5️⃣  Adding investment installments...');
    const installments = [
      { amount: 500, date: new Date().toISOString().split('T')[0] },
      { amount: 500, date: new Date(Date.now() - 2592000000).toISOString().split('T')[0] },
      { amount: 500, date: new Date(Date.now() - 5184000000).toISOString().split('T')[0] }
    ];

    for (const installment of installments) {
      try {
        await pb.collection('investment_installments').create({
          investment_id: investment.id,
          ...installment
        });
        console.log(`   ✅ Added installment: $${installment.amount} on ${installment.date}`);
      } catch (error) {
        console.log(`   ⚠️  Installment might already exist: ${error.message}`);
      }
    }

    // 6. Verify all data
    console.log('\n' + '='.repeat(50));
    console.log('📊 Verifying demo data...\n');

    const userExpenses = await pb.collection('expenses').getFullList({
      filter: `user_id="${user.id}"`
    });
    console.log(`   Expenses: ${userExpenses.length} records`);

    const userInvestments = await pb.collection('investments').getFullList({
      filter: `user_id="${user.id}"`
    });
    console.log(`   Investments: ${userInvestments.length} records`);

    const investmentInstallments = await pb.collection('investment_installments').getFullList({
      filter: `investment_id="${investment.id}"`
    });
    console.log(`   Investment Installments: ${investmentInstallments.length} records`);

    const userIncome = await pb.collection('user_income').getFirstListItem(`user_id="${user.id}"`);
    console.log(`   User Income: $${userIncome.total_income}`);

    console.log('\n' + '='.repeat(50));
    console.log('✅ Demo data added successfully!');
    console.log('='.repeat(50));
    console.log('\n🎉 Your Expense Tracker is ready to use!');
    console.log(`\n📱 You can now test the application with:`);
    console.log(`   Email: demo@example.com`);
    console.log(`   User ID: ${user.id}`);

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

addDemoData();


