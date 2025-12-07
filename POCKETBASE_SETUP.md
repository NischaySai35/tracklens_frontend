# PocketBase Setup Instructions

## Issue
Collections are being created but fields are not being added programmatically.

## Solution: Add Fields Manually via Admin Dashboard

Since the programmatic field addition isn't working, please add the fields manually through the PocketBase admin dashboard:

### Access the Dashboard
1. Open your browser and go to: `http://127.0.0.1:8090/_/`
2. Login with:
   - Email: `poorvipt12@gmail.com`
   - Password: `poorvi@003`

### Add Fields to Each Collection

#### 1. **users** collection
Add these fields:
- `name` - Type: Text, Required: Yes
- `email` - Type: Email, Required: Yes, Unique: Yes
- `phone` - Type: Text, Required: Yes

#### 2. **expenses** collection
Add these fields:
- `user_id` - Type: Relation, Collection: `users`, Required: Yes, Max select: 1
- `amount` - Type: Number, Required: Yes, Min: 0
- `category` - Type: Select, Required: Yes, Values: `Food`, `Education`, `Skills`, `Fun Activity`, `Savings`, `Grocery`, `Clothing`
- `note` - Type: Text, Required: No
- `date` - Type: Date, Required: No

#### 3. **investments** collection
Add these fields:
- `user_id` - Type: Relation, Collection: `users`, Required: Yes, Max select: 1
- `company_name` - Type: Text, Required: Yes

#### 4. **investment_installments** collection
Add these fields:
- `investment_id` - Type: Relation, Collection: `investments`, Required: Yes, Max select: 1
- `amount` - Type: Number, Required: Yes, Min: 0
- `date` - Type: Date, Required: No

#### 5. **user_income** collection
Add these fields:
- `user_id` - Type: Relation, Collection: `users`, Required: Yes, Unique: Yes, Max select: 1
- `total_income` - Type: Number, Required: No, Min: 0
- `updated_at` - Type: Date, Required: No

## Alternative: Try Programmatic Setup Again

If you want to try the programmatic setup again, run:
```bash
npm run setup-pocketbase
```

Or use the direct setup script:
```bash
node scripts/setup-pocketbase-direct.js
```

## Notes
- The collections are being created successfully
- The issue is specifically with adding fields programmatically
- This might be a version compatibility issue with PocketBase SDK 0.26.3
- Manual addition through the dashboard is the most reliable method

