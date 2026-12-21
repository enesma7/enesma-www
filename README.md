# ENESMA Realty consumer site (`www.enesmarealty.com`)

GitHub Pages site for the **public consumer** website. Mars · Marketing Manager owns layout, branding, agent pages, lead CTAs, and content in this repo.

The Agent Hub is a separate product. It stays in [`enesma-agent-hub`](https://github.com/enesma7/enesma-agent-hub) at [https://agent.enesmarealty.com/](https://agent.enesmarealty.com/). Do not copy Hub tools, Marketing Templates, Training, Compliance, Office Hubs, or calculators into this repo.

- **Custom domain:** `www.enesmarealty.com` (`CNAME` at the repo root)
- **Pages source:** `main` branch, site root (`/`)
- **Preview:** [https://enesma7.github.io/enesma-www/](https://enesma7.github.io/enesma-www/)
- **Stack:** static HTML, CSS, and JS. No build step. `site.css` is cache-busted with `?v=17`. `site.js` is `?v=15`. `agents.js` is `?v=17`. IDX assets use `css/idx.css?v=12`.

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
| `/agents/profile/?a=<slug>` | Agent website with embedded CRMLS search. `?agent=<slug>` is accepted as an alias |
| `/agents/enrique-esparza/` | Broker website. Hydrates from the feed. Direct line (909) 212-2994 |
| `/join/` | Join the team. The earnings calculator sits under the copy, with Join Today above and below |
| `/contact/` | Office line (909) 566-0505 and enrique@enesmabroker.com |

Shared header and footer live in `js/site.js`. The header is a fixed black bar that stays at the top of the viewport. Agents opens a menu of the people in `js/agents.js`. Office email on the brokerage footer and Contact page is `enrique@enesmabroker.com`. Office phone `(909) 566-0505` is the footer, the Contact page, and the no-JavaScript office line. Enrique’s personal number `(909) 212-2994` is only on his agent tile and profile. Other agents’ numbers stay on their own tile and profile. Footer carries the Equal Housing mark. Brokerage DRE is not shown in site copy. IDX search lives on `/` and `/homes/`. Live CRMLS data comes from `https://enesma-idx.enesma.workers.dev`. Sample listings load only if that Worker is unreachable.

## Adding an agent

Add the agent in the Agent Hub. The public roster, the Agents menu, and every profile render from that feed. A static folder is optional: copy `agents/enrique-esparza/index.html` to `agents/<slug>/index.html`, set `data-agent` to that slug, update the title, and add the slug to `staticSlugs` in `data/roster-feed.json`. Do not invent a bio. `data/roster.json` is only the emergency fallback when the feed cannot be used.

## Roster feed

`data/roster-feed.json` points `feedUrl` at the shared public roster (`publicAgents`, shape `{ok, data:{version, agents}}`). The browser GETs that URL and follows redirects. If the GET fails because of CORS, it POSTs `{"action":"publicAgents"}` as `text/plain;charset=utf-8`. A successful list is kept in `localStorage` for 24 hours and used at once on the next visit. The header and footer paint immediately and never wait on the feed. When a saved feed copy exists and is over two minutes old, the live feed is fetched in the background and swapped in when it returns. On a first visit there is no saved copy, so the roster waits for the feed instead of painting `data/roster.json` first.

The site uses `data/roster.json` only when the feed is not configured, fails, times out after about six seconds, returns `ok: false`, or returns no agents. A slug that is missing from a successful feed shows “Agent Not Found” and a link back to the roster. It does not keep the old profile. Static folders such as `/agents/enrique-esparza/` fill from the feed the same way as `/agents/profile/?a=<slug>`.

Mapped fields are photo, name, title, phone, email, website, DRE, languages, links, and bio. `photoUrl` is used as given, including Drive and googleusercontent URLs, with `?v=<updatedAt>` (or `&v=`) added so a new photo is not stuck in cache. The feed’s plain-text `bio` is escaped and split into paragraphs. `id` is never shown.

Each slug in `badges` is a separate overlay at the bottom right of the profile photo and of each roster card. The art is loaded from `https://agent.enesmarealty.com/assets/badges/<slug>-badge-anim-256.webp` (PNG fallback), so a new badge does not need a change in this repo. The first badge sits on the corner and further badges grow left in a row. A badge is hidden if its image fails to load.

`staticSlugs` are folders that already exist under `agents/`. Every other tile links to `/agents/profile/?a=<slug>`. A missing `/agents/<slug>/` address is also handled by `404.html`, which renders the same profile from the feed.

## IDX preview and live CRMLS

The public pages read live CRMLS listings from `https://enesma-idx.enesma.workers.dev`. If that Worker is unreachable, the site falls back to the sample listings in `data/idx-demo.json`. Featured Listings stay limited to the ENESMA office and show only Active and Coming Soon homes in a horizontal slider, with View All Listings under the slider. Search on `/`, `/homes/`, and every agent website uses a square icon search button and a Filters dropdown, and defaults to Coming Soon and Active; Pending, Active Under Contract, and Sold appear only when chosen in Filters. Listing cards and listing detail pages show one unbolded credit line: `Listing courtesy of <Agent Name> | <Brokerage Name>`. If only the agent or only the brokerage is present, the line uses that name with no dangling pipe. In-house ENESMA listings omit the brokerage. Sold Properties cards stay free of credits and DRE numbers. Brokerage DRE `02452262` is never shown. One CRMLS disclosure, with source language and a last-updated time, sits at the bottom of every IDX page, directly above the footer. Each agent page is a full website with embedded IDX search, a My Listings slider, a Featured Homes slider of matching California listings, a Sold Properties slider of that agent's closed sales from highest close price to lowest, a direct contact form, and persistent `?agent=<slug>` attribution. Featured Homes uses the same compact horizontal cards as My Listings and Sold Properties, and its See All card opens `/homes/?a=<slug>` with the current filters. Sold cards show the primary photo only, close price, sold month, address, and beds/baths/sqft, and a link that keeps `?agent=<slug>` so inquiries stay with that agent. The section stays hidden when the agent has no DRE or no closed sales. Listing and contact inquiries post to the Worker `/lead` route, then fall back to the existing Google Form only if that request fails.

Worker deploy steps are in `idx-worker/README.md`. The Rule 19.2.18 checklist is in `idx-worker/CRMLS-PRELAUNCH.md`. Do not merge IDX to production until Enrique approves.

## Lead forms

Each gold button opens the matching full-page form in a new tab:

- Buy: https://app.enesmarealty.com/leadforms/buy.html
- Sell: https://app.enesmarealty.com/leadforms/sell.html
- Refinance: https://app.enesmarealty.com/leadforms/refinance.html
- Join: https://app.enesmarealty.com/leadforms/join.html
- Contact: https://app.enesmarealty.com/leadforms/contact.html

`https://app.enesmarealty.com/leadforms/refer.html` is live. This consumer site has no Refer page, so it is not linked.

The Join page embeds the agent earnings calculator in `#join-calculator` (`css/join-calculator.css?v=1`, `js/join-calculator.js?v=1`). Terms are an 80% split, a $10,000 annual cap, a $200 admin fee per deal, and no monthly fee.

## DNS (GoDaddy — registrar stays GoDaddy)

| Host | Type | Points to |
| --- | --- | --- |
| `www` | CNAME | `enesma7.github.io` |
| `agent` | CNAME | `enesma7.github.io` (unchanged; Hub) |

Do not move the registrar. Do not edit the `agent` record when flipping `www`.

## After a marketing push

1. Confirm GitHub Pages Settings → Custom domain = `www.enesmarealty.com` and Enforce HTTPS once the cert is ready.
2. Remove `www.enesmarealty.com` from the old Google Site custom domains so Sites stops claiming it.
