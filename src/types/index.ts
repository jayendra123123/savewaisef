export const EXPENSE_CATEGORIES = [
  'Food',
  'Home',
  'Transport',
  'Shopping',
  'Bills',
  'Education',
  'Health',
  'Gold / Investment',
  'Entertainment',
  'Daily Expenses',
  'Other'
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type GoalCategory =
  | 'Emergency Fund'
  | 'Phone'
  | 'Laptop'
  | 'Bike'
  | 'Education'
  | 'Travel'
  | 'House'
  | 'Other';

export interface User {
  id: string;
  email: string;
  fullName: string;
}

export interface FinancialProfile {
  monthlyIncome: number;
  monthlySavingsTarget: number;
  availableSpendingBudget: number;
  currency: string;
  onboardingCompleted: boolean;
}

export interface ExpenseItem {
  _id: string;
  userId: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  description: string;
  note?: string;
  createdAt: string;
}

export interface BudgetCategoryItem {
  id?: string;
  category: ExpenseCategory;
  budgetAmount: number;
  actualSpent: number;
  remainingAmount: number;
  percentageUsed: number;
  status: 'SAFE' | 'NEAR_LIMIT' | 'OVER_BUDGET';
}

export interface BudgetOverview {
  monthYear: string;
  totalBudgeted: number;
  totalSpent: number;
  overallRemaining: number;
  overallStatus: 'SAFE' | 'NEAR_LIMIT' | 'OVER_BUDGET';
  categories: BudgetCategoryItem[];
  warnings: string[];
}

export interface GoalItem {
  id: string;
  title: string;
  category: GoalCategory;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution: number;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'PAUSED';
  targetDate?: string;
  metrics: {
    targetAmount: number;
    currentAmount: number;
    remainingAmount: number;
    progressPercentage: number;
    estimatedMonths: number;
    estimatedCompletionDate: string | null;
    isCompleted: boolean;
  };
}

export interface DashboardResponse {
  currency: string;
  monthYear: string;
  monthlyIncome: number;
  savingsTarget: number;
  availableSpendingBudget: number;
  totalExpenses: number;
  remainingBudget: number;
  savingsRate: number;
  targetSavingsRate: number;
  topCategory: {
    category: string;
    amount: number;
    percentage: number;
  } | null;
  recentTransactions: ExpenseItem[];
  categoryBreakdown: Array<{
    category: string;
    amount: number;
    percentage: number;
  }>;
  alerts: string[];
  aiSummary: {
    summary: string;
    generatedAt: string;
  } | null;
  budgetHealth: {
    totalBudgeted: number;
    totalSpent: number;
    overallStatus: 'SAFE' | 'NEAR_LIMIT' | 'OVER_BUDGET';
  };
  goalCount: {
    total: number;
    completed: number;
  };
}

export interface AICoachSaveOpportunity {
  category: string;
  insight: string;
  suggestedCut?: number;
  potentialSavings?: number;
  projectedSavingsTotal?: number;
}

export interface AICoachGoalItem {
  goalTitle: string;
  progressText: string;
  advice: string;
}

export interface AICoachData {
  _id?: string;
  summary: string;
  financialSummary?: {
    earnedText: string;
    spentText: string;
    savedText: string;
    targetStatusText: string;
    momChangeText: string;
  };
  spendingAnalysis?: {
    overview: string;
    topCategoryInsights: string[];
    unnecessarySpending: string[];
  };
  warnings: string[];
  saveMoreOpportunities?: AICoachSaveOpportunity[];
  goalProgress?: AICoachGoalItem[];
  actionPlan?: string[];
  insights: string[];
  recommendations: string[];
  goalAdvice: string[];
  disclaimer: string;
  rawMetricsSnapshot?: Record<string, any>;
  generatedAt: string;
}

export interface SavingsHistoryItem {
  monthYear: string;
  income: number;
  targetSavings: number;
  actualSavings: number;
  totalExpenses: number;
  savingsRate: number;
  targetAchieved: boolean;
}

export interface SavingsData {
  currentMonth: string;
  monthlySavingsTarget: number;
  actualSavings: number;
  savingsRate: number;
  totalExpenses: number;
  monthlyIncome: number;
  annualTargetProjection: number;
  targetAchieved: boolean;
  history: SavingsHistoryItem[];
}

export interface MonthlyAnalysisSummary {
  monthlyIncome: number;
  savingsTarget: number;
  totalExpenses: number;
  availableSpendingBudget: number;
  remainingBudget: number;
  actualSavings: number;
  savingsRate: number;
  targetSavingsRate: number;
  transactionCount: number;
  isTargetAchieved: boolean;
  savingsTargetDifference: number;
}

export interface MonthlyComparison {
  currentMonthExpenses: number;
  previousMonthExpenses: number;
  hasPreviousMonthData: boolean;
  difference: number;
  percentageChange: number;
  trend: 'INCREASED' | 'DECREASED' | 'UNCHANGED';
  indicatorMessage: string;
}

export interface CategoryBreakdownItem {
  category: string;
  currentAmount: number;
  percentage: number;
  previousAmount: number;
  change: number;
  changePercentage: number;
  trend: 'INCREASED' | 'DECREASED' | 'UNCHANGED';
  isHighest: boolean;
}

export interface TopExpenseItem {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: string;
}

export interface CategoryComparisonItem {
  category: string;
  current: number;
  previous: number;
  change: number;
  changePercentage: number;
  trend: 'INCREASED' | 'DECREASED' | 'UNCHANGED';
  isSignificantIncrease: boolean;
}

export interface SpendingTrendItem {
  month: string;
  label: string;
  totalExpenses: number;
  income: number;
  savings: number;
}

export interface DailySpendingData {
  days: Array<{
    day: number;
    date: string;
    amount: number;
    count: number;
  }>;
  highestDay: {
    day: number;
    date: string;
    amount: number;
  } | null;
  highestDayHighlight: string | null;
}

export interface BudgetPerformanceData {
  monthlySpendingBudget: number;
  actualSpending: number;
  remaining: number;
  percentageUsed: number;
  status: 'ON_TRACK' | 'NEAR_LIMIT' | 'OVER_BUDGET';
  categories: Array<{
    category: string;
    budgetAmount: number;
    actualSpent: number;
    remainingAmount: number;
    percentageUsed: number;
    status: 'SAFE' | 'NEAR_LIMIT' | 'OVER_BUDGET';
  }>;
}

export interface MonthlySavingsAnalysis {
  savingsTarget: number;
  actualSavings: number;
  savingsRate: number;
  previousMonthSavings: number;
  savingsChange: number;
  yearToDateSavings: number;
  targetStatus: 'ACHIEVED' | 'MISSED' | 'NO_TARGET';
  targetMessage: string;
}

export interface InsightCardItem {
  id: string;
  title: string;
  message: string;
  type: 'SPENDING' | 'CATEGORY' | 'IMPROVEMENT' | 'SAVINGS' | 'BUDGET';
  status: 'POSITIVE' | 'WARNING' | 'NEUTRAL';
}

export interface MonthlyAiAnalysis {
  summary: string;
  biggestSpendingArea: string;
  biggestChanges: string[];
  positiveBehavior: string[];
  concerns: string[];
  savingsOpportunities: string[];
  budgetRecommendations: string[];
  actionableTips: string[];
  disclaimer: string;
}

export interface MonthlyAnalysisData {
  selectedMonth: string;
  monthLabel: string;
  previousMonth: string;
  previousMonthLabel: string;
  currency: string;
  isCurrentMonth: boolean;
  hasFutureMonth: boolean;
  summary: MonthlyAnalysisSummary;
  comparison: MonthlyComparison;
  topCategory: {
    category: string;
    amount: number;
    percentage: number;
    highlightText: string;
  } | null;
  categoryBreakdown: CategoryBreakdownItem[];
  topExpenses: TopExpenseItem[];
  categoryComparison: CategoryComparisonItem[];
  spendingTrends: SpendingTrendItem[];
  dailySpending: DailySpendingData;
  budgetPerformance: BudgetPerformanceData;
  savingsAnalysis: MonthlySavingsAnalysis;
  insightCards: InsightCardItem[];
  aiAnalysis: MonthlyAiAnalysis;
}

export type AssetType = 'STOCK' | 'GOLD' | 'SILVER';
export type AlertCondition = 'ABOVE' | 'BELOW';
export type AlertStatus = 'ACTIVE' | 'TRIGGERED' | 'DISABLED';
export type AlertIntention = 'BUY_ON_FALL' | 'MONITOR_GROWTH' | 'PRICE_THRESHOLD';

export interface MetalAiAnalysis {
  trend: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  summary: string;
  explanation: string;
  recommendation: string;
  educationalTakeaway: string;
  disclaimer: string;
  analyzedAt: string;
}

export interface MetalMarketAnalysisResponse {
  price: MarketPriceItem;
  aiAnalysis: MetalAiAnalysis;
}

export interface PriceAlertItem {
  _id: string;
  userId: string;
  assetType: AssetType;
  symbol: string;
  assetName: string;
  targetPrice: number;
  currency: string;
  condition: AlertCondition;
  intention?: AlertIntention;
  initialPrice: number;
  currentPrice: number | null;
  status: AlertStatus;
  triggeredAt: string | null;
  triggeredPrice: number | null;
  notificationMessage: string | null;
  isRead: boolean;
  notificationSent?: boolean;
  notificationSentAt?: string | null;
  notes?: string | null;
  aiAnalysis?: MetalAiAnalysis | null;
  createdAt: string;
  updatedAt: string;
}

export interface MarketPriceItem {
  symbol: string;
  assetType: AssetType;
  name: string;
  price: number;
  priceGram24k?: number;
  priceGram22k?: number;
  change: number;
  percentChange: number;
  high: number;
  low: number;
  currency: string;
  source: 'TWELVE_DATA' | 'GOLD_API' | 'FALLBACK';
  updatedAt: string;
}

export interface TwelveDataStockItem {
  symbol: string;
  name: string;
  currency: string;
  exchange: string;
  mic_code?: string;
  country: string;
  type: string;
}

export interface StockListResponse {
  stocks: TwelveDataStockItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  availableExchanges: string[];
}

export interface TwelveDataUsageMetrics {
  utcDate: string;
  creditsUsed: number;
  remainingCredits: number;
  limit: number;
  isLimitReached: boolean;
  blockedRequests: number;
  lastRequestAt: string | null;
  lastError: string | null;
  displayText: string;
}

export type TodoPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type DueTimeSlot = 'MORNING' | 'EVENING' | 'NIGHT';

export interface TodoRemindersSent {
  dueSlot: boolean;
  dayBefore: boolean;
  dueEvening: boolean;
}

export interface TodoItem {
  _id: string;
  userId: string;
  title: string;
  description: string;
  category?: string;
  sheetDate?: string | null;
  repeatRuleId?: string | null;
  isCompleted: boolean;
  priority: TodoPriority;
  dueDate: string | null;
  dueTimeSlot?: DueTimeSlot;
  remindersSent?: TodoRemindersSent;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTodoDto {
  title: string;
  description?: string;
  category?: string;
  sheetDate?: string | null;
  isCompleted?: boolean;
  priority?: TodoPriority;
  dueDate?: string | null;
  dueTimeSlot?: DueTimeSlot;
}

export interface UpdateTodoDto {
  title?: string;
  description?: string | null;
  category?: string;
  sheetDate?: string | null;
  priority?: TodoPriority;
  dueTimeSlot?: DueTimeSlot;
  isCompleted?: boolean;
  dueDate?: string | null;
}

export interface DailySheetDetails {
  title: string;
  notes: string;
  showRepeats: boolean;
}

export interface DailySheet extends DailySheetDetails {
  date: string;
  today: string;
  customized: boolean;
  tasks: TodoItem[];
}

export interface TaskReminderSchedule {
  enabled: boolean;
  timezone: string;
  reminders: {
    id: string;
    todoId: string;
    sheetDate: string;
    at: string;
    kind: 'due' | 'before' | 'evening';
  }[];
}

export type DailyRepeatDetails = Pick<CreateTodoDto, 'title' | 'description' | 'category' | 'priority' | 'dueTimeSlot'>;

// ---------------------------------------------------------------------------
// Push notifications
// ---------------------------------------------------------------------------

export type NotificationType = 'PRICE_ALERT' | 'TODO_REMINDER' | 'BUDGET_ALERT' | 'SYSTEM';
export type NotificationDeliveryStatus = 'PENDING' | 'SENDING' | 'SENT' | 'FAILED' | 'NO_DEVICES' | 'SKIPPED';

export interface AppNotification {
  _id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, any> & { screen?: string };
  isRead: boolean;
  readAt: string | null;
  delivery: { status: NotificationDeliveryStatus; sentAt: string | null };
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  items: AppNotification[];
  unreadCount: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export interface PhoneAlert {
  id: string;
  type: Exclude<NotificationType, 'TODO_REMINDER'>;
  title: string;
  screen: string;
  createdAt: string;
}

export interface NotificationPreferences {
  _id: string;
  userId: string;
  pushEnabled: boolean;
  priceAlerts: boolean;
  todoReminders: boolean;
  budgetAlerts: boolean;
  systemNotifications: boolean;
  timezone: string;
  updatedAt: string;
}

export type NotificationPreferencesUpdate = Partial<
  Pick<
    NotificationPreferences,
    'pushEnabled' | 'priceAlerts' | 'todoReminders' | 'budgetAlerts' | 'systemNotifications' | 'timezone'
  >
>;

export interface RegisteredDevice {
  _id: string;
  deviceId: string;
  platform: 'ios' | 'android' | 'web';
  deviceName?: string | null;
  appVersion?: string | null;
  isActive: boolean;
  lastSeenAt: string;
  lastError?: string | null;
}
