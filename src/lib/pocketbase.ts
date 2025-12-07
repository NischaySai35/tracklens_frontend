import PocketBase from 'pocketbase';

const POCKETBASE_URL = import.meta.env.VITE_POCKETBASE_URL || 'http://127.0.0.1:8090';

export const pb = new PocketBase(POCKETBASE_URL);

// Types
export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  created: string;
};

export type Expense = {
  id: string;
  user_id: string;
  amount: number;
  category: string | string[] | null;
  note?: string | null;
  date?: string | null;
  created: string;
};

export type Investment = {
  id: string;
  user_id: string;
  company_name: string;
  created: string;
};

export type InvestmentInstallment = {
  id: string;
  investment_id: string;
  amount: number;
  date: string;
  created: string;
};

export type UserIncome = {
  id: string;
  user_id: string;
  total_income: number;
  updated_at: string;
};

// Category values must match PocketBase field values exactly
export const EXPENSE_CATEGORIES = [
  'Education',
  'food',
  'skills',
  'fun activity',
  'savings',
  'grocery',
  'clothing'
] as const;

// Display names for UI (capitalized)
export const EXPENSE_CATEGORY_DISPLAY: Record<string, string> = {
  'Education': 'Education',
  'food': 'Food',
  'skills': 'Skills',
  'fun activity': 'Fun Activity',
  'savings': 'Savings',
  'grocery': 'Grocery',
  'clothing': 'Clothing'
};

export const normalizeExpenseCategory = (category: Expense['category']): string => {
  if (!category) {
    return '';
  }

  if (typeof category === 'string') {
    return category;
  }

  if (Array.isArray(category)) {
    const firstValue = category.find(value => typeof value === 'string');
    return firstValue || '';
  }

  return '';
};

export const getExpenseCategoryDisplay = (category: Expense['category']): string => {
  const normalized = normalizeExpenseCategory(category);
  if (!normalized) {
    return 'Uncategorized';
  }
  return EXPENSE_CATEGORY_DISPLAY[normalized] || normalized;
};

