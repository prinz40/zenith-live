import { createClient } from '@supabase/supabase-js';

// --- ZENITH LIVE - Supabase Connection ---
// This file is the FOUNDATION. If this fails, Profile, Feed, Discover, Coins, Chat all fail.

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// 1. Show a CLEAR error in console if Vercel env vars are missing
// This stops the silent "Create Profile again" bug
if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    '[ZENITH LIVE] Missing Supabase env vars. Go to Vercel > Project > Settings > Environment Variables and add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then Redeploy.'
  );
}

// 2. Create client only once, with safe defaults
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

// 3. Helper: Get current logged-in user
export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data?.user || null;
}

// 4. Helper: Get current user's profile from 'profiles' table
// This is the function that FIXES your Profile bug
export async function getCurrentProfile() {
  const user = await getCurrentUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) {
    console.log('[ZENITH] No profile found for user:', user.id, error.message);
    return null;
  }
  return data;
}

// 5. Helper: Check if env vars are working
export function isSupabaseConfigured() {
  return Boolean(supabaseUrl && supabaseAnonKey);
}
