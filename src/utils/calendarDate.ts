const toDate = (date: string) => new Date(`${date}T12:00:00Z`);

export const deviceDate = (date = new Date()) => [
  date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')
].join('-');

export const validCalendarDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01' || value > '9999-12-30') return false;
  const date = toDate(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const shiftDate = (value: string, days: number) => {
  const date = toDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  const result = date.toISOString().slice(0, 10);
  return validCalendarDate(result) ? result : value;
};

export const prettyDate = (value: string) => new Intl.DateTimeFormat(undefined, {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
}).format(toDate(value));
