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

export interface AICoachData {
  _id?: string;
  summary: string;
  insights: string[];
  warnings: string[];
  recommendations: string[];
  goalAdvice: string[];
  disclaimer: string;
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
