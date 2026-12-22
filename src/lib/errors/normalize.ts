import { createHash } from 'node:crypto';
import { v5 } from 'uuid';
import { errorPagePath, scrubErrorTags, scrubErrorText } from '@/tracker/error-utils';
import type { ErrorFrame, ErrorPayload } from './schema';

export function normalizeError(payload: ErrorPayload) {
  const stack = scrubErrorText(payload.stack, 16000);
  const frames: ErrorFrame[] = [];
  for (const line of stack.split('\n').slice(0, 51)) {
    // V8: at fn (url:line:col); Firefox/Safari: fn@url:line:col.
    // Linear-time parser: no backtracking regex
    let trimmed = line.trim();
    let match: RegExpMatchArray | null = null;
    
    // Check for "at " prefix and remove it
    let start = 0;
    if (trimmed.startsWith('at ')) {
      start = 3;
    }
    
    // Find the last occurrence of @ or ( to split function from URL
    let funcEnd = -1;
    for (let i = trimmed.length - 1; i >= start; i--) {
      if (trimmed[i] === '@' || trimmed[i] === '(') {
        funcEnd = i;
        break;
      }
    }
    
    if (funcEnd === -1) continue;
    
    // Extract function name (everything before @ or ()
    const func = trimmed.slice(start, funcEnd).trim();
    
    // Extract URL and line:col (everything after @ or ()
    let urlPart = trimmed.slice(funcEnd + 1);
    if (urlPart.endsWith(')')) {
      urlPart = urlPart.slice(0, -1);
    }
    
    // Check if URL starts with valid protocol or path
    const validPrefix = urlPart.startsWith('http://') || urlPart.startsWith('https://') || 
                        urlPart.startsWith('/') || urlPart.startsWith('webpack:') || 
                        urlPart.startsWith('file:');
    if (!validPrefix) continue;
    
    // Find last : for column number
    const lastColon = urlPart.lastIndexOf(':');
    if (lastColon === -1 || lastColon < 10) continue; // Colon should be after protocol
    
    // Find second-to-last : for line number
    let secondLastColon = -1;
    for (let i = lastColon - 1; i >= 0; i--) {
      if (urlPart[i] === ':') {
        secondLastColon = i;
        break;
      }
    }
    if (secondLastColon === -1) continue;
    
    // Extract URL, line, and column
    const url = urlPart.slice(0, secondLastColon);
    const lineStr = urlPart.slice(secondLastColon + 1, lastColon);
    const colStr = urlPart.slice(lastColon + 1);
    
    const lineNum = parseInt(lineStr, 10);
    const colNum = parseInt(colStr, 10);
    
    if (Number.isSafeInteger(lineNum) && Number.isSafeInteger(colNum)) {
      frames.push({
        filename: url,
        function: func,
        line: lineNum,
        column: colNum,
      });
      if (frames.length === 50) break;
    }
  }
  const name = scrubErrorText(payload.name, 200);
  const message = scrubErrorText(payload.message);
  const components = payload.fingerprint
    ? ['custom', ...payload.fingerprint.map(value => scrubErrorText(value, 200))]
    : frames.length
      ? [
          name,
          ...frames
            .slice(0, 10)
            .map(frame => [
              frame.filename.replace(/[.-][a-f\d]{8,}(?=\.)/gi, ''),
              frame.function,
              frame.line,
              frame.column,
            ]),
        ]
      : [
          name,
          message.replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi, '<id>').replace(/\b\d+\b/g, '<n>'),
        ];
  const fingerprint = createHash('sha256')
    .update(JSON.stringify([1, components]))
    .digest('hex');
  return {
    issueId: v5(`${payload.website}:1:${fingerprint}`, v5.URL),
    fingerprint,
    name,
    message,
    stack,
    frames,
    tags: scrubErrorTags(payload.tags),
    urlPath: errorPagePath(payload.url),
    release: scrubErrorText(payload.release, 100),
    environment: scrubErrorText(payload.environment, 50),
  };
}
