# ENESMA Realty consumer site (`www.enesmarealty.com`)

GitHub Pages site for the **public consumer** website. Mars · Marketing Manager owns layout, branding, agent pages, lead CTAs, and content in this repo.

The Agent Hub is a separate product. It stays in [`enesma-agent-hub`](https://github.com/enesma7/enesma-agent-hub) at [https://agent.enesmarealty.com/](https://agent.enesmarealty.com/). Do not copy Hub tools, Marketing Templates, Training, Compliance, Office Hubs, or calculators into this repo.

- **Custom domain:** `www.enesmarealty.com` (`CNAME` at the repo root)
- **Pages source:** `main` branch, site root (`/`)
- **Preview:** [https://enesma7.github.io/enesma-www/](https://enesma7.github.io/enesma-www/)
- **Stack:** static HTML, CSS, and JS. No build step. `site.css` is cache-busted with `?v=21`. `site.js` is `?v=23`. `agents.js` is `?v=22`. `js/idx-lock.js` is `?v=2`. IDX assets use `css/idx.css?v=20` and `js/idx-core.js?v=21`. Listing Alert visits use Strict Locked-Agent Mode: `?locked=1` plus the agent slug stores that agent and keeps the buyer on that agent's website, `/homes/`, and `/homes/listing/`.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Home. Video hero with the ENESMA logo, a separate Find your home in California search section, Featured Listings (ENESMA office only), then the six photo tiles |
| `/homes/` | Property search, filters, URL params, and Leaflet map |
| `/homes/listing/?mls=` | Listing detail, gallery, map pin, and tour inquiry |
| `/buy/` | Buyer page with a Search Homes link and the buyer inquiry form |
| `/sell/` | Seller inquiry |
| `/refinance/` | Refinance inquiry |
| `/agents/` | Live roster from the public feed, with `data/roster.json` as the fallback |
| `/enriqueesparza/` | Enrique Esparza website. Clean public URL. Direct line (909) 212-2994 |
| `/liliaamador/` | Lilia Amador website. Clean public URL |
| `/<firstnamelastname>/` | Clean agent website URL derived from the agent name. `404.html` renders a newly onboarded agent here on day one |
| `/agents/profile/?a=<slug>` | Older agent website URL. Still works. `?agent=<slug>` is accepted as an alias |
| `/agents/enrique-esparza/` | Older broker website URL. Still works |
| `/join/` | Join the team. Wide 16:9 video, tools, earnings calculator, then the intro and terms, with Join Today near the top and after the calculator |
| `/contact/` | Office line (909) 566-0505 and info@enesmarealty.com |

Shared header and footer live in `js/site.js`. The header is a fixed black bar that stays at the top of the viewport. Agents opens a menu of the people in `js/agents.js`. Agent websites keep that header bar and the ENESMA Realty logo, omit the brokerage menu, and send both logos to that agent's short website address. Office email on the brokerage footer and Contact page is `info@enesmarealty.com`. Office phone `(909) 566-0505` is the brokerage footer, the Contact page, and the no-JavaScript office line on brokerage pages. Agent websites keep the logo, tagline, Equal Housing mark, `DRE# 02452262`, and copyright, and they omit the Explore, Company, and Contact footer columns. Enrique’s personal number `(909) 212-2994` is only on his agent tile and profile. Other agents’ numbers stay on their own tile and profile. Footer carries DRE# 02452262 and the Equal Housing mark. IDX search lives on `/` and `/homes/`. Live CRMLS data comes from `https://enesma-idx.enesma.workers.dev`. Sample listings load only if that Worker is unreachable.

## Adding an agent

Add the agent in the Agent Hub. The public roster, the Agents menu, and every profile render from that feed. Internal links use `/firstnamelastname/`, built from the agent name. `scripts/sync-agents.mjs` (and the scheduled **Sync agent pages** GitHub Action) writes `data/roster.json`, generates `/<firstnamelastname>/index.html` and `/agents/<slug>/index.html` with canonical/OG tags, optimizes oversized photos to WebP, and updates `sitemap.xml`. A newly added agent still works on day one through `404.html` until that sync lands. Older `/agents/<slug>/` and `/agents/profile/?a=<slug>` addresses still open the same website. Do not invent a bio. `data/roster.json` holds every current public agent so first paint does not wait on the live feed. Test and app-review accounts (`play-reviewer`, names matching Play Reviewer, `@mail.grokbot.com`, and `enesma+reviewer@`) stay off the public roster, Agents menu, and profile routes.

## Roster feed

`data/roster-feed.json` points `feedUrl` at the shared public roster (`publicAgents`, shape `{ok, data:{version, agents}}`). The browser GETs that URL and follows redirects. If the GET fails because of CORS, it POSTs `{"action":"publicAgents"}` as `text/plain;charset=utf-8`. A successful list is kept in `localStorage` for 24 hours and used at once on the next visit. The header and footer paint immediately. On a first visit with no saved copy, `data/roster.json` paints immediately so agent pages, the roster, and listing lead routing do not wait on the Apps Script feed. The live feed then refreshes in the background. A failed, timed-out, or empty refresh never wipes a roster that already painted.

A slug that is missing from a successful feed shows “Agent Not Found” and a link back to the roster. It does not keep the old profile. Static folders such as `/enriqueesparza/` and `/agents/enrique-esparza/` fill from the roster the same way as `/agents/profile/?a=<slug>`. Public titles are standardized: Enrique Esparza is Broker, Broker Associates stay Broker Associate, and every other licensee is Realtor.

Mapped fields are photo, name, title, phone, email, website, DRE, languages, links, and bio. `photoUrl` is used as given, including Drive and googleusercontent URLs, with `?v=<updatedAt>` (or `&v=`) added so a new photo is not stuck in cache. The feed’s plain-text `bio` is escaped and split into paragraphs. `id` is never shown.

Each slug in `badges` is a separate overlay at the bottom right of the profile photo and of each roster card. The art is loaded from `https://agent.enesmarealty.com/assets/badges/<slug>-badge-anim-256.webp` (PNG fallback), so a new badge does not need a change in this repo. The first badge sits on the corner and further badges grow left in a row. A badge is hidden if its image fails to load.

Roster tiles and the Agents menu link to `/firstnamelastname/`. `404.html` also renders a matching agent in place for `/firstnamelastname`, `/firstname-lastname`, and a missing `/agents/<slug>/` address.

## IDX preview and live CRMLS

The public pages read live CRMLS listings from `https://enesma-idx.enesma.workers.dev`. If that Worker is unreachable, the site falls back to the sample listings in `data/idx-demo.json`. Featured Listings stay limited to the ENESMA office and show only Active and Coming Soon homes in a horizontal slider, with View All Listings under the slider. Search on `/`, `/homes/`, and every agent website uses a square icon search button and a Filters dropdown, and defaults to Coming Soon and Active; Pending, Active Under Contract, and Sold appear only when chosen in Filters. Listing cards, map popups, agent-page listings, and listing detail pages show one unbolded line: `Listed by <Brokerage Name>` for outside-brokerage listings, or `Listed by <Agent Name>` for in-house ENESMA listings. Those views never show the listing agent's name, `Courtesy of`, or `Advertised by ENESMA Realty` when ENESMA Realty is not the listing office. Sold Properties cards stay free of credits and DRE numbers. Brokerage DRE `02452262` belongs in the site footer, but not on listing cards, listing details, listing emails, or marketing copy. One CRMLS disclosure, with source language and a last-updated time, sits at the bottom of every IDX page, directly above the footer. Each agent page is a full website with embedded IDX search, a My Listings slider, a Featured Homes slider of matching California listings, a Sold Properties slider of that agent's closed sales from highest close price to lowest, a direct contact form, and persistent `?agent=<slug>` attribution. Featured Homes uses the same compact horizontal cards as My Listings and Sold Properties, and its See All card opens `/homes/?a=<slug>` with the current filters. Sold cards show the primary photo only, close price, sold month, address, and beds/baths/sqft, and a link that keeps `?agent=<slug>` so inquiries stay with that agent. The section stays hidden when the agent has no DRE or no closed sales. Listing and contact inquiries post to the Worker `/lead` route, then fall back to the existing Google Form only if that request fails.

Worker deploy steps are in `idx-worker/README.md`. The Rule 19.2.18 checklist is in `idx-worker/CRMLS-PRELAUNCH.md`. Do not merge IDX to production until Enrique approves.

## Lead forms

Each gold button opens the matching full-page form in a new tab:

- Buy: https://app.enesmarealty.com/leadforms/buy.html
- Sell: https://app.enesmarealty.com/leadforms/sell.html
- Refinance: https://app.enesmarealty.com/leadforms/refinance.html
- Join: https://app.enesmarealty.com/leadforms/join.html
- Contact: https://app.enesmarealty.com/leadforms/contact.html

`https://app.enesmarealty.com/leadforms/refer.html` is live. This consumer site has no Refer page, so it is not linked.

The Join page embeds the agent earnings calculator in `#join-calculator` (`css/join-calculator.css?v=6`, `js/join-calculator.js?v=8`). Terms are an up to 95/5 split (up to 95% to the agent, negotiable), a $10,000 annual cap that resets on the anniversary date, a $200 compliance fee per deal, an $850 E&O fee once a year on the first transaction, and no monthly, franchise, desk, tech, or post-cap fees. The E&O fee does not count toward the annual cap. ENESMA Realty Your Split is editable, defaults to 95, and is limited to 0–100. Default estimates use the 95% split. ENESMA Realty take-home is commission minus the broker split until the cap, minus the $200 compliance fee per transaction, minus the $850 E&O fee when there is at least 1 transaction. The current brokerage side has an optional yearly E&O field under More Fees, default $0. The promo player is `js/join-player.js?v=2`. `site.js?v=21` skips `#join-promo` so the Join player can own autoplay, sound, and pause.

## DNS (GoDaddy — registrar stays GoDaddy)

| Host | Type | Points to |
| --- | --- | --- |
| `www` | CNAME | `enesma7.github.io` |
| `agent` | CNAME | `enesma7.github.io` (unchanged; Hub) |

Do not move the registrar. Do not edit the `agent` record when flipping `www`.

## After a marketing push

1. Confirm GitHub Pages Settings → Custom domain = `www.enesmarealty.com` and Enforce HTTPS once the cert is ready.
2. Remove `www.enesmarealty.com` from the old Google Site custom domains so Sites stops claiming it.
