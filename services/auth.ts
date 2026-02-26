import { supabase } from '@/lib/supabase';

export async function sendTenantPasswordSetupEmail(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) {
    throw new Error(error.message);
  }
}
