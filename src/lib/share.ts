import { FILTER_COLUMNS } from './constants';
import type { ShareParameters, ShareTheme } from './types';

const FILTER_QUERY_PARAMS = new Set(['cohort', 'excludeBounce', 'match', 'segment']);

export function allowShareFilter(parameters?: ShareParameters | null) {
  return parameters?.allowFilter !== false;
}

export function getShareTheme(parameters?: ShareParameters | null): ShareTheme | undefined {
  return parameters?.theme === 'light' || parameters?.theme === 'dark'
    ? parameters.theme
    : undefined;
}

export function excludeShareFilterParam(key: string) {
  let endOfBaseName = key.length;
  
  for (let i = key.length - 1; i >= 0; i--) {
    const code = key.charCodeAt(i);
    if (code >= 48 && code <= 57) { // '0' to '9'
      endOfBaseName = i;
    } else {
      break;
    }
  }
  
  const baseName = key.slice(0, endOfBaseName);

  return baseName in FILTER_COLUMNS || FILTER_QUERY_PARAMS.has(key);
}
