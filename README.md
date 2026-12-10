# Four of a Kind

A cozy, hand-drawn inspired group wishlist app for tracking gifts and travel dreams with your 4 closest friends!

## Features

✨ **Share Gift Wishlists**
- Create and manage gift wishlists for each character (Bunny, Fox, Golden, Cat)
- Set priority levels (High, Dreaming, Someday)
- Add product links and images
- Share notes about why you want each gift

🌍 **Plan Group Travel**
- Keep track of dream destinations for each character
- Mark travel plans as Dreaming, Booked, or Visited
- Set budgets and activity preferences
- Plan dates for your adventures

🎨 **Charming Design**
- Full-screen four-slide deck, one friend per slide
- Liquid-glass controls that refract each friend's palette
- A real two-sided polaroid you can flip over — drag it from either side, or just tap — to find the group photo
- Hand-drawn, cozy aesthetic with hand-lettered captions
- Responsive: portrait phone layout and a wide desktop layout

## Getting Started

### Prerequisites
- Node.js 16+ and npm/pnpm
- Supabase account (free tier works great!)

### 1. Setup Supabase

1. Create a new Supabase project at https://supabase.com
2. Open the **SQL Editor** and run
   [`scripts/002_wishlists_setup.sql`](scripts/002_wishlists_setup.sql) — this
   creates the `wishlists` table, indexes, constraints, `updated_at` trigger and
   RLS policies. It is idempotent, so running it twice is harmless.
3. Get your **Project URL** and **`anon` public** key from Settings → API.

Full walkthrough and troubleshooting: [`SETUP_DATABASE.md`](SETUP_DATABASE.md).

### 2. Environment Variables

Copy [`.env.example`](.env.example) to `.env.local` and fill in your values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_public_key
```

Use the `anon` key, never the `service_role` key — the latter bypasses RLS and
would be exposed to the browser. Restart the dev server after editing.

### 3. Install Dependencies

```bash
npm install
# or
pnpm install
```

### 4. Run Development Server

```bash
npm run dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> No Supabase keys yet? The deck still runs: it falls back to an in-memory demo
> dataset and shows a "Sample data — add Supabase keys to go live" notice. Put
> real credentials in `.env.local` and the fallback disappears on its own.

## Previews

| File | What it shows |
| --- | --- |
| `preview-desktop-front.png` | 1440×900, slide one, polaroid front |
| `preview-desktop-back.png` | slide two, polaroid turned to the group photo |
| `preview-desktop-midflip.png` | mid-flip, card thickness and lifting shadow |
| `preview-desktop-turned.png` | settled after the drag |
| `preview-desktop-panel.png` | floating wishlist panel |
| `preview-mobile-front.png` | 390×844, portrait layout |
| `preview-mobile-back.png` | portrait, back face |
| `preview-mobile-sheet.png` | bottom sheet with gifts |
| `preview-mobile-travels.png` | the shared travels tab |
| `preview-mobile-menu.png` | the "Where to?" glass menu |
| `preview-mobile-friends.png` | the ALL FRIENDS grid |

## Project Structure

```
├── app/
│   ├── page.tsx                 # The four-slide deck (all of the UI lives here)
│   ├── layout.tsx               # Root layout, fonts, metadata
│   └── globals.css              # Design tokens, glass materials, motion
├── components/
│   ├── liquid/
│   │   ├── polaroid-3d.tsx      # Two-sided floating polaroid (drag / tap to flip)
│   │   ├── panel-body.tsx       # Wishlist panel: tabs, filters, cards
│   │   ├── glass-sheet.tsx      # Bottom sheet (mobile)
│   │   ├── glass-dialog.tsx     # Glass modal (menu, all-friends grid)
│   │   ├── item-row.tsx         # One gift or destination card
│   │   └── add-form.tsx         # Add-to-list form
│   └── ui/                      # Vendored shadcn/ui primitives
├── lib/
│   ├── characters.ts            # The four friends: palettes, washes, copy
│   ├── wishlist.ts              # Item types, filters, formatting
│   ├── use-wishlist.ts          # Supabase data + demo fallback
│   ├── use-friend-counts.ts     # Gift / travel counts per friend
│   ├── use-compact.ts           # 1024px breakpoint hook
│   ├── demo-data.ts             # Seed rows used when Supabase is absent
│   ├── viewer.ts                # Who is looking (edit permissions)
│   ├── supabase/                # Browser + server clients
│   └── utils.ts                 # cn()
├── public/
│   ├── portraits/               # Character photos (square JPEG + small crop)
│   ├── gifts/                   # Gift thumbnails (SVG)
│   ├── travel/                  # Destination images (SVG)
│   └── group.svg                # The group photo on the polaroid back
├── tools/
│   └── make-portraits.py        # Rebuilds public/portraits/ from the originals
└── scripts/
    ├── generate-demo-art.mjs    # Regenerates every demo SVG in public/
    ├── 001_create_wishlists.sql # Original table creation
    └── 002_wishlists_setup.sql  # Full schema + RLS (run this one)
```

