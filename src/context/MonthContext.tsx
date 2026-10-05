import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

export const getCurrentMonthString = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

export const formatMonthLabel = (monthYear: string): string => {
  if (!monthYear || !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthYear)) {
    return 'Current Month';
  }
  const [yearStr, monthStr] = monthYear.split('-');
  const monthIdx = parseInt(monthStr, 10) - 1;
  return `${MONTH_NAMES[monthIdx] || 'Month'} ${yearStr}`;
};

export const getPreviousMonth = (monthYear: string): string => {
  if (!monthYear || !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthYear)) {
    return getCurrentMonthString();
  }
  const [yearStr, monthStr] = monthYear.split('-');
  let y = parseInt(yearStr, 10);
  let m = parseInt(monthStr, 10) - 1;
  if (m < 1) {
    m = 12;
    y -= 1;
  }
  return `${y}-${String(m).padStart(2, '0')}`;
};

export const getNextMonth = (monthYear: string): string => {
  if (!monthYear || !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthYear)) {
    return getCurrentMonthString();
  }
  const [yearStr, monthStr] = monthYear.split('-');
  let y = parseInt(yearStr, 10);
  let m = parseInt(monthStr, 10) + 1;
  if (m > 12) {
    m = 1;
    y += 1;
  }
  return `${y}-${String(m).padStart(2, '0')}`;
};

export interface MonthContextType {
  activeMonth: string; // 'YYYY-MM'
  monthLabel: string; // e.g. 'October 2026'
  isCurrentMonth: boolean;
  hasFutureMonth: boolean;
  setActiveMonth: (month: string) => void;
  goToPreviousMonth: () => void;
  goToNextMonth: () => void;
  jumpToCurrentMonth: () => void;
  formatMonthLabel: (month: string) => string;
}

const MonthContext = createContext<MonthContextType>({} as MonthContextType);

export const MonthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const currentMonthStr = useMemo(() => getCurrentMonthString(), []);
  const [activeMonth, setActiveMonthState] = useState<string>(currentMonthStr);

  const setActiveMonth = useCallback((month: string) => {
    if (month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      setActiveMonthState(month);
    }
  }, []);

  const goToPreviousMonth = useCallback(() => {
    setActiveMonthState((prev) => getPreviousMonth(prev));
  }, []);

  const goToNextMonth = useCallback(() => {
    setActiveMonthState((prev) => {
      const next = getNextMonth(prev);
      const cur = getCurrentMonthString();
      if (next <= cur) {
        return next;
      }
      return prev;
    });
  }, []);

  const jumpToCurrentMonth = useCallback(() => {
    setActiveMonthState(getCurrentMonthString());
  }, []);

  const isCurrentMonth = activeMonth === currentMonthStr;
  const hasFutureMonth = activeMonth < currentMonthStr;
  const monthLabel = useMemo(() => formatMonthLabel(activeMonth), [activeMonth]);

  const value = useMemo(
    () => ({
      activeMonth,
      monthLabel,
      isCurrentMonth,
      hasFutureMonth,
      setActiveMonth,
      goToPreviousMonth,
      goToNextMonth,
      jumpToCurrentMonth,
      formatMonthLabel
    }),
    [
      activeMonth,
      monthLabel,
      isCurrentMonth,
      hasFutureMonth,
      setActiveMonth,
      goToPreviousMonth,
      goToNextMonth,
      jumpToCurrentMonth
    ]
  );

  return <MonthContext.Provider value={value}>{children}</MonthContext.Provider>;
};

export const useMonth = () => {
  const context = useContext(MonthContext);
  if (!context) {
    throw new Error('useMonth must be used within a MonthProvider');
  }
  return context;
};
