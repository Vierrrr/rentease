import { useState, useCallback, useEffect } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { fetchProfile } from '@/services/database';
import { Session, User } from '@supabase/supabase-js';
import { Profile } from '@/lib/types';

export type UserRole = 'admin' | 'tenant';

interface AuthState {
  isLoggedIn: boolean;
  role: UserRole | null;
  userName: string;
  userEmail: string;
  userId: string | null;
  tenantId: string | null;
  isLoading: boolean;
}

export const [AuthProvider, useAuth] = createContextHook(() => {
  const [auth, setAuth] = useState<AuthState>({
    isLoggedIn: false,
    role: null,
    userName: '',
    userEmail: '',
    userId: null,
    tenantId: null,
    isLoading: true,
  });

  const ensureProfile = useCallback(async (user: User): Promise<Profile | null> => {
    const existingProfile = await fetchProfile(user.id);
    if (existingProfile) {
      return existingProfile;
    }

    const roleFromMetadata = user.user_metadata?.role;
    const role: UserRole = roleFromMetadata === 'admin' ? 'admin' : 'tenant';
    const nameFromMetadata = typeof user.user_metadata?.name === 'string' ? user.user_metadata.name.trim() : '';
    const fallbackName = user.email?.split('@')[0] ?? 'User';

    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          email: user.email ?? '',
          name: nameFromMetadata || fallbackName,
          role,
        },
        { onConflict: 'id' }
      )
      .select()
      .single();

    if (error) {
      console.log('[Auth] Profile upsert error:', error.message);
      return null;
    }

    return data;
  }, []);

  const loadProfile = useCallback(
    async (session: Session) => {
      console.log('[Auth] Loading profile for:', session.user.id);
      const profile = await ensureProfile(session.user);

      if (profile) {
        console.log('[Auth] Profile loaded:', profile.name, profile.role);

        let tenantId: string | null = null;
        if (profile.role === 'tenant') {
          const { data: linkedTenant } = await supabase
            .from('tenants')
            .select('id')
            .eq('user_id', session.user.id)
            .single();

          tenantId = linkedTenant?.id ?? null;

          if (!tenantId && session.user.email) {
            const { data: tenantByEmail } = await supabase
              .from('tenants')
              .select('id, user_id')
              .eq('email', session.user.email)
              .maybeSingle();

            if (tenantByEmail?.id && !tenantByEmail.user_id) {
              const { error: linkError } = await supabase
                .from('tenants')
                .update({ user_id: session.user.id })
                .eq('id', tenantByEmail.id);

              if (!linkError) {
                tenantId = tenantByEmail.id;
                console.log('[Auth] Auto-linked tenant row by email');
              } else {
                console.log('[Auth] Auto-link error:', linkError.message);
              }
            }
          }

          console.log('[Auth] Tenant ID:', tenantId);
        }

        setAuth({
          isLoggedIn: true,
          role: profile.role,
          userName: profile.name,
          userEmail: profile.email,
          userId: session.user.id,
          tenantId,
          isLoading: false,
        });
      } else {
        console.log('[Auth] No profile found, using safe fallback role');
        setAuth({
          isLoggedIn: true,
          role: 'tenant',
          userName: session.user.email?.split('@')[0] ?? 'User',
          userEmail: session.user.email ?? '',
          userId: session.user.id,
          tenantId: null,
          isLoading: false,
        });
      }
    },
    [ensureProfile]
  );

  useEffect(() => {
    if (!isSupabaseConfigured) {
      console.log('[Auth] Supabase is not configured, skipping auth listener');
      setAuth(prev => ({ ...prev, isLoading: false }));
      return;
    }

    console.log('[Auth] Initializing auth listener');

    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('[Auth] Initial session:', session ? 'found' : 'none');
      if (session) {
        loadProfile(session);
      } else {
        setAuth(prev => ({ ...prev, isLoading: false }));
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log('[Auth] Auth state changed:', _event);
      if (session) {
        loadProfile(session);
      } else {
        setAuth({
          isLoggedIn: false,
          role: null,
          userName: '',
          userEmail: '',
          userId: null,
          tenantId: null,
          isLoading: false,
        });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const login = useCallback(
    async (email: string, password: string): Promise<{ success: boolean; error?: string; role?: UserRole }> => {
      if (!isSupabaseConfigured) {
        return { success: false, error: 'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_* env vars.' };
      }

      console.log('[Auth] Logging in:', email);
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        console.log('[Auth] Login error:', error.message);
        return { success: false, error: error.message };
      }

      if (data.session) {
        const profile = await ensureProfile(data.session.user);
        return { success: true, role: profile?.role ?? 'tenant' };
      }

      return { success: false, error: 'No session created' };
    },
    [ensureProfile]
  );

  const signUp = useCallback(
    async (email: string, password: string, name: string): Promise<{ success: boolean; error?: string }> => {
      if (!isSupabaseConfigured) {
        return { success: false, error: 'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_* env vars.' };
      }

      console.log('[Auth] Signing up tenant:', email);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: name.trim(),
            role: 'tenant',
          },
        },
      });

      if (error) {
        console.log('[Auth] Signup error:', error.message);
        return { success: false, error: error.message };
      }

      if (data.user && data.session) {
        const profile = await ensureProfile(data.user);
        if (!profile) {
          return { success: false, error: 'Could not create user profile. Please try again.' };
        }
      }

      return { success: true };
    },
    [ensureProfile]
  );

  const loginDemo = useCallback((role: UserRole) => {
    console.log('[Auth] Demo login as:', role);
    setAuth({
      isLoggedIn: true,
      role,
      userName: role === 'admin' ? 'Admin User' : 'Sarah Johnson',
      userEmail: role === 'admin' ? 'admin@rentease.com' : 'sarah.j@email.com',
      userId: role === 'admin' ? 'demo-admin' : 'demo-tenant',
      tenantId: role === 'tenant' ? 'demo-tenant-1' : null,
      isLoading: false,
    });
  }, []);

  const logout = useCallback(async () => {
    console.log('[Auth] Logging out');
    if (isSupabaseConfigured && auth.userId && !auth.userId.startsWith('demo-')) {
      await supabase.auth.signOut();
    }
    setAuth({
      isLoggedIn: false,
      role: null,
      userName: '',
      userEmail: '',
      userId: null,
      tenantId: null,
      isLoading: false,
    });
  }, [auth.userId]);

  const isDemo = auth.userId?.startsWith('demo-') ?? false;

  return {
    ...auth,
    isDemo,
    login,
    signUp,
    loginDemo,
    logout,
  };
});
