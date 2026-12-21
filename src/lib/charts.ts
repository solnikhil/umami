import { formatDate } from '@/lib/date';
import { formatLongNumber } from '@/lib/format';

export function renderNumberLabels(label: string) {
  return +label > 1000 ? formatLongNumber(+label) : label;
}

export function renderDateLabels(unit: string, locale: string) {
  return (label: string, index: number, values: any[]) => {
    const d = new Date(values[index].value);

    switch (unit) {
      case 'minute':
      case 'hour':
        return formatDate(d, 'p', locale);
      case 'day':
        // Remove year (20XX pattern) with linear-time scan instead of backtracking regex
        const result = formatDate(d, 'PP', locale);
        const str = result;
        const len = str.length;
        for (let i = 0; i <= len - 4; i++) {
          if (str[i] === '2' && str[i+1] === '0' && 
              str[i+2] >= '0' && str[i+2] <= '9' && 
              str[i+3] >= '0' && str[i+3] <= '9') {
            let start = i;
            let end = i + 4;
            // Trim non-word characters backward
            while (start > 0 && !/\w/.test(str[start-1])) {
              start--;
            }
            // Trim non-word characters forward
            while (end < len && !/\w/.test(str[end])) {
              end++;
            }
            return str.slice(0, start) + str.slice(end);
          }
        }
        return str;
      case 'month':
        return formatDate(d, 'MMM', locale);
      case 'year':
        return formatDate(d, 'yyyy', locale);
      default:
        return label;
    }
  };
}

export function getChartBucketIndex(data: any[], date: Date) {
  let index = -1;

  for (let i = 0; i < data.length; i++) {
    const timestamp = new Date(data[i]?.x ?? data[i]).getTime();

    if (!Number.isFinite(timestamp)) continue;
    if (timestamp > date.getTime()) break;

    index = i;
  }

  return index;
}
