import { useConfig } from '@/components/hooks';
import { FAVICON_URL, GROUPED_DOMAINS } from '@/lib/constants';

function getHostName(url: string) {
  let str = url;
  
  // Remove protocol (http:// or https://)
  const protoEnd = str.indexOf('://');
  if (protoEnd !== -1) {
    str = str.slice(protoEnd + 3);
  }
  
  // Remove user@ part (if no newline in user part)
  const atIndex = str.indexOf('@');
  if (atIndex !== -1) {
    const userPart = str.slice(0, atIndex);
    if (!userPart.includes('\n')) {
      str = str.slice(atIndex + 1);
    }
  }
  
  // Find where the hostname ends
  let endIndex = str.length;
  for (const char of [':', '/', '?', '=', '\n']) {
    const idx = str.indexOf(char);
    if (idx !== -1 && idx < endIndex) {
      endIndex = idx;
    }
  }
  
  const hostName = str.slice(0, endIndex);
  return hostName.length > 0 ? hostName : null;
}

export function Favicon({ domain, ...props }) {
  const config = useConfig();

  if (config?.privateMode) {
    return null;
  }

  const url = config?.faviconUrl || FAVICON_URL;
  const hostName = domain ? getHostName(domain) : null;
  const domainName = GROUPED_DOMAINS[hostName]?.domain || hostName;
  const src = hostName ? url.replace(/\{\{\s*domain\s*}}/, domainName) : null;

  return hostName ? <img src={src} width={16} height={16} alt="" {...props} /> : null;
}
