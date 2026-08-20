import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export async function readSupabaseAccessToken() {
  const supabase = createBrowserSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function authorizedHeaders(headers: Record<string, string> = {}) {
  const token = await readSupabaseAccessToken();
  return token ? { ...headers, Authorization: `Bearer ${token}` } : headers;
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = await authorizedHeaders(
    (init.headers as Record<string, string> | undefined) ?? {}
  );
  return fetch(path, { ...init, headers });
}
