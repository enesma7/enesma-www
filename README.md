# ENESMA Realty consumer site (`www.enesmarealty.com`)

GitHub Pages site for the **public consumer** website. Mars · Marketing Manager owns layout, branding, agent pages, lead CTAs, and content in this repo.

The Agent Hub is a separate product. It stays in [`enesma-agent-hub`](https://github.com/enesma7/enesma-agent-hub) at [https://agent.enesmarealty.com/](https://agent.enesmarealty.com/). Do not copy Hub tools, Marketing Templates, Training, Compliance, Office Hubs, or calculators into this repo.

- **Custom domain:** `www.enesmarealty.com` (`CNAME` at the repo root)
- **Pages source:** `main` branch, site root (`/`)
- **Preview:** [https://enesma7.github.io/enesma-www/](https://enesma7.github.io/enesma-www/)
- **Stack:** static HTML, CSS, and JS. No build step. `site.css` is cache-busted with `?v=17`. `site.js` is `?v=17`. `agents.js` is `?v=22`. `js/idx-lock.js` is `?v=1`. IDX assets use `css/idx.css?v=14` and `js/idx-core.js?v=17`.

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
| `/join/` | Join the team. The earnings calculator sits under the copy, with Join Today above and below |
| `/contact/` | Office line (909) 566-0505 and info@enesmarealty.com |

Shared header and footer live in `js/site.js`. The header is a fixed black bar that stays at the top of the viewport. Agents opens a menu of the people in `js/agents.js`. Listing Alert visits use Strict Locked-Agent Mode: `?locked=1` plus the agent slug (or `/<firstnamelastname>?locked=1`) stores that agent in `localStorage` and a first-party cookie. Locked buyers stay on that agent's website, `/homes/`, and `/homes/listing/`. `/` and `/agents/` send them back to `/<firstnamelastname>?locked=1`. `/homes/` accepts `?view=list` (default) and `?view=map`. Office email on the brokerage footer and Contact page is `info@enesmarealty.com`. Office phone `(909) 566-0505` is the footer, the Contact page, and the no-JavaScript office line. Enrique’s personal number `(909) 212-2994` is only on his agent tile and profile. Other agents’ numbers stay on their own tile and profile. Footer carries the Equal Housing mark. Brokerage DRE is not shown in site copy. IDX search lives on `/` and `/homes/`. Live CRMLS data comes from `https://enesma-idx.enesma.workers.dev`. Sample listings load only if that Worker is unreachable.

## Adding an agent

Add the agent in the Agent Hub. The public roster, the Agents menu, and every profile render from that feed. Internal links use `/firstnamelastname/`, built from the agent name. A static folder at that path returns HTTP 200 for current agents. A newly added agent works at the same clean URL through `404.html` without a code deploy. Older `/agents/<slug>/` and `/agents/profile/?a=<slug>` addresses still open the same website. Do not invent a bio. `data/roster.json` is only the emergency fallback when the feed cannot be used. Test and app-review accounts (`play-reviewer`, names matching Play Reviewer, `@mail.grokbot.com`, and `enesma+reviewer@`) stay off the public roster, Agents menu, and profile routes.

## Roster feed

`data/roster-feed.json` points `feedUrl` at the shared public roster (`publicAgents`, shape `{ok, data:{version, agents}}`). The browser GETs that URL and follows redirects. If the GET fails because of CORS, it POSTs `{"action":"publicAgents"}` as `text/plain;charset=utf-8`. A successful list is kept in `localStorage` for 24 hours and used at once on the next visit. The header and footer paint immediately and never wait on the feed. When a saved feed copy exists and is over two minutes old, the live feed is fetched in the background and swapped in when it returns. On a first visit there is no saved copy, so the roster waits for the feed instead of painting `data/roster.json` first.

The site uses `data/roster.json` only when the feed is not configured, fails, times out after about twelve seconds, returns `ok: false`, or returns no agents. A slug that is missing from a successful feed shows “Agent Not Found” and a link back to the roster. It does not keep the old profile. Static folders such as `/enriqueesparza/` and `/agents/enrique-esparza/` fill from the feed the same way as `/agents/profile/?a=<slug>`. Public titles are standardized: Enrique Esparza is Broker, Broker Associates stay Broker Associate, and every other licensee is Realtor.

Mapped fields are photo, name, title, phone, email, website, DRE, languages, links, and bio. `photoUrl` is used as given, including Drive and googleusercontent URLs, with `?v=<updatedAt>` (or `&v=`) added so a new photo is not stuck in cache. The feed’s plain-text `bio` is escaped and split into paragraphs. `id` is never shown.

Each slug in `badges` is a separate overlay at the bottom right of the profile photo and of each roster card. The art is loaded from `https://agent.enesmarealty.com/assets/badges/<slug>-badge-anim-256.webp` (PNG fallback), so a new badge does not need a change in this repo. The first badge sits on the corner and further badges grow left in a row. A badge is hidden if its image fails to load.

Roster tiles and the Agents menu link to `/firstnamelastname/`. `404.html` also renders a matching agent in place for `/firstnamelastname`, `/firstname-lastname`, and a missing `/agents/<slug>/` address.

## IDX preview and live CRMLS

The public pages read live CRMLS listings from `https://enesma-idx.enesma.workers.dev`. If that Worker is unreachable, the site falls back to the sample listings in `data/idx-demo.json`. Featured Listings stay limited to the ENESMA office and show only Active and Coming Soon homes in a horizontal slider, with View All Listings under the slider. Search on `/`, `/homes/`, and every agent website uses a square icon search button and a Filters dropdown, and defaults to Coming Soon and Active; Pending, Active Under Contract, and Sold appear only when chosen in Filters. Small listing cards show one unbolded line: `Listed by <Brokerage Name>` for outside-brokerage listings, or `Listed by <Agent Name>` for in-house ENESMA listings. If an outside brokerage name is empty, the card falls back to `Listed by <Agent Name>`. Listing detail pages show unbolded `Listed by <Agent Name>` and the listing brokerage, plus CRMLS contact info when present. Outside-brokerage detail pages also note ENESMA Realty as the advertising broker. Sold Properties cards stay free of credits and DRE numbers. Brokerage DRE `02452262` is never shown. One CRMLS disclosure, with source language and a last-updated time, sits at the bottom of every IDX page, directly above the footer. Each agent page is a full website with embedded IDX search, a My Listings slider, a Featured Homes slider of matching California listings, a Sold Properties slider of that agent's closed sales from highest close price to lowest, a direct contact form, and persistent `?agent=<slug>` attribution. Featured Homes uses the same compact horizontal cards as My Listings and Sold Properties, and its See All card opens `/homes/?a=<slug>` with the current filters. Sold cards show the primary photo only, close price, sold month, address, and beds/baths/sqft, and a link that keeps `?agent=<slug>` so inquiries stay with that agent. The section stays hidden when the agent has no DRE or no closed sales. Listing and contact inquiries post to the Worker `/lead` route, then fall back to the existing Google Form only if that request fails.

Worker deploy steps are in `idx-worker/README.md`. The Rule 19.2.18 checklist is in `idx-worker/CRMLS-PRELAUNCH.md`. Do not merge IDX to production until Enrique approves.

## Lead forms

Each gold button opens the matching full-page form in a new tab:

- Buy: https://app.enesmarealty.com/leadforms/buy.html
- Sell: https://app.enesmarealty.com/leadforms/sell.html
- Refinance: https://app.enesmarealty.com/leadforms/refinance.html
- Join: https://app.enesmarealty.com/leadforms/join.html
- Contact: https://app.enesmarealty.com/leadforms/contact.html

`https://app.enesmarealty.com/leadforms/refer.html` is live. This consumer site has no Refer page, so it is not linked.

The Join page embeds the agent earnings calculator in `#join-calculator` (`css/join-calculator.css?v=2`, `js/join-calculator.js?v=6`). Terms are an up to 95/5 split (up to 95% to the agent, negotiable), a $10,000 annual cap that resets on the anniversary date, a $200 compliance fee per deal, and no monthly, franchise, desk, tech, or post-cap fees. ENESMA Your Split is editable, defaults to 95, and is limited to 0–100. Default estimates use the 95% split. ENESMA take-home is commission minus the broker split until the cap, minus the $200 compliance fee per transaction.

## DNS (GoDaddy — registrar stays GoDaddy)

| Host | Type | Points to |
| --- | --- | --- |
| `www` | CNAME | `enesma7.github.io` |
| `agent` | CNAME | `enesma7.github.io` (unchanged; Hub) |

Do not move the registrar. Do not edit the `agent` record when flipping `www`.

## After a marketing push

1. Confirm GitHub Pages Settings → Custom domain = `www.enesmarealty.com` and Enforce HTTPS once the cert is ready.
2. Remove `www.enesmarealty.com` from the old Google Site custom domains so Sites stops claiming it.
