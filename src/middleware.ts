import { defineMiddleware } from 'astro:middleware';
import { isAdminApiPath, isAdminPath, isDashboardPath, loginPath } from './lib/auth/redirect';
import { loadAuthContext } from './lib/auth/session';

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-DNS-Prefetch-Control': 'off',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data: https://ahgglxrgtrvmqwsoelwf.supabase.co https://tile.openstreetmap.org; connect-src 'self' https://ahgglxrgtrvmqwsoelwf.supabase.co https://cloudflareinsights.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://checkout.stripe.com https://billing.stripe.com",
};

function applySecurityHeaders(response: Response, isHttps = false): Response {
  const headers = new Headers();
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() === 'set-cookie') return;
    headers.set(key, value);
  });

  const cookies =
    typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
  for (const cookie of cookies) {
    headers.append('Set-Cookie', cookie);
  }

  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  if (isHttps && !headers.has('Strict-Transport-Security')) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export const onRequest = defineMiddleware(async (context, next) => {
  const auth = await loadAuthContext(context.request, context.cookies);
  context.locals.supabase = auth.supabase;
  context.locals.user = auth.user;
  context.locals.profile = auth.profile;
  context.locals.profileRole = auth.profile?.role ?? null;
  context.locals.isAdmin = auth.profile?.role === 'admin';

  const isHttps = context.url.protocol === 'https:';
  const pathname = context.url.pathname;
  const nextPath = `${pathname}${context.url.search}`;
  const needsAdmin = isAdminPath(pathname) || isAdminApiPath(pathname);

  if ((isDashboardPath(pathname) || needsAdmin) && !auth.user) {
    return applySecurityHeaders(context.redirect(loginPath(nextPath), 302), isHttps);
  }

  if (needsAdmin && !context.locals.isAdmin) {
    if (isAdminApiPath(pathname)) {
      return applySecurityHeaders(new Response('Access restricted', { status: 403, statusText: 'Forbidden' }), isHttps);
    }
    const restricted = await context.rewrite('/access-restricted');
    return applySecurityHeaders(
      new Response(restricted.body, {
        status: 403,
        statusText: 'Forbidden',
        headers: restricted.headers,
      }),
      isHttps,
    );
  }

  const response = await next();
  return applySecurityHeaders(response, isHttps);
});
