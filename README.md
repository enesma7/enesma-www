# ENESMA Realty consumer site (`www.enesmarealty.com`)

GitHub Pages site for the **public consumer** website. Mars · Marketing Manager owns layout, branding, agent pages, lead CTAs, and content in this repo.

The Agent Hub is a separate product. It stays in [`enesma-agent-hub`](https://github.com/enesma7/enesma-agent-hub) at [https://agent.enesmarealty.com/](https://agent.enesmarealty.com/). Do not copy Hub tools, Marketing Templates, Training, Compliance, Office Hubs, or calculators into this repo.

- **Custom domain:** `www.enesmarealty.com` (`CNAME` at the repo root)
- **Pages source:** `main` branch, site root (`/`)
- **Preview:** [https://enesma7.github.io/enesma-www/](https://enesma7.github.io/enesma-www/)
- **Stack:** static HTML, CSS, and JS. No build step. `site.css` is cache-busted with `?v=13`. `site.js` is `?v=14`. `agents.js` is `?v=8`. Tile and agent images are served as WebP (`-560/-840/-1120` widths for tiles) inside `<picture>` with the original JPG/PNG as fallback, and carry `?v=1`. `sw.js` (registered from `js/site.js` after load) caches pages network-first, images/CSS/JS cache-first or stale-while-revalidate; it never touches video, Range or cross-origin requests. Bump `VERSION` in `sw.js` and the `?v=` numbers when an asset changes.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Home. Video hero (Hub SoCal clip loop) and six photo tiles: Buy, Sell, Refinance, Join, Agents, Contact |
| `/buy/` | Buyer inquiry. One full-page form button |
| `/sell/` | Seller inquiry |
| `/refinance/` | Refinance inquiry |
| `/agents/` | Live roster from the public feed, with `data/roster.json` as the fallback |
| `/agents/profile/?a=<slug>` | Profile for an agent who does not have a static folder yet |
| `/agents/enrique-esparza/` | Broker page. Hydrates from the feed. Direct line (909) 212-2994 |
| `/join/` | Join the team. The earnings calculator sits under the copy, with Join Today above and below |
| `/contact/` | Office line (909) 566-0505 and enrique@enesmabroker.com |

Shared header and footer live in `js/site.js`. The header is a sticky black bar. Agents opens a menu of the people in `js/agents.js`. Office email on the brokerage footer and Contact page is `enrique@enesmabroker.com`. Office phone `(909) 566-0505` is the footer, the Contact page, and the no-JavaScript office line. Enrique’s personal number `(909) 212-2994` is only on his agent tile and profile. Other agents’ numbers stay on their own tile and profile. Footer carries DRE# 01926362 and the Equal Housing mark. There is no MLS or IDX search.

## Adding an agent

Profiles share one template. Append one object to the `agents` array in `data/roster.json` (photo, name, contact, `languages`, socials, Zillow bio). Then copy `agents/enrique-esparza/index.html` to `agents/<slug>/index.html`, set `data-agent` to that slug, and update the title. The roster, the language filter, and the Agents menu pick up the new entry. Do not invent a bio.

## Roster feed

`data/roster-feed.json` points `feedUrl` at the shared public roster. The browser GETs that URL and follows redirects. If the GET fails because of CORS, it POSTs `{"action":"publicAgents"}` as `text/plain;charset=utf-8`. A successful list is kept in `localStorage` for 24 hours and used at once on the next visit. The page never waits on the feed: the header and footer paint immediately, the Agents menu and roster use the saved copy (or `data/roster.json` on a first visit), and the live feed is fetched in the background (when the saved copy is over two minutes old) and swapped in when it returns.

The site uses `data/roster.json` when the feed fails, times out after about six seconds, returns `ok: false`, or returns no agents. A slug that is missing from a successful feed shows “Agent Not Found” and a link back to the roster. It does not keep the old profile.

`staticSlugs` are folders that already exist under `agents/`. Every other tile links to `/agents/profile/?a=<slug>`. A missing `/agents/<slug>/` address is also handled by `404.html`, which renders the same profile from the feed. The feed’s plain-text `bio` is escaped and split into paragraphs. `id` is never shown.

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
