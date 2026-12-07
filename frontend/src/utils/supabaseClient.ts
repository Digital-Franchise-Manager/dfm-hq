import { createClient } from "@supabase/supabase-js";
import { isBrowserSupabaseKey, isSafeAuthOrigin } from "../dfm/auth/account-policy";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

// Only a publishable or legacy anon key belongs in a browser build.
// Preserve the existing SDK storage key and therefore existing browser sessions.
export const supabaseBrowserConfig = typeof supabaseUrl === "string" && isSafeAuthOrigin(supabaseUrl) &&
  typeof supabaseKey === "string" && isBrowserSupabaseKey(supabaseKey)
  ? {url:supabaseUrl,key:supabaseKey} : null;
export const supabase = supabaseBrowserConfig
  ? createClient(supabaseBrowserConfig.url, supabaseBrowserConfig.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
        storageKey: "dfm-auth-session"
      }
    })
  : null;
