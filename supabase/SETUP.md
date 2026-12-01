# Turn on the shared plan (about 10 minutes, once)

The website already has the sync built in. It switches on once it knows **which database** to use. Supabase is free for a project this size.

## 1. Create the database
1. Go to **supabase.com** → *Start your project* → sign in (e.g. *Continue with GitHub*, using CodeByAlexTamayo).
2. **New project**: name `china-together`, choose a strong database password (save it in your password manager; the website never needs it), region **Central EU (Frankfurt)**. Plan: *Free*.
3. Wait ~2 minutes until the project is ready.

## 2. Create the tables and the trip list
1. Left menu → **SQL Editor** → *New query*.
2. Paste the whole content of [`setup.sql`](setup.sql).
3. At the very bottom, replace `alex@example.com` and `nico@example.com` with **your two real e-mail addresses** (lowercase). They stay in your database and are not uploaded to GitHub.
4. Click **Run**. You should see *Success. No rows returned*.

## 3. Tell Supabase where the website lives
Left menu → **Authentication** → **URL Configuration**:
- **Site URL:** `https://codebyalextamayo.github.io/china-together/`
- **Redirect URLs** → *Add URL*: `https://codebyalextamayo.github.io/china-together/` (and, for testing on the laptop, `http://localhost:8427/`)
- Save.

## 4. Give the website its address
Left menu → **Project Settings** → **API** (or *Data API*). Copy:
- **Project URL** (looks like `https://abcdefgh.supabase.co`)
- **anon public** key (a long text starting with `eyJ…`, or `sb_publishable_…`)

Paste both to Claude in the chat. Both are **meant to be public**: the database only lets the two e-mail addresses from step 2 in. (Never share the `service_role` / secret key or the database password.)

## 5. Use it
- Open the website → enter your e-mail → click the link in the e-mail **on the same device** → you're in. The top bar shows **● Synced**.
- The first person to sign in brings their current plan into the shared database. Everything after that is shared.
- Nico does the same on his phone/laptop. Each of you can only change your own votes; everything else both can edit.
- If you both change things at the same moment, the planner merges them. If you both changed the very same field, the one who saved last keeps theirs, and the page says so.

Optional, after both of you have signed in once: **Authentication → Sign In / Providers → Email** → turn off *Allow new users to sign up*.
