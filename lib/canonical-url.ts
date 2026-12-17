/**
 * The address guests should see in links: the custom domain, not a *.vercel.app one.
 * NEXT_PUBLIC_SITE_URL wins when it is set to a real domain.
 */
const DEFAULT_DOMAIN = "https://www.vowanywhere.com";

export function canonicalSiteUrl() {
  const env = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  // A *.vercel.app or localhost value would send guests (and the redirect below)
  // back to an address that isn't the live site.
  if (env && !/localhost|\.vercel\.app$/.test(new URL(env).hostname)) return env;
  return DEFAULT_DOMAIN;
}

/**
 * Trims spaces, trailing slashes and a trailing dot on the host
 * ("https://example.com./" -> "https://example.com"). Returns null when it isn't a URL.
 */
export function normalizeSiteUrl(value: string | undefined | null) {
  const raw = value?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    url.hostname = url.hostname.replace(/\.+$/, "");
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * True on the live site when it was opened through a *.vercel.app address.
 * Preview deployments keep their own address so they can still be tested.
 */
export function isProductionVercelHost(host: string | null) {
  return process.env.VERCEL_ENV === "production" && !!host && host.endsWith(".vercel.app");
}
