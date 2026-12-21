# CRMLS Rule 19.2.18 pre-launch notification checklist

Draft for Enrique's review. Nothing in this file is submitted to CRMLS until he approves.

Rule 19.2.18 requires notice to CRMLS **before** displaying other brokers' listings, and CRMLS must be able to reach the site for compliance monitoring.

## Before notice

- [ ] CRMLS IDX (or IDX Plus) license for `www.enesmarealty.com` is approved.
- [ ] PropCast / Bridge `crmls` application is approved and the Worker is deployed with secrets.
- [ ] `idxApiBase` points at the live Worker (preview sample listings are off).
- [ ] Featured Listings show only ENESMA office listings, newest first.
- [ ] Every listing card and detail page shows **Listing Agent** and **Listing Office** next to price/photo. No "Courtesy of" wording.
- [ ] Listing Agent DRE appears where the agent is named. Brokerage DRE `02452262` is not used as marketing copy on cards.
- [ ] Source line is visible: "Information deemed reliable but not guaranteed. Data provided by CRMLS." plus last-updated time.
- [ ] Personal, non-commercial use notice is visible (Rule 19.2.7).
- [ ] Seller opt-outs (`InternetEntireListingDisplayYN`, `InternetAddressDisplayYN`) are honored.
- [ ] Agent-only remarks, showing instructions, and compensation fields are absent.
- [ ] Closed listings show the primary photo only.
- [ ] Tour / inquiry CTAs name the ENESMA agent who will respond and state when that person is not the listing agent.
- [ ] Accuracy comments go to `enrique@enesmabroker.com` (Rule 19.2.16).
- [ ] Site identifies ENESMA Realty as the advertising broker (Rule 19.2.13).
- [ ] Refresh is more frequent than every 7 days (Rule 19.2.6). Worker queries live/cached PropCast on request.

## Draft notice (do not send until Enrique approves)

To: Licensing / IDX compliance contact at CRMLS  
From: Enrique Esparza, Broker, ENESMA Realty  
Site: https://www.enesmarealty.com/homes/  
Also: agent profile pages under https://www.enesmarealty.com/agents/

ENESMA Realty will display CRMLS IDX listings on the URLs above. CRMLS may monitor those pages for Rules 19.2 compliance. Contact: enrique@enesmabroker.com.

## After launch

- [ ] Watch last-updated time daily.
- [ ] Cure any CRMLS audit notice within 10 calendar days (Rule 19.2.17).
- [ ] If an agent later uses a separate domain, file a broker-signed IDX request for that URL before IDX is shown there.
