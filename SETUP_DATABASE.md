# Database Setup - Four of a Kind

Everything the app needs from Supabase is **one table**: `public.wishlists`.
There are no storage buckets, no Edge Functions, no RPCs, and no auth tables.

## What you need to do

Do these in order. Steps 1-2 are in the Supabase dashboard, step 3 is in this repo.

### 1. Create the project

1. Go to <https://supabase.com/dashboard> and sign in.
2. **New project** -> pick an organisation, name it (e.g. `four-of-a-kind`),
   generate a database password and **save that password somewhere safe**.
3. Pick the region closest to you and wait ~2 minutes for provisioning.

### 2. Run the schema

1. In the project, open **SQL Editor** -> **New query**.
2. Open [`scripts/002_wishlists_setup.sql`](scripts/002_wishlists_setup.sql),
   copy the whole file, paste it in.
3. Press **Run**. You should see "Success. No rows returned".
4. Optional: to prefill the same twelve rows the offline demo shows, uncomment
   the `do $$ ... end $$;` block at the bottom of that file and Run again.

The script is idempotent - running it twice is harmless. It creates the table,
the indexes, the `updated_at` trigger, the constraints and the row level
security policies.

> You do **not** need to run `scripts/001_create_wishlists.sql` first. `002`
> creates the table itself and also upgrades a table made by `001`.

### 3. Get the keys and wire them up

1. In the project, open **Settings** -> **API**.
2. Copy **Project URL** and the **publishable** key. New projects show it as
   `sb_publishable_...`; older ones show a legacy `anon` JWT under "Legacy API
   keys". Do **not** copy `sb_secret_...` or `service_role` - those bypass RLS
   and must never reach the browser.
3. Copy [`.env.example`](.env.example) to `.env.local` and fill in both values:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_your_key_here
   ```

4. **Restart the dev server.** These are `NEXT_PUBLIC_*` variables, so they are
   inlined at build time - editing the file while the server runs changes
   nothing.

That is the whole setup. Open <http://localhost:3000> and the
"Sample data - add Supabase keys to go live" notice should be gone.

## Verifying it worked

The notice disappearing is the main signal. To confirm from the database side:

```sql
select user_id, category, count(*)
from public.wishlists
group by 1, 2
order by 1, 2;
```

Gift rows use `category = 'gift'` with `user_id` in
`bunny | fox | golden | cat`. Travel rows use `category = 'location'` with
`user_id = 'shared'`.

## Table structure

| column | type | notes |
| --- | --- | --- |
| `id` | `uuid` | primary key, defaults to `gen_random_uuid()` |
| `user_id` | `text` | `bunny` / `fox` / `golden` / `cat` / `shared` |
| `category` | `text` | `gift` or `location` |
| `item_name` | `text` | required |
| `link` | `text` | product or travel link |
| `image_url` | `text` | plain URL, rendered with `next/image` unoptimized |
| `priority` | `text` | gifts only: `high` / `medium` / `someday` |
| `note` | `text` | why they want it |
| `status` | `text` | travels only: `dreaming` / `booked` / `visited` |
| `date_to_go` | `date` | travels only |
| `estimated_budget` | `text` | travels only |
| `activity_tags` | `text` | travels only |
| `locations` | `jsonb` | reserved, not written by the app |
| `created_at` | `timestamptz` | non-null, used for ordering |
| `updated_at` | `timestamptz` | maintained by trigger on update |

`priority`, `status`, `date_to_go`, `estimated_budget` and `activity_tags` are
nullable on purpose: the app nulls whichever half does not apply to the row.

## Security note - read before deploying publicly

The policies in `002` are deliberately permissive: the `anon` role can select,
insert, update and delete every row. That is because the app has no login yet -
"who is viewing" is hard-coded in `lib/viewer.ts`, and every request uses the
public anon key, which ships to the browser.

So:

- Fine for a private link shared with four friends.
- **Not** fine for a public site. Anyone who opens devtools can read the key and
  wipe the table.

When you add real Supabase Auth, drop those four policies and scope them, e.g.
`using (auth.uid()::text = user_id)` for personal lists plus a shared policy for
`category = 'location'`.

## Troubleshooting

**Notice still says "Sample data"**
Either a value still contains the word `placeholder`, or you did not restart the
dev server. Both variables must be non-empty and real.

**"new row violates row-level security policy"**
The policies did not apply, or you are using a key that is not `anon`. Re-run
`002` and check **Authentication** -> **Policies** lists four entries.

**"permission denied for table wishlists"**
Same cause as above, or the table was created in a schema other than `public`.

**"relation wishlists does not exist"**
Step 2 did not run, or ran against a different project. Re-run `002` while
watching the SQL editor's project selector.

**Items disappear after adding**
Check the browser console for a failed insert. The most common cause is a
`user_id` outside the allowed list - the `wishlists_user_id_check` constraint
rejects it loudly instead of letting the row vanish silently.

**"Could not find the table 'public.wishlists' in the schema cache"**
Supabase's API caches the schema. Wait ~30s, or Settings -> API -> **Reload
schema cache**.
