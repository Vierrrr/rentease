# Supabase Connection Setup

1. Create a Supabase project at https://supabase.com.
2. In Supabase Dashboard, go to `SQL Editor`, paste [supabase/schema.sql](/c:/Users/maria/rentease/supabase/schema.sql), and run it.
This creates tables plus the `unit-images` storage bucket/policies used by Add Unit image upload.
3. In Supabase Dashboard, open `Project Settings` -> `API`.
4. Copy:
   - `Project URL`
   - `anon public` key
5. In project root, create `.env` from [.env.example](/c:/Users/maria/rentease/.env.example):

```bash
cp .env.example .env
```

6. Set values in `.env`:

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

7. Restart Expo:

```bash
npx expo start -c
```

## Quick verification

1. Sign up in the app with a new email/password.
2. In Supabase, check `Authentication` -> `Users` for the new user.
3. Check `Table Editor` -> `profiles` for a matching profile row.

If signup works but profile insert fails, confirm RLS policies were created from `schema.sql`.
