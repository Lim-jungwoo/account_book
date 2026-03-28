import { fallbackData } from './fallback-data';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export type TransactionType = 'INCOME' | 'EXPENSE';

export type Category = {
  id: number;
  name: string;
  color: string;
  icon: string;
  type: TransactionType;
};

export type Transaction = {
  id: number;
  title: string;
  amount: number;
  type: TransactionType;
  occurredAt: string;
  note: string | null;
  category: Category;
};

export type DashboardData = {
  month: string;
  metrics: {
    income: number;
    expense: number;
    balance: number;
  };
  categoryBreakdown: Array<{
    name: string;
    total: number;
  }>;
  recentTransactions: Transaction[];
  categories: Category[];
};

export type CreateTransactionInput = {
  title: string;
  amount: number;
  type: TransactionType;
  occurredAt: string;
  note?: string;
  categoryId: number;
};

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...init,
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function getDashboardData(month: string): Promise<DashboardData> {
  try {
    return await fetchJson<DashboardData>(`/transactions/summary?month=${month}`);
  } catch {
    return fallbackData;
  }
}

export async function createTransaction(input: CreateTransactionInput) {
  return fetchJson<Transaction>('/transactions', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
