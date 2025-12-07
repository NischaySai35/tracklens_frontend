import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  created_at: string;
};

export type Expense = {
  id: string;
  user_id: string;
  amount: number;
  category: string;
  note: string;
  date: string;
  created_at: string;
};

export type Investment = {
  id: string;
  user_id: string;
  company_name: string;
  created_at: string;
};

export type InvestmentInstallment = {
  id: string;
  investment_id: string;
  amount: number;
  date: string;
  created_at: string;
};

export type UserIncome = {
  id: string;
  user_id: string;
  total_income: number;
  updated_at: string;
};

export const EXPENSE_CATEGORIES = [
  'Food',
  'Education',
  'Skills',
  'Fun Activity',
  'Savings',
  'Grocery',
  'Clothing'
] as const;