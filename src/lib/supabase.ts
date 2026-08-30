import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true },
});

// Base URL for edge function calls
export const EDGE_URL = `${url}/functions/v1`;

// Standard headers for edge function calls (anon key auth)
export function edgeHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    Authorization: `Bearer ${anonKey}`,
    apikey: anonKey,
    'Content-Type': 'application/json',
    ...extra,
  };
}
