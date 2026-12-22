// Shared by the browser collector and server. Keep this module dependency-free.

// Linear-time email replacement to avoid regex backtracking
function replaceEmails(text: string): string {
  let result = '';
  let i = 0;
  while (i < text.length) {
    let j = i;
    // Scan local part: [\w.+-]+
    while (j < text.length && /[\w.+-]/.test(text[j])) {
      j++;
    }
    // Check for @ and then domain/TLD
    if (j > i && j < text.length && text[j] === '@') {
      j++; // Move past @
      let domainStart = j;
      // Scan domain: [\w.-]+
      while (j < text.length && /[\w.-]/.test(text[j])) {
        j++;
      }
      // Check for . and then TLD
      if (j > domainStart && j < text.length && text[j] === '.') {
        j++; // Move past .
        let tldStart = j;
        // Scan TLD: [a-z]{2,} (case-insensitive)
        while (j < text.length && /[a-z]/i.test(text[j])) {
          j++;
        }
        // Valid email requires at least 2 TLD characters
        if (j - tldStart >= 2) {
          result += '[email]';
          i = j;
          continue;
        }
      }
    }
    // Not a complete email pattern, copy character and advance
    result += text[i];
    i++;
  }
  return result;
}

export function scrubErrorText(value: string, limit = 2000): string {
  value = value
    .slice(0, limit)
    .replace(/https?:\/\/[^\s)]+/g, url => {
      try {
        const location = url.match(/:\d+:\d+$/)?.[0] || '';
        const parsed = new URL(location ? url.slice(0, -location.length) : url);
        return `${parsed.origin}${parsed.pathname}${location}`;
      } catch {
        return '[url]';
      }
    });
  value = replaceEmails(value);
  return value
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g, '[token]')
    .replace(
      /\b(password|secret|token|authorization|api[_-]?key)\s*[:=]\s*[^\s,;]+/gi,
      '$1=[redacted]',
    )
    .slice(0, limit);
}

export function errorPagePath(value: string): string {
  try {
    return scrubErrorText(new URL(value, 'https://localhost').pathname, 500);
  } catch {
    return '/';
  }
}

export function scrubErrorTags(tags: Record<string, string> = {}): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tags)
      .slice(0, 20)
      .filter(([key]) => !/password|secret|token|authorization|cookie|email|api.?key/i.test(key))
      .map(([key, value]) => [scrubErrorText(key, 50), scrubErrorText(String(value), 200)]),
  );
}
