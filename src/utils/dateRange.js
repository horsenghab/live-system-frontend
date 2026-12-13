/**
 * dateRange.js — Frontend local-calendar date range helpers.
 */

export const DATE_PRESETS = [
  'today',
  'yesterday',
  'tomorrow',
  'last_7_days',
  'last_30_days',
  'custom',
];

export function formatLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftLocalDate(baseDate, deltaDays) {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + deltaDays);
  return formatLocalDate(copy);
}

export function resolveClientDateSpan(filter = {}, now = new Date()) {
  const preset = filter.preset || 'today';
  const todayStr = formatLocalDate(now);

  switch (preset) {
    case 'all':
      return null;
    case 'today':
      return { startDate: todayStr, endDate: todayStr };
    case 'yesterday': {
      const y = shiftLocalDate(now, -1);
      return { startDate: y, endDate: y };
    }
    case 'tomorrow': {
      const tm = shiftLocalDate(now, 1);
      return { startDate: tm, endDate: tm };
    }
    case 'last_7_days':
      return { startDate: shiftLocalDate(now, -6), endDate: todayStr };
    case 'last_30_days':
      return { startDate: shiftLocalDate(now, -29), endDate: todayStr };
    case 'custom':
      if (!filter.startDate || !filter.endDate) return null;
      return { startDate: filter.startDate, endDate: filter.endDate };
    default:
      return { startDate: todayStr, endDate: todayStr };
  }
}

export function buildDateQueryParams(filter = {}) {
  const preset = filter.preset || 'today';
  if (preset === 'all') {
    return { preset: 'all' };
  }
  if (preset === 'custom') {
    return {
      preset: 'custom',
      start_date: filter.startDate || '',
      end_date: filter.endDate || '',
    };
  }
  return { preset };
}

export function isDateWithinSpan(dateStr, span) {
  if (!span || !span.startDate || !span.endDate) return true;
  return dateStr >= span.startDate && dateStr <= span.endDate;
}
