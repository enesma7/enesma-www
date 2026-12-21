# ENESMA IDX Worker

Cloudflare Worker that proxies the approved CRMLS PropCast RESO Web API for `www.enesmarealty.com`. The static site never sees PropCast secrets.

The website reads live CRMLS data from `https://enesma-idx.enesma.workers.dev`. Sample listings in `data/idx-demo.json` load only if that Worker is unreachable.

## Live PropCast endpoint

- Base: `https://api.marketplace.recore.net/api/v2/OData/crmls/Property`
- Auth: `access_token` query parameter from `PROPCAST_SERVER_TOKEN`
- Public searches always include `InternetEntireListingDisplayYN eq true`
- Public searches with no property-type filter also require `ListPrice gt 0` and Residential, Residential Income, or Land
- Successful JSON responses send `Cache-Control: public, max-age=180`
- `$select` is omitted so unverified field names cannot cause HTTP 400
- Featured Listings filter: `CRMLS_ListOfficeStateLicense eq '02452262'` (also `ListOfficeMlsId eq 'IGEN01'`)
- Featured sort: `OnMarketTimestamp desc,ModificationTimestamp desc`

## Cost

Workers Free + the public site on GitHub Pages. Map tiles are OpenStreetMap. No Google Maps billing.

## Secrets and vars

Read only from Worker bindings:

| Name | Where | Purpose |
| --- | --- | --- |
| `PROPCAST_SERVER_TOKEN` | secret | PropCast server token |
| `PROPCAST_CLIENT_ID` | secret | Optional, unused unless a later OAuth path is enabled |
| `PROPCAST_CLIENT_SECRET` | secret | Optional, unused unless a later OAuth path is enabled |
| `PROPCAST_API_BASE` | var | Default `https://api.marketplace.recore.net/api/v2/OData` |
| `PROPCAST_DATASET` | var | Default `crmls` |
| `OFFICE_DRE` | var | Backend office filter only (`02452262`). Never returned in listing JSON. |
| `OFFICE_MLSID` | var | `IGEN01` |

## Deploy

```bash
cd idx-worker
npx wrangler login
npx wrangler secret put PROPCAST_SERVER_TOKEN
npx wrangler deploy
```

Then set `idxApiBase` in `js/idx-config.js` to the Worker origin, for example `https://enesma-idx.<account>.workers.dev`, and ship that config change.

## PropCast allowlist

In the PropCast dashboard for the `crmls` application:

1. Add referrer domains: `www.enesmarealty.com`, `enesmarealty.com`, and the GitHub Pages preview host if used.
2. Prefer referrer allowlisting. Keep the server token only on the Worker.
3. Confirm the application feed type is IDX (IDX Plus if sold listings should appear).

## Endpoints

- `GET /health`
- `GET /featured` — ENESMA office listings, newest first, including Under Contract / Pending / Closed when needed
- `GET /search?q=&minPrice=&maxPrice=&beds=&baths=&type=&status=&sort=` — with no `status`, results are Coming Soon and Active only. Pass `Coming Soon`, `Active`, `Under Contract`, `Pending`, or `Sold` to open those statuses.
- `GET /listing?mls=`
- `GET /agent-sold?dre=&limit=12&page=1` — closed sales for one agent DRE, highest close price first. Includes listing-side and buyer-side representation when CRMLS exposes BuyerAgentStateLicense. Closed cards return the primary photo only.

CORS allows `https://www.enesmarealty.com`, `https://enesmarealty.com`, GitHub Pages, and `http://localhost:*` / `http://127.0.0.1:*`. Confidential remarks, showing instructions, compensation fields, and the office DRE are stripped before JSON is returned. Seller opt-out flags are honored. Street address is built from `StreetNumberNumeric` (fallback `StreetNumber`) plus street parts.

## Flip from preview to live

1. Deploy this Worker with the PropCast token.
2. Set `idxApiBase` in `js/idx-config.js`.
3. Confirm Featured Listings, `/homes/`, and a listing detail page show live CRMLS attribution and a current last-updated time.
4. Complete `CRMLS-PRELAUNCH.md` before public launch. Enrique approves the merge.
