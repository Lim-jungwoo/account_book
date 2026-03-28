import type { DashboardData } from './api';

export const fallbackData: DashboardData = {
  month: '2026-03',
  metrics: {
    income: 3200000,
    expense: 110000,
    balance: 3090000,
  },
  categoryBreakdown: [
    { name: '식비', total: 12000 },
    { name: '교통', total: 55000 },
    { name: '생활', total: 43000 },
  ],
  recentTransactions: [
    {
      id: 1,
      title: '3월 급여',
      amount: 3200000,
      type: 'INCOME',
      occurredAt: '2026-03-05T09:00:00.000Z',
      note: null,
      category: { id: 1, name: '월급', color: '#166534', icon: 'wallet', type: 'INCOME' },
    },
    {
      id: 2,
      title: '지하철 충전',
      amount: 55000,
      type: 'EXPENSE',
      occurredAt: '2026-03-07T00:30:00.000Z',
      note: null,
      category: { id: 2, name: '교통', color: '#2563eb', icon: 'train', type: 'EXPENSE' },
    },
    {
      id: 3,
      title: '생활용품 구매',
      amount: 43000,
      type: 'EXPENSE',
      occurredAt: '2026-03-08T05:00:00.000Z',
      note: '세제, 휴지',
      category: { id: 3, name: '생활', color: '#7c3aed', icon: 'shopping-bag', type: 'EXPENSE' },
    },
  ],
  categories: [
    { id: 1, name: '월급', color: '#166534', icon: 'wallet', type: 'INCOME' },
    { id: 2, name: '프리랜서', color: '#0f766e', icon: 'briefcase', type: 'INCOME' },
    { id: 3, name: '식비', color: '#dc2626', icon: 'utensils', type: 'EXPENSE' },
    { id: 4, name: '교통', color: '#2563eb', icon: 'train', type: 'EXPENSE' },
    { id: 5, name: '생활', color: '#7c3aed', icon: 'shopping-bag', type: 'EXPENSE' },
  ],
};
