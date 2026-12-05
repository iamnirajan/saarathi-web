# Saarathi website (v1)

Marketing + enquiry site for Saarathi, a service in Nepal for errands, parcels, shopping and home care for Nepalis abroad. It is an Astro static site, plus Cloudflare Pages Functions (serverless backend in `functions/`), D1 (database), Resend (email alerts) and Turnstile (spam protection). Everything runs on free tiers, commercial use is allowed, and nothing sleeps or pauses.

## Local development

Node 22+ is required.

```sh
export PATH=/opt/homebrew/opt/node/bin:$PATH
npm install
npm run dev            # site only, no backend (the form will not submit)
```

To run the full backend locally:

```sh
npx wrangler d1 create saarathi      # once; paste the database_id into wrangler.toml
cp .dev.vars.example .dev.vars       # then fill in the values
npm run build
npx wrangler d1 migrations apply saarathi --local
npx wrangler pages dev dist
```

Migrations live in `migrations/` (`0001_init.sql`). The D1 binding is named `DB` (see `wrangler.toml`). Backend code: `functions/api/enquiry.ts` (form) and `functions/go/wa.ts` (WhatsApp click logging).

## First deploy (Cloudflare Pages)

1. Create a free Cloudflare account.
2. Push this repo to GitHub. In the dashboard go to Workers & Pages, Create, Pages, Connect to Git. Build command `npm run build`, output directory `dist`. (Alternative with no GitHub: `npm run build && npx wrangler pages deploy dist`.)
3. Create the database: `npx wrangler d1 create saarathi` (or via the dashboard, Storage & Databases, D1). Put the id in `wrangler.toml`.
4. Bind it: Pages project, Settings, Functions, D1 database bindings, add variable name `DB` pointing at `saarathi` (for Production, and Preview if you use it).
5. Create the tables in production: `npx wrangler d1 migrations apply saarathi --remote`.
6. Turnstile: dashboard, Turnstile, Add site. Put the **site key** in `src/config/site.ts` (`turnstileSiteKey`) before building. The **secret key** goes in the Pages environment variables below.
7. Resend: create a free account and verify a sending domain. To start, you can use `onboarding@resend.dev` as sender, which can only email the account owner. That is fine for founder alerts while testing.
8. Pages project, Settings, Environment variables (add as secrets for Production): `TURNSTILE_SECRET`, `RESEND_API_KEY`, `NOTIFY_EMAIL`, `FROM_EMAIL`. Redeploy after saving.
9. Analytics: Cloudflare dashboard, Web Analytics, enable for the site (free, a dashboard toggle). If the site layout includes the beacon snippet, add your token there.

## Before you launch

- [ ] `src/config/site.ts`: real `whatsappNumber` and `email`
- [ ] `responseTime` wording (BRD open question #3) and `replyHours`
- [ ] `cargoDay` country and dates
- [ ] `registrationNo` / `pan` (leave blank to keep the trust card hidden)
- [ ] `turnstileSiteKey` (replace the test key)
- [ ] Domain in `public/sitemap.xml` and `public/robots.txt` (currently `https://saarathi.com.np`; during testing the site is served from a `*.pages.dev` URL, which is fine)
- [ ] Policy pages (`src/pages/privacy.astro`, `terms.astro`, `refund-policy.astro`): fill the `NPR [AMOUNT]` Combine & Ship cap in terms, confirm the retention periods, add company registration details, and get a **legal review**. They are marked as drafts. Refund wording is pending the founder (BRD open question #4).
- [ ] Social links in `site.ts` (optional)

## Testing checklist

- [ ] `node --test src/lib/*.test.js` (validator tests)
- [ ] `npm run build` completes with no errors
- [ ] `npx wrangler pages dev dist`, then check with curl: POST a valid and an invalid body to `http://localhost:8788/api/enquiry`, and open `http://localhost:8788/go/wa?s=Errands` (should redirect to WhatsApp)
- [ ] Submit the real form once on the deployed site: a row appears in D1 and the alert email arrives
- [ ] Lighthouse mobile audit, target 90+ in every category

## Cost

All free at pilot scale (the BRD target is about 30 jobs in 8 weeks):

| Service | Free tier |
|---|---|
| Cloudflare Pages | Unlimited bandwidth |
| Pages Functions | 100,000 requests/day |
| D1 | 5 GB storage, 100,000 writes/day |
| Resend | 3,000 emails/month |
| Turnstile | Unlimited |
| Web Analytics | Free |

At this volume none of these limits come close to being reached, so there is no reason to move to a paid plan.
