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
| `/admin` | Content dashboard (team members only, no sign-up) |

## Content dashboard (CMS)

Everything on the public site (copy, news, events, candidates, leadership, coordinators, photos) is edited at **`/admin`**.

| Piece | Role |
| --- | --- |
| [Convex](https://convex.dev) (`convex/`) | Database, server functions, authorization. Every dashboard query/mutation calls `requireStaff()` (`convex/lib/authz.ts`). |
| [Better Auth](https://better-auth.com) (`convex/auth.ts`) | Email + password, TOTP two-factor, sessions. Runs inside Convex via `@convex-dev/better-auth`; Next proxies `/api/auth/*`. |
| [Cloudinary](https://cloudinary.com) (`convex/media.ts`) | Signed direct uploads; delivery with `f_auto,q_auto` and a responsive `srcset` (`lib/cloudinary.ts`, `components/site/cld-img.tsx`). |

Public pages read everything through `getSiteContent()` (`lib/cms.ts`, `"use cache"`, tag `cms`). They stay statically prerendered; each save in the dashboard calls a server action that expires the tag, with a 5-minute revalidate as a safety net. Until content is imported, the site falls back to the built-in copy in `lib/content.ts` and `lib/site.ts`.

### First-time setup

```bash
npx convex dev --configure existing        # pick your Convex project; writes .env.local
npx convex env set SITE_URL http://localhost:3000
npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
npx convex env set CLOUDINARY_CLOUD_NAME <cloud>
npx convex env set CLOUDINARY_API_KEY <key>
npx convex env set CLOUDINARY_API_SECRET <secret>
# then add NEXT_PUBLIC_CONVEX_SITE_URL and NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME to .env.local (see .env.example)
npx convex run staff:addSuperAdmin '{"email":"you@example.com","name":"Your Name"}'   # prints a temporary password (max 3 super admins)
```

Sign in at `/admin/login` with the temporary password, choose your own, turn on two-factor, then click **Import content** on the dashboard overview. Super admins add the rest of the team from **Team → Add member**; there is no public sign-up.

### Production (Cloudflare)

1. `npx convex deploy`, then set the same Convex env vars on the production deployment (`SITE_URL=https://esrm.com.ng` and a **new** `BETTER_AUTH_SECRET`).
2. Provide `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL` and `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` to the build.
3. Create the cache resources once: `npx wrangler r2 bucket create rainbow-movement-cache` and `npx wrangler d1 create rainbow-movement-tags`, then paste the D1 id into `wrangler.jsonc`.

### Security model

- **No sign-up.** Better Auth's sign-up endpoint is disabled. Logins are created server-side only when a super admin adds a member (`staff:add`), with a random temporary password shown once. A database hook also refuses any user that isn't being added that way.
- **Temporary passwords.** A member on a temporary password can do nothing but replace it (enforced in every Convex function), and it stops working after 72 hours if unchanged.
- **Server-side authorization.** Roles (`superadmin` ×3 max, `admin`, `editor`) live in Convex. Only super admins manage the team, and there is always at least one active super admin; every function re-checks the live session and role. `proxy.ts` only redirects signed-out visitors early.
- **Brute force.** Per-account lockout (5 failures → 15 min, doubling up to 24 h) plus Better Auth rate limits stored in the database.
- **Passwords.** 12+ characters, checked against Have I Been Pwned (k-anonymity); TOTP two-factor with backup codes; session list with remote sign-out.
- **Input.** Every field is type-checked, length-limited and stripped of control/bidi characters. Content renders as text (never HTML) and JSON-LD is escaped.
- **Uploads.** The Cloudinary secret never leaves Convex. Signatures pin the folder and formats, and every upload is re-verified through the Admin API before it is recorded.
- **Headers.** CSP, `frame-ancestors 'none'`, HSTS, nosniff, strict referrer and permissions policy; `/admin` is `no-store` and `noindex`.
- **Audit log.** Every change is recorded with who and when (admins: **Activity log**).
- **Lost password or authenticator:** a super admin uses **Team → New temporary password**, which wipes the old password and 2FA and issues a new temporary password.

### Built-in structure (code, not CMS)

- Offices, scorecard criteria, LGAs, nav and SEO keywords → `lib/site.ts`, `lib/content.ts`
- Photo slots → `lib/media.ts` (assign images to them in **Photos**)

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
