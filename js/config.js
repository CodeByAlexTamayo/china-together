/* ------------------------------------------------------------------
   Shared sync (Phase 2). Fill in the two values from Supabase:
   Project Settings → API → "Project URL" and the "anon public" key.
   The anon key is MEANT to be public: the database only lets the
   e-mail addresses listed in the `members` table read or write.
   Leave both empty and the planner works on this device only.
------------------------------------------------------------------- */
window.CHINA_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  planId: 'china-2027',
};
