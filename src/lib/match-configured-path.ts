function normalizePathname(pathname?: string) {
  if (!pathname) {
    return '';
  }

  return `/${pathname.replace(/^\/+/, '')}`;
}

function normalizeBasePath(basePath?: string) {
  if (!basePath) {
    return '';
  }

  // Trim leading and trailing slashes using linear-time scan
  let start = 0;
  while (start < basePath.length && basePath[start] === '/') {
    start++;
  }

  let end = basePath.length;
  while (end > start && basePath[end - 1] === '/') {
    end--;
  }

  return `/${basePath.slice(start, end)}`;
}

export function matchesConfiguredPath(
  pathname: string,
  configuredPath?: string,
  basePath?: string,
) {
  const normalizedPathname = normalizePathname(pathname);
  const normalizedConfiguredPath = normalizePathname(configuredPath);

  if (!normalizedConfiguredPath) {
    return false;
  }

  if (normalizedPathname === normalizedConfiguredPath) {
    return true;
  }

  const normalizedBasePath = normalizeBasePath(basePath);

  return normalizedBasePath
    ? normalizedPathname === `${normalizedBasePath}${normalizedConfiguredPath}`
    : false;
}
