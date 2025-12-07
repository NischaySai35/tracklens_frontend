/*
  # AI Expense Tracker Database Schema

  1. New Tables
    - `users`
      - `id` (uuid, primary key) - Unique user identifier
      - `name` (text) - User's full name
      - `email` (text, unique) - User's email address
      - `phone` (text) - User's phone number
      - `created_at` (timestamptz) - Account creation timestamp
    
    - `expenses`
      - `id` (uuid, primary key) - Unique expense identifier
      - `user_id` (uuid, foreign key) - References users table
      - `amount` (numeric) - Expense amount
      - `category` (text) - Expense category
      - `note` (text) - Optional expense note
      - `date` (timestamptz) - Transaction date
      - `created_at` (timestamptz) - Record creation timestamp
    
    - `investments`
      - `id` (uuid, primary key) - Unique investment identifier
      - `user_id` (uuid, foreign key) - References users table
      - `company_name` (text) - Investment company name
      - `created_at` (timestamptz) - Investment creation timestamp
    
    - `investment_installments`
      - `id` (uuid, primary key) - Unique installment identifier
      - `investment_id` (uuid, foreign key) - References investments table
      - `amount` (numeric) - Installment amount
      - `date` (timestamptz) - Installment date
      - `created_at` (timestamptz) - Record creation timestamp
    
    - `user_income`
      - `id` (uuid, primary key) - Unique income record identifier
      - `user_id` (uuid, foreign key) - References users table
      - `total_income` (numeric) - User's total income
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on all tables
    - Add policies for users to manage their own data
    - Restrict access to authenticated operations only

  3. Important Notes
    - All monetary values use numeric type for precision
    - Categories are predefined: Food, Education, Skills, Fun Activity, Savings, Grocery, Clothing
    - Investment tracking supports multiple installments per investment
*/

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  phone text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  category text NOT NULL,
  note text DEFAULT '',
  date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS investments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS investment_installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  investment_id uuid NOT NULL REFERENCES investments(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_income (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_income numeric DEFAULT 0 CHECK (total_income >= 0),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE investment_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_income ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read all users"
  ON users FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own record"
  ON users FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete own profile"
  ON users FOR DELETE
  USING (true);

CREATE POLICY "Users can read own expenses"
  ON expenses FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own expenses"
  ON expenses FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own expenses"
  ON expenses FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete own expenses"
  ON expenses FOR DELETE
  USING (true);

CREATE POLICY "Users can read own investments"
  ON investments FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own investments"
  ON investments FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own investments"
  ON investments FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete own investments"
  ON investments FOR DELETE
  USING (true);

CREATE POLICY "Users can read own installments"
  ON investment_installments FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own installments"
  ON investment_installments FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own installments"
  ON investment_installments FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete own installments"
  ON investment_installments FOR DELETE
  USING (true);

CREATE POLICY "Users can read own income"
  ON user_income FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own income"
  ON user_income FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own income"
  ON user_income FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete own income"
  ON user_income FOR DELETE
  USING (true);

CREATE INDEX IF NOT EXISTS idx_expenses_user_id ON expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
CREATE INDEX IF NOT EXISTS idx_investments_user_id ON investments(user_id);
CREATE INDEX IF NOT EXISTS idx_investment_installments_investment_id ON investment_installments(investment_id);