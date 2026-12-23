const DEFAULT_NEXT = '/dashboard';

export function safeInternalPath(value: unknown, fallback = DEFAULT_NEXT): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//')) return fallback;
  if (trimmed.includes('\\') || trimmed.includes('://')) return fallback;
  if (trimmed.includes('\n') || trimmed.includes('\r')) return fallback;

  try {
    const parsed = new URL(trimmed, 'https://rocketcitycarefinder.invalid');
    if (parsed.origin !== 'https://rocketcitycarefinder.invalid') return fallback;
    if (!parsed.pathname.startsWith('/')) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function loginPath(nextPath: string): string {
  return `/auth/login?next=${encodeURIComponent(safeInternalPath(nextPath, DEFAULT_NEXT))}`;
}

export function isDashboardPath(pathname: string): boolean {
  return pathname === '/dashboard' || pathname.startsWith('/dashboard/');
}

export function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export function isAdminApiPath(pathname: string): boolean {
  return pathname === '/api/admin' || pathname.startsWith('/api/admin/');
}
