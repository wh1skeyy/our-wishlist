# Deploying

The app is deployed to **Cloudflare Pages** as a static export:

**https://our-wishlist-20n.pages.dev**

## How it works

`next build` normally produces a server bundle (this project ships `proxy.ts`
middleware). Cloudflare Pages only serves static files, so we build with
`output: 'export'` instead:

- `next.config.mjs` enables `output: 'export'` only when `STATIC_EXPORT=1`.
  Unset, the app builds and runs normally (`pnpm dev` / `pnpm start`).
- `scripts/build-static.mjs` sets that flag cross-platform, so no `cross-env`
  dependency is needed.
- The result is plain HTML/CSS/JS in `out/` (gitignored).

`proxy.ts` is still compiled during a static export but never invoked — there is
no server. It is harmless because it only guards a `/protected` route that does
not exist; its real job is Supabase session refresh, which this app does not use
(there is no auth; `VIEWER` is hard-coded in `lib/viewer.ts`).

## Deploy a change

```bash
pnpm run build:static
npx wrangler pages deploy out --project-name our-wishlist --branch main
```

First-time setup, if the project ever disappears:

```bash
npx wrangler pages project create our-wishlist --production-branch main
```

Production deploys must use `--branch main` to land on the canonical
`our-wishlist-20n.pages.dev` hostname; any other branch name creates a preview
URL instead.

## Environment variables

`NEXT_PUBLIC_*` values are **inlined at build time**, not read at runtime, so:

- They must be present in `.env.local` when you run `build:static`.
- Changing them requires re-running `build:static` and redeploying.
- Nothing needs to be configured in the Cloudflare dashboard for them to work.

Because they are compiled into the client bundle, only the **publishable** key
may ever be used here. Never put `sb_secret_...` or a `service_role` key in
`NEXT_PUBLIC_SUPABASE_ANON_KEY` — it would ship to every visitor.

## Security warning

The RLS policies in `scripts/002_wishlists_setup.sql` are permissive: they grant
`anon` full read/write/delete. That is deliberate while the app has no login and
a single hard-coded viewer, but it means **anyone with the URL can edit or
delete every wish**. The site is on a public link, so treat it as unlisted, not
private.

Before showing this to anyone outside the four friends, restrict the policies to
authenticated users. `002` documents the drop-in replacement:

```sql
-- then policies become: using (auth.uid()::text = user_id)
```

## Alternative hosts

- **Vercel** — the natural fit for Next.js; supports middleware and image
  optimization with no config changes. Run `npx vercel` and log in interactively.
  Requires a Vercel account/login that this environment does not have.
- **GitHub Pages** — *not usable as-is.* It serves static files only, so it needs
  the same static-export path. If you want it there, run `build:static` and
  publish `out/` to a `gh-pages` branch; note the site then lives under
  `/our-wishlist/`, so a `basePath` is required.
