// MEDA's website — public client configuration.
// supabaseAnonKey holds the PUBLISHABLE key only (safe for frontend use;
// the leads table is protected by RLS with an insert-only anon policy).
// NEVER put the service_role / secret key here or anywhere in frontend code.
window.MEDA_CONFIG = {
  supabaseUrl: "https://pbhjekugbdarimnlwqdw.supabase.co",
  supabaseAnonKey: "sb_publishable_1xG8h_-7ZFP2RnQ-N6I3jw_MGt3hLEF",
  leadsTable: "leads"
};
