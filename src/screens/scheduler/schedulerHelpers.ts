// Friendly schedule <-> cron (6 fields: sec min hour day-of-month month day-of-week, as used by node-schedule).
// Same logic as the web apps (wsc-pos-client-fe / simpliworks-light-fe schedulerHelpers.jsx).

export type FrequencyType = 'minutes' | 'hours' | 'daily' | 'weekly' | 'monthly';
export interface Schedule {
  type: FrequencyType;
  interval: number;
  hour: number;
  minute: number;
  days: number[];
  dayOfMonth: number | 'L';
}

export const FREQUENCY_TYPES: FrequencyType[] = ['minutes', 'hours', 'daily', 'weekly', 'monthly'];
export const MINUTE_INTERVALS = [5, 10, 15, 20, 30];
export const HOUR_INTERVALS = [1, 2, 3, 4, 6, 8, 12];
export const WEEK_DAYS = [
  { value: 1, key: 'mon', label: 'Mon' }, { value: 2, key: 'tue', label: 'Tue' }, { value: 3, key: 'wed', label: 'Wed' },
  { value: 4, key: 'thu', label: 'Thu' }, { value: 5, key: 'fri', label: 'Fri' }, { value: 6, key: 'sat', label: 'Sat' },
  { value: 0, key: 'sun', label: 'Sun' },
];

// Monthly: 1-31 or 'L' = last day of month. A fixed 29/30/31 is skipped in months without that date.
export const LAST_DAY = 'L';
export const isSkippingDay = (d: number | 'L') => d !== LAST_DAY && Number(d) > 28;

export const DEFAULT_SCHEDULE: Schedule = { type: 'daily', interval: 10, hour: 9, minute: 0, days: [1], dayOfMonth: 1 };

const isNum = (v: string) => /^\d+$/.test(v);
const everyN = (v: string) => (v === '*' ? 1 : /^\*\/\d+$/.test(v) ? Number(v.slice(2)) : null);

export const buildCron = (s: Schedule): string => {
  const m = Number(s.minute) || 0;
  const h = Number(s.hour) || 0;
  switch (s.type) {
    case 'minutes': return `0 */${s.interval} * * * *`;
    case 'hours': return Number(s.interval) === 1 ? '0 0 * * * *' : `0 0 */${s.interval} * * *`;
    case 'weekly': return `0 ${m} ${h} * * ${[...s.days].sort((a, b) => a - b).join(',') || '1'}`;
    case 'monthly': return `0 ${m} ${h} ${s.dayOfMonth || 1} * *`;
    default: return `0 ${m} ${h} * * *`;
  }
};

/** cron → schedule, or null if it isn't one of the simple shapes above (shown as "Custom schedule") */
export const parseCron = (cron?: string): Schedule | null => {
  const parts = String(cron || '').trim().split(/\s+/);
  if (parts.length !== 6 || parts[0] !== '0') return null;
  const [, min, hour, dom, mon, dow] = parts;
  if (mon !== '*') return null;

  if (hour === '*' && dom === '*' && dow === '*' && /^\*\/\d+$/.test(min)) {
    return { ...DEFAULT_SCHEDULE, type: 'minutes', interval: Number(min.slice(2)) };
  }
  if (min === '0' && dom === '*' && dow === '*' && everyN(hour)) {
    return { ...DEFAULT_SCHEDULE, type: 'hours', interval: everyN(hour) as number };
  }
  if (!isNum(min) || !isNum(hour)) return null;
  const time = { minute: Number(min), hour: Number(hour) };
  if (dom === '*' && dow === '*') return { ...DEFAULT_SCHEDULE, ...time, type: 'daily' };
  if (dom === '*' && /^\d(,\d)*$/.test(dow)) return { ...DEFAULT_SCHEDULE, ...time, type: 'weekly', days: dow.split(',').map(Number) };
  if ((isNum(dom) || dom === LAST_DAY) && dow === '*') {
    return { ...DEFAULT_SCHEDULE, ...time, type: 'monthly', dayOfMonth: dom === LAST_DAY ? LAST_DAY : Number(dom) };
  }
  return null;
};

export const formatTime12 = (hour: number, minute: number) =>
  `${Number(hour) % 12 || 12}:${String(minute).padStart(2, '0')} ${Number(hour) < 12 ? 'AM' : 'PM'}`;

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

/** Human sentence, e.g. "Every Mon, Wed at 9:00 AM" */
export const describeSchedule = (s: Schedule | null, t: any = {}): string => {
  if (!s) return t.custom_schedule || 'Custom schedule';
  const at = `${t.at || 'at'} ${formatTime12(s.hour, s.minute)}`;
  switch (s.type) {
    case 'minutes': return `${t.every || 'Every'} ${s.interval} ${t.minutes || 'minutes'}`;
    case 'hours': return Number(s.interval) === 1 ? (t.every_hour || 'Every hour') : `${t.every || 'Every'} ${s.interval} ${t.hours || 'hours'}`;
    case 'weekly': {
      const days = WEEK_DAYS.filter(d => s.days.includes(d.value)).map(d => t[`day_${d.key}`] || d.label);
      return `${t.every || 'Every'} ${days.join(', ')} ${at}`;
    }
    case 'monthly': return s.dayOfMonth === LAST_DAY
      ? `${t.monthly_last_day || 'Monthly on the last day'} ${at}`
      : `${t.monthly_on_day || 'Monthly on the'} ${ordinal(Number(s.dayOfMonth) || 1)} ${at}`;
    default: return `${t.every_day || 'Every day'} ${at}`;
  }
};

export const getFrequencyLabel = (cron: string, t: any = {}) => describeSchedule(parseCron(cron), t);
