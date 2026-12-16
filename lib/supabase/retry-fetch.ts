// Supabase sometimes rejects a login token that was created a moment ago with
// 401 PGRST303 "JWT issued at future": its data server's clock is a little behind
// its login server's (a known Supabase bug, fixed in PostgREST 14.18; see
// https://supabase.com/kb/troubleshooting/postgrest-error-pgrst303-jwt-issued-at-future-dc3630).
// The same request works a second later, so wait briefly and send it again
// instead of crashing the page.

const RETRY_WAITS_MS = [1000, 2000, 3000];

async function isIssuedAtFuture(res: Response) {
  if (res.status !== 401) return false;
  try {
    const body = (await res.clone().json()) as { code?: string } | null;
    return body?.code === "PGRST303";
  } catch {
    return false;
  }
}

export const retryFetch: typeof fetch = async (input, init) => {
  let res = await fetch(input, init);
  for (const wait of RETRY_WAITS_MS) {
    if (!(await isIssuedAtFuture(res))) break;
    await new Promise((resolve) => setTimeout(resolve, wait));
    res = await fetch(input, init);
  }
  return res;
};
