# INDEPENDENT ELECTRIC BIKES — Project Record

This is the long-form record that complements `CLAUDE.md` (rules only).

## Identity

- **Trade name:** INDEPENDENT ELECTRIC BIKES
- **Legal entity:** VYRON INDUSTRIES PTY LTD
- **ABN:** 23 618 699 479 (active since 24 Apr 2017)
- **HQ:** 380 Sydney Road, Brunswick VIC 3056, Australia
- **Phone / WhatsApp:** +61 480 811 308
- **Email:** sales@independentelectricbikes.com.au
- **Domain:** independentelectricbikes.com.au
- **Deploy target:** Vercel (Pro — supports WebBot Auth, extra agent surface area)

The store trades under **INDEPENDENT ELECTRIC BIKES**. VYRON INDUSTRIES is the legal/holding entity, **not** a consumer-facing brand. No schema, visible UI or FAQ copy should imply "VYRON Electric Bikes" is a product brand — that was a bug fixed on 2026-11-15.

## Migrated content (preserved — real, not fabricated)

The content below was carried over from the previous website at migration in October 2026 and is treated as real customer/business history. It is NOT a WebForge Rule 5 violation because it predates this site and represents genuine business activity:

- **Customer reviews** rendered in `components/TrustpilotReviews.tsx` — 20+ reviews with named customers, locations, product references, dates and star ratings. Carried over from the prior site.
- **AggregateRating 4.8 / 2,748 reviews** emitted in homepage Store/Organization JSON-LD and displayed in the Trustpilot section. Reflects the cumulative review history migrated across.
- **Milestones** in `BRAND.milestones` (`config/core.ts`) — the 2017/2019/2021/2024/2026 historical events.
- **Awards** in `BRAND.awards` — 2024 Best Value Commuter E-Bike Australia, 2025 Cargo E-Bike Innovation Award.
- **"Samsung & Bafang Drive" hero bar** — reflected real inventory emphasis on the prior site, but the catalogue since migration is multi-brand (Bosch, Shimano, Yamaha, Bafang, Samsung among others). Universal claims about Samsung batteries have been rewritten to be accurate across the full catalogue (2026-11-15).

Any future addition to this list should include the source of the migrated content so an audit can trace it back.

## Real brand facts (verified, preserved)

Same as CLAUDE.md § Real Brand Facts — kept there for Claude-code auto-read. Do not duplicate here; update CLAUDE.md.

## Deploy target

- **Vercel Pro** on branch `main`, project `prj_83avgiWOClJiALNqfEo7Ht1rKZ24`.
- Primary domain `independentelectricbikes.com.au` (verified), `www` 308-redirects to apex.
- Push to `main` triggers production deploy.
- Fallback alias: `independent-electric-bikes.vercel.app`.

## Form provider

- SMTP via nodemailer (`lib/mailer.js` equivalent — TypeScript). All five SMTP envs (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) set in Vercel. Destination envs `CONTACT_EMAIL`, `ORDER_EMAIL`, `WHOLESALE_EMAIL` set.
- `sendMail()` returns `{sent:false}` when unconfigured, never crashes.

## Reply Portal (`/admin`)

- Passcode-gated via `X-Admin-Passcode` header (`ADMIN_PASSCODE` env).
- Storage: Vercel KV (via the KV integration envs `KV_URL`, `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN`, `REDIS_URL`).
- Legacy `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` placeholder envs still exist in Vercel from the initial setup and should be **deleted** — `lib/redis.ts` ignores them in favour of the KV integration.

## Keyword strategy

- `docs/keyword-map.md` — 677 mapped pages drawn from the 21,560 SEMrush keyword pool, filtered to KD ≤ 54.
- **Known drift:** mapped URLs used `/brand/<slug>/` where the live site serves `/brands/<slug>/`. Corrected on 2026-11-15.

## Blog

- `docs/blog-plan.md` — 100 planned posts, all `Built`. Written content lives in `content/` and is routed via `app/blog/[slug]/page.tsx`.
- Guides with `body: true` in `config/blogLinks.ts` are indexed and sitemapped; the rest noindex.

## Status snapshot (2026-11-15)

- **GSC:** 357/861 indexed, 502 Discovered-not-indexed (normal week-4), avg position 41.2, CTR 0.8 %, blog driving top traffic.
- **Bing:** 39 indexed, 11 referring domains (all low-quality — off-site work is the biggest lever).
- **Lighthouse (Oct 15):** mobile Perf 74-89. Not re-measured in the 2026-11-15 audit (PSI quota hit); re-run after any performance commit.
- **CrUX field data:** not yet available (site below threshold).
- **GSC Shopping / Enhancements:** 3 Merchant Listings valid (flagged missing `deliveryTime` + `hasMerchantReturnPolicy`), 38 Breadcrumbs, 1 Review snippet.

Full detail in `docs/full-audit-2026-11-14.md`.