## How the deck works

- **Four slides, one at a time.** Wheel, swipe, arrow keys or the scroll capsule
  turn the deck. The glass chrome stays put; only the colour it refracts shifts
  to the incoming friend's palette.
- **The polaroid is the centrepiece.** It floats and tilts with the pointer (or
  the device's orientation). On a wide screen you click it to turn it over; on a
  phone you pull it sideways, either way, and it follows your finger. The back
  is always the group photo.
- **The round gift button** overlaps the polaroid's corner and opens that
  friend's list — a bottom sheet on phones, a floating panel on desktop. Only
  the owner can add or remove items; everyone else reads along. The travels list
  is shared and open to all four.
- **ALL FRIENDS** shows a 2×2 grid of polaroids with each friend's counts; tap
  one to jump to their slide.

### Demo art

Every image is a generated SVG, so there is nothing to license and nothing to
re-encode. To change a drawing, edit `scripts/generate-demo-art.mjs` and run:

```bash
node scripts/generate-demo-art.mjs
```


## Design notes

- **Palette.** A warm plum ground with cream text; each friend owns one accent
  (bunny rose, fox orange, golden amber, cat lilac) that tints the controls as
  you move between slides.
- **Glass.** Every control is a lens: background blur, a thin bright rim, soft
  inner highlights, and a shadow underneath. Glass is never stacked on glass —
  sheets and panels are their own surface.
- **Type.** Caveat for the hand-lettered headings and polaroid captions,
  Comfortaa for everything you tap.
- **Motion.** 150 / 200 / 320 / 650 ms steps, a 780 ms flip, and 720 ms slide
  entrances from 42% scale. Everything honours `prefers-reduced-motion`,
  `prefers-reduced-transparency`, `prefers-contrast` and `forced-colors`, and the
  equaliser button in the top bar calms the ambient float on demand.

## Characters

- 🐰 **Bunny** — Sweet & curious
- 🦊 **Fox** — Clever & playful
- 🐕 **Golden** — Loyal & cheerful
- 🐱 **Cat** — Wise & mysterious

## Database Schema

The app uses a single `wishlists` table to store both gifts and travel destinations:

- **Gifts**: category='gift', with priority and notes
- **Locations**: category='location', with status, dates, and budget

## Technology Stack

- **Framework**: Next.js 16 (App Router) + React 19
- **UI Components**: shadcn/ui + Radix UI primitives
- **Styling**: Tailwind CSS v4, hand-written glass materials in `app/globals.css`
- **Database**: Supabase (PostgreSQL)
- **Fonts**: Comfortaa (UI), Caveat (headings)

## Deployment

Live at **https://our-wishlist-20n.pages.dev** (Cloudflare Pages, static export).

```bash
pnpm run build:static
npx wrangler pages deploy out --project-name our-wishlist --branch main
```

`NEXT_PUBLIC_*` values are inlined at build time, so they must be in `.env.local`
when you build. Full details, the security caveat, and alternative hosts:
[`DEPLOY.md`](DEPLOY.md).

## License

MIT

## Contributing

Feel free to customize and extend this app! Some ideas:
- Add wish completion tracking
- Create sharing links for the group
- Add reminder notifications
- Implement user accounts
- Add photo galleries per item
