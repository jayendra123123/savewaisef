export const formatCurrency = (
  amount: number | undefined | null,
  currency = '₹'
): string => {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return `${currency}0`;
  }
  const formatted = Math.abs(amount).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  });
  return amount < 0 ? `-${currency}${formatted}` : `${currency}${formatted}`;
};

export const formatDate = (dateString: string | undefined): string => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

export const formatPercentage = (val: number | undefined): string => {
  if (val === undefined || val === null || isNaN(val)) return '0%';
  return `${Math.round(val * 10) / 10}%`;
};

export const toIsoDateString = (date = new Date()): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getDefaultDateForMonth = (monthStr?: string): string => {
  if (monthStr && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthStr)) {
    return `${monthStr}-01`;
  }
  return toIsoDateString(new Date());
};

export const isValidDateIso = (str: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(str);
  return !isNaN(d.getTime());
};

