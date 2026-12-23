/**
 * Loads the Supabase browser client on demand, so visitors who never need it
 * (most anonymous traffic) don't download it.
 */
export async function loadSupabase() {
  const { createClient } = await import("@/lib/supabase/client");
  return createClient();
}

/** @supabase/ssr keeps the session in script-readable `sb-*-auth-token` cookies. */
export function hasAuthCookie(): boolean {
  return /(?:^|;\s*)sb-[^=;]*-auth-token/.test(document.cookie);
}
