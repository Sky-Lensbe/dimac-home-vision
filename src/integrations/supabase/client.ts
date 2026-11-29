import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { brokeredPreviewStorage } from './previewAuthStorage';

const config = globalThis.__DIMAC_CONFIG__;
if (!config?.supabaseUrl || !config.supabasePublishableKey) {
  throw new Error("Supabase browser configuration is missing.");
}

export const supabase = createClient<Database>(config.supabaseUrl, config.supabasePublishableKey, {
  auth: {
    storage: brokeredPreviewStorage(),
    persistSession: true,
    autoRefreshToken: true,
  }
});