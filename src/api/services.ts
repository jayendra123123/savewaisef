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
  MonthlyAnalysisData,
  TodoItem,
  DailySheet,
  TaskReminderSchedule,
  DailySheetDetails,
  DailyRepeatDetails,
  CreateTodoDto,
  UpdateTodoDto,
  StockListResponse,
  AppNotification,
  PhoneAlert,
  NotificationListResponse,
  NotificationPreferences,
  NotificationPreferencesUpdate,
  NotificationType,
  RegisteredDevice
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
  getReport: async (
    period: 'current_month' | 'prev_month' | 'last_6_months' | 'year',
    month?: string
  ) => {
    const res = await apiClient.get('/reports/summary', { params: { period, month } });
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

export const marketApi = {
  getUsageMetrics: async () => {
    const res = await apiClient.get('/market/usage');
    return res.data.data;
  },
  getWatchlist: async () => {
    const res = await apiClient.get('/market/watchlist');
    return res.data.data;
  },
  getAllStocks: async (params?: {
    search?: string;
    exchange?: string;
    country?: string;
    page?: number;
    limit?: number;
  }): Promise<StockListResponse> => {
    const res = await apiClient.get('/market/stocks', { params });
    return res.data.data;
  },
  getPrice: async (symbol: string, assetType = 'STOCK', currency = 'USD') => {
    const res = await apiClient.get('/market/price', {
      params: { symbol, assetType, currency }
    });
    return res.data.data;
  },
  getMetalAnalysis: async (metal: 'GOLD' | 'SILVER' = 'GOLD', currency = 'INR') => {
    const res = await apiClient.get('/market/metal-analysis', {
      params: { metal, currency }
    });
    return res.data.data;
  },
  getAlerts: async () => {
    const res = await apiClient.get('/market/alerts');
    return res.data.data;
  },
  createAlert: async (data: {
    assetType: 'STOCK' | 'GOLD' | 'SILVER';
    symbol: string;
    assetName?: string;
    targetPrice: number;
    condition?: 'ABOVE' | 'BELOW';
    intention?: 'BUY_ON_FALL' | 'MONITOR_GROWTH' | 'PRICE_THRESHOLD';
    currency?: string;
    notes?: string;
  }) => {
    const res = await apiClient.post('/market/alerts', data);
    return res.data.data;
  },
  toggleAlert: async (id: string) => {
    const res = await apiClient.put(`/market/alerts/${id}/toggle`);
    return res.data.data;
  },
  deleteAlert: async (id: string) => {
    const res = await apiClient.delete(`/market/alerts/${id}`);
    return res.data.data;
  },
  evaluateAlerts: async () => {
    const res = await apiClient.post('/market/alerts/evaluate');
    return res.data.data;
  }
};

export const todoApi = {
  getReminderSchedule: async (): Promise<TaskReminderSchedule> => {
    const res = await apiClient.get('/todos/reminder-schedule');
    return res.data.data;
  },
  getTodos: async (): Promise<TodoItem[]> => {
    const res = await apiClient.get('/todos');
    return res.data.data;
  },
  createTodo: async (data: CreateTodoDto): Promise<TodoItem> => {
    const res = await apiClient.post('/todos', data);
    return res.data.data;
  },
  updateTodo: async (id: string, data: UpdateTodoDto): Promise<TodoItem> => {
    const res = await apiClient.put(`/todos/${id}`, data);
    return res.data.data;
  },
  toggleTodo: async (id: string): Promise<TodoItem> => {
    const res = await apiClient.patch(`/todos/${id}/toggle`);
    return res.data.data;
  },
  deleteTodo: async (id: string): Promise<{ id: string }> => {
    const res = await apiClient.delete(`/todos/${id}`);
    return res.data.data;
  },
  clearCompleted: async (): Promise<{ deletedCount: number }> => {
    const res = await apiClient.delete('/todos/completed/all');
    return res.data.data;
  },
  evaluateReminders: async (): Promise<{ evaluated: number; remindersSentCount: number }> => {
    const res = await apiClient.post('/todos/evaluate-reminders');
    return res.data.data;
  }
};

export const dailyLogApi = {
  get: async (date: string, signal?: AbortSignal): Promise<DailySheet> => (await apiClient.get(`/todos/daily/${date}`, { signal })).data.data,
  save: async (date: string, details: DailySheetDetails): Promise<DailySheet> =>
    (await apiClient.put(`/todos/daily/${date}`, details)).data.data,
  clear: async (date: string): Promise<DailySheet> => (await apiClient.delete(`/todos/daily/${date}`)).data.data,
  createRepeat: async (startsOn: string, details: DailyRepeatDetails): Promise<{ id: string }> =>
    (await apiClient.post('/todos/repeats', { ...details, startsOn })).data.data,
  changeRepeat: async (id: string, details: DailyRepeatDetails): Promise<{ effectiveDate: string }> =>
    (await apiClient.put(`/todos/repeats/${id}`, details)).data.data,
  stopRepeat: async (id: string): Promise<{ effectiveDate: string }> =>
    (await apiClient.delete(`/todos/repeats/${id}`)).data.data
};

export interface RegisterDevicePayload {
  deviceId: string;
  platform: 'ios' | 'android' | 'web';
  expoPushToken?: string | null;
  fcmToken?: string | null;
  deviceName?: string | null;
  appVersion?: string | null;
  timezone?: string | null;
}

export const notificationApi = {
  getPhoneAlerts: async (): Promise<PhoneAlert[]> => {
    const res = await apiClient.get('/notifications/phone-alerts', { timeout: 15000 });
    return res.data.data;
  },
  list: async (params: {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
    type?: NotificationType;
  } = {}): Promise<NotificationListResponse> => {
    const res = await apiClient.get('/notifications', { params });
    return res.data.data;
  },
  getUnreadCount: async (): Promise<number> => {
    const res = await apiClient.get('/notifications/unread-count');
    return res.data.data.unreadCount;
  },
  markRead: async (id: string): Promise<AppNotification> => {
    const res = await apiClient.patch(`/notifications/${id}/read`);
    return res.data.data;
  },
  markUnread: async (id: string): Promise<AppNotification> => {
    const res = await apiClient.patch(`/notifications/${id}/unread`);
    return res.data.data;
  },
  markAllRead: async (): Promise<{ updatedCount: number }> => {
    const res = await apiClient.patch('/notifications/read-all');
    return res.data.data;
  },
  remove: async (id: string): Promise<{ id: string }> => {
    const res = await apiClient.delete(`/notifications/${id}`);
    return res.data.data;
  },
  clearRead: async (): Promise<{ deletedCount: number }> => {
    const res = await apiClient.delete('/notifications/read/all');
    return res.data.data;
  },
  getPreferences: async (): Promise<NotificationPreferences> => {
    const res = await apiClient.get('/notifications/preferences');
    return res.data.data;
  },
  updatePreferences: async (data: NotificationPreferencesUpdate): Promise<NotificationPreferences> => {
    const res = await apiClient.put('/notifications/preferences', data);
    return res.data.data;
  },
  listDevices: async (): Promise<RegisteredDevice[]> => {
    const res = await apiClient.get('/notifications/devices');
    return res.data.data;
  },
  registerDevice: async (payload: RegisterDevicePayload): Promise<RegisteredDevice> => {
    const res = await apiClient.post('/notifications/devices', payload, { timeout: 20000 });
    return res.data.data;
  },
  unregisterDevice: async (deviceId: string): Promise<{ removed: boolean }> => {
    const res = await apiClient.delete(`/notifications/devices/${encodeURIComponent(deviceId)}`, { timeout: 8000 });
    return res.data.data;
  },
  sendTest: async (deviceId?: string): Promise<{ notification: AppNotification; deliveryStatus: string }> => {
    const res = await apiClient.post('/notifications/test', { deviceId });
    return res.data.data;
  }
};
