import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Optional Supabase browser client adapter.
 * When VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured (e.g., on Vercel),
 * AgriWise AI can connect directly to your Supabase PostgreSQL / Auth / Storage project.
 * Keep SUPABASE_SERVICE_ROLE_KEY strictly on the server—never in frontend code.
 */
const supabaseUrl = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SUPABASE_URL : undefined;
const supabaseAnonKey =
  typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SUPABASE_ANON_KEY : undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabaseClient: SupabaseClient | null =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null;
