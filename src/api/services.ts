import { apiClient } from './client';
import {
  User,
  FinancialProfile,
  DashboardResponse,
  ExpenseItem,
  ExpenseCategory,
  BudgetOverview,
  GoalItem,
  AICoachData,
  SavingsData,
  MonthlyAnalysisData
} from '../types';

export const authApi = {
  register: async (email: string, password: string, fullName: string) => {
    const res = await apiClient.post('/auth/register', { email, password, fullName });
    return res.data.data;
  },
  login: async (email: string, password: string) => {
    const res = await apiClient.post('/auth/login', { email, password });
    return res.data.data;
  },
  logout: async () => {
    const res = await apiClient.post('/auth/logout');
    return res.data;
  }
};

export const profileApi = {
  getProfile: async () => {
    const res = await apiClient.get('/profile');
    return res.data.data;
  },
  updateProfile: async (data: {
    monthlyIncome: number;
    monthlySavingsTarget: number;
    currency?: string;
    fullName?: string;
  }) => {
    const res = await apiClient.put('/profile', data);
    return res.data.data;
  }
};

export const dashboardApi = {
  getDashboard: async (month?: string): Promise<DashboardResponse> => {
    const res = await apiClient.get('/dashboard', { params: { month } });
    return res.data.data;
  }
};

export const expenseApi = {
  getExpenses: async (params?: {
    category?: ExpenseCategory;
    month?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get('/expenses', { params });
    return res.data.data;
  },
  createExpense: async (data: {
    amount: number;
    category: ExpenseCategory;
    description: string;
    date?: string;
    selectedMonth?: string;
    note?: string;
  }): Promise<ExpenseItem> => {
    const res = await apiClient.post('/expenses', data);
    return res.data.data;
  },
  updateExpense: async (
    id: string,
    data: Partial<{
      amount: number;
      category: ExpenseCategory;
      description: string;
      date: string;
      selectedMonth?: string;
      note?: string;
    }>
  ): Promise<ExpenseItem> => {
    const res = await apiClient.put(`/expenses/${id}`, data);
    return res.data.data;
  },
  deleteExpense: async (id: string): Promise<void> => {
    await apiClient.delete(`/expenses/${id}`);
  }
};

export const budgetApi = {
  getBudgets: async (month?: string): Promise<BudgetOverview> => {
    const res = await apiClient.get('/budgets', { params: { month } });
    return res.data.data;
  },
  setBudget: async (data: {
    category: ExpenseCategory;
    budgetAmount: number;
    monthYear: string;
  }) => {
    const res = await apiClient.post('/budgets', data);
    return res.data.data;
  },
  deleteBudget: async (id: string) => {
    await apiClient.delete(`/budgets/${id}`);
  }
};

export const savingsApi = {
  getSavingsSummary: async (month?: string): Promise<SavingsData> => {
    const res = await apiClient.get('/savings', { params: { month } });
    return res.data.data;
  }
};

export const goalApi = {
  getGoals: async (): Promise<GoalItem[]> => {
    const res = await apiClient.get('/goals');
    return res.data.data;
  },
  createGoal: async (data: {
    title: string;
    category: string;
    targetAmount: number;
    currentAmount?: number;
    monthlyContribution?: number;
    targetDate?: string;
  }): Promise<GoalItem> => {
    const res = await apiClient.post('/goals', data);
    return res.data.data;
  },
  updateGoal: async (
    id: string,
    data: {
      title?: string;
      targetAmount?: number;
      currentAmount?: number;
      monthlyContribution?: number;
      addContribution?: number;
      status?: string;
    }
  ): Promise<GoalItem> => {
    const res = await apiClient.put(`/goals/${id}`, data);
    return res.data.data;
  },
  deleteGoal: async (id: string): Promise<void> => {
    await apiClient.delete(`/goals/${id}`);
  }
};

export const reportApi = {
  getReport: async (period: 'current_month' | 'prev_month' | 'last_6_months' | 'year') => {
    const res = await apiClient.get('/reports/summary', { params: { period } });
    return res.data.data;
  }
};

export const aiApi = {
  analyzeFinances: async (monthYear?: string): Promise<{ insight: AICoachData }> => {
    const res = await apiClient.post('/ai/analyze', { monthYear });
    return res.data.data;
  },
  getInsights: async (month?: string): Promise<AICoachData> => {
    const res = await apiClient.get('/ai/insights', { params: { month } });
    return res.data.data;
  }
};

export const analysisApi = {
  getMonthlyAnalysis: async (month?: string): Promise<MonthlyAnalysisData> => {
    const res = await apiClient.get('/analysis/monthly', { params: { month } });
    return res.data.data;
  },
  refreshAiAnalysis: async (month?: string): Promise<MonthlyAnalysisData> => {
    const res = await apiClient.post('/analysis/monthly/ai', { month });
    return res.data.data;
  }
};
