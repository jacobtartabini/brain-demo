// Demo mode: all data is stored locally in the browser.
// No Supabase backend connection is required.
import { demoSupabase } from "@/demo/supabaseClient";

export const supabase = demoSupabase;
