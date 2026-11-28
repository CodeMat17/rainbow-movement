# Enugu State Rainbow Movement — website

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind v4 · shadcn/ui (base-nova, Base UI) · framer-motion · next-themes · Nunito.

```bash
yarn dev      # http://localhost:3000
yarn build && yarn start
```

## Pages

| Route | What it is |
| --- | --- |
| `/` | Hero, why now, aim/mission/vision, how we work, open-to-all-parties, requirements, leadership, CTA |
| `/about` | Background, pillars, where we stand, process |
| `/candidates` | Scorecards by office (Governorship, Senate, Reps, Assembly), criteria, pipeline |
| `/structure` | State executive, Patron, 3 senatorial zones, 17 LGAs |
| `/news`, `/news/[slug]` | Announcements and events, WhatsApp share |
| `/join` | 3-step membership form; sends the registration to WhatsApp (no database) |

## Editing content (no design work needed)

- **Contacts, leaders, LGAs, parties** → `lib/site.ts`
- **Mission text, requirements, scorecard criteria, candidates, news posts, events** → `lib/content.ts`
  - Add a candidate to `candidates` with `status: "profiled" | "interfaced" | "assessed" | "adopted"` and, once assessed, `scores` (0–5 per criterion). They appear on `/candidates` automatically.
  - Add a news post to `posts`; its page is generated at `/news/<slug>`.
  - Give an event a `date` (`YYYY-MM-DD`), `location` and `status: "upcoming"` when it's confirmed.
- Zonal/LGA coordinators currently show "TBA" in `app/structure/page.tsx`.

## Photos

Every image on the site is a slot defined in `lib/media.ts` (hero, town hall, field shots, coalition crowd, CTA, leader portraits, page heroes).
Until a photo is supplied, an on-brand placeholder shows a small label describing what belongs there.

1. Put images in `public/photos/` (JPG/WebP; landscape heroes ~2400×1500, portraits 4:5 ~1200×1500).
2. Add `src` to the matching entry, e.g. `hero: { src: "/photos/hero.jpg", alt: "…", label: "…" }`.

## Theme (60 / 30 / 10, from the logo)

Defined in `app/globals.css`:

- **60%** `--background`: off-white (light) / deep forest (dark)
- **30%** `--primary` + `--emerald-deep`: Enugu emerald from the logo ribbon
- **10%** `--gold` for CTAs, plus the `bg-rainbow` / `text-rainbow` signature from the logo arc

## Notes

- `components/ui/*` are shadcn base-nova components. Use `render={<Link href="…" />}` with `nativeButton={false}` to render a `Button` as a link.
- Set `site.url` in `lib/site.ts` to the production domain before deploying (used for metadata/OG).

## SEO & performance

- Shared keywords live in `lib/site.ts` (`keywords`); per-page title, description, keywords, canonical URL and Open Graph/Twitter tags come from `pageMetadata()` in `lib/seo.ts`.
- Generated at build time: `/sitemap.xml` (`app/sitemap.ts`, includes every news post), `/robots.txt`, and `/manifest.webmanifest`. The 1200×630 social share card is a static JPG (`public/opengraph-image.jpg`, ~58 KB) wired in through `ogImage` in `lib/seo.ts`.
- JSON-LD: Organization + WebSite on every page (`organizationJsonLd`), NewsArticle + breadcrumbs on each post.
- Motion is CSS-only. `Reveal`/`Stagger` (`components/motion/reveal.tsx`) are driven by a tiny inline script; don't reintroduce an animation library for page-load effects.
- Effects that stall the first paint on low-end phones and in Lighthouse: `mix-blend-*`, CSS masks on animated layers, `blur-*` filters on large elements, SVG `feTurbulence` textures. Use plain gradients instead.
- Keep Base UI components (`components/ui/*`) for real interactive widgets; style links as buttons with `buttonClass()` from `components/ui/button-variants.ts` so pages don't ship the button runtime. In client components, use the inline icons in `components/site/icons.tsx` rather than `lucide-react`.

- Type scale utilities live in `app/globals.css`: `type-display`, `type-headline`, `type-title`, `type-lede`, `type-kicker`; layout helpers `container-x`, `section-y`, `hairline`.
