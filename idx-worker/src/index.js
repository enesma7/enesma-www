const DEFAULT_API_BASE = "https://api.marketplace.recore.net/api/v2/OData";
const DEFAULT_DATASET = "crmls";
const DEFAULT_OFFICE_DRE = "02452262";
const DEFAULT_OFFICE_MLSID = "IGEN01";

const BLOCKED = [
  "PrivateRemarks", "ShowingInstructions", "BuyerAgencyCompensation",
  "BuyerAgencyCompensationType", "CompensationRemarks", "LockBoxType",
  "LockBoxSerialNumber", "OccupantName", "OccupantPhone", "OwnerName",
  "OwnerPhone", "TaxAnnualAmount", "CRMLS_ListOfficeStateLicense"
];

function corsHeaders(origin) {
  let allow = false;
  if (origin) {
    try {
      const url = new URL(origin);
      const host = url.hostname;
      allow =
        origin === "https://www.enesmarealty.com" ||
        origin === "https://enesmarealty.com" ||
        /\.github\.io$/.test(host) ||
        ((url.protocol === "http:" || url.protocol === "https:") && (host === "localhost" || host === "127.0.0.1"));
    } catch (e) { allow = false; }
  }
  return {
    "Access-Control-Allow-Origin": allow ? origin : "https://www.enesmarealty.com",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, origin, status) {
  const code = status || 200;
  const headers = { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) };
  if (code === 200) headers["Cache-Control"] = "public, max-age=180";
  return new Response(JSON.stringify(data), { status: code, headers });
}

function yn(value, fallback) {
  if (value === false || value === "false" || value === 0 || value === "0") return false;
  if (value === true || value === "true" || value === 1 || value === "1") return true;
  return fallback;
}

function streetAddress(raw) {
  const number = raw.StreetNumberNumeric != null && raw.StreetNumberNumeric !== ""
    ? raw.StreetNumberNumeric
    : raw.StreetNumber;
  const unit = raw.UnitNumber ? "#" + raw.UnitNumber : "";
  return [number, raw.StreetDirPrefix, raw.StreetName, raw.StreetSuffix, raw.StreetDirSuffix, unit]
    .map((part) => String(part == null ? "" : part).trim())
    .filter(Boolean)
    .join(" ");
}

function photosFrom(raw) {
  const media = Array.isArray(raw.Media) ? raw.Media : [];
  const urls = media
    .slice()
    .sort((a, b) => (Number(a.Order) || 0) - (Number(b.Order) || 0))
    .map((m) => m && (m.MediaURL || m.mediaURL))
    .filter(Boolean);
  const status = String(raw.StandardStatus || raw.MlsStatus || "").toLowerCase();
  if (status.includes("closed") || status.includes("sold")) return urls.slice(0, 1);
  return urls;
}

function sanitize(raw) {
  if (!raw || yn(raw.InternetEntireListingDisplayYN, true) === false) return null;
  BLOCKED.forEach((key) => { delete raw[key]; });
  const addressOk = yn(raw.InternetAddressDisplayYN, true);
  const street = addressOk ? streetAddress(raw) : "";
  return {
    listingKey: raw.ListingKey || "",
    listingId: raw.ListingId || raw.ListingKey || "",
    listPrice: raw.ListPrice,
    closePrice: raw.ClosePrice,
    standardStatus: raw.StandardStatus || "",
    mlsStatus: raw.MlsStatus || raw.StandardStatus || "",
    propertyType: raw.PropertyType || "",
    propertySubType: raw.PropertySubType || "",
    bedroomsTotal: raw.BedroomsTotal,
    bathroomsTotalInteger: raw.BathroomsTotalInteger,
    bathroomsTotalDecimal: raw.BathroomsTotalDecimal,
    livingArea: raw.LivingArea,
    lotSizeSquareFeet: raw.LotSizeSquareFeet,
    lotSizeAcres: raw.LotSizeAcres,
    yearBuilt: raw.YearBuilt,
    daysOnMarket: raw.DaysOnMarket,
    city: raw.City || "",
    countyOrParish: raw.CountyOrParish || "",
    postalCode: raw.PostalCode || "",
    stateOrProvince: raw.StateOrProvince || "CA",
    unparsedAddress: street,
    streetAddress: street,
    latitude: raw.Latitude,
    longitude: raw.Longitude,
    publicRemarks: raw.PublicRemarks || "",
    photos: photosFrom(raw),
    listAgentFullName: raw.ListAgentFullName || "",
    listAgentStateLicense: raw.ListAgentStateLicense || "",
    listOfficeName: raw.ListOfficeName || "",
    listOfficeMlsId: raw.ListOfficeMlsId || "",
    internetEntireListingDisplayYN: true,
    internetAddressDisplayYN: addressOk,
    listingContractDate: raw.ListingContractDate || "",
    onMarketDate: raw.OnMarketDate || "",
    onMarketTimestamp: raw.OnMarketTimestamp || "",
    modificationTimestamp: raw.ModificationTimestamp || ""
  };
}

function odataEscape(value) {
  return String(value || "").replace(/'/g, "''");
}

function officeFilter(env) {
  const dre = env.OFFICE_DRE || DEFAULT_OFFICE_DRE;
  const mlsId = env.OFFICE_MLSID || DEFAULT_OFFICE_MLSID;
  return "(CRMLS_ListOfficeStateLicense eq '" + odataEscape(dre) + "' or ListOfficeMlsId eq '" + odataEscape(mlsId) + "')";
}

function buildFilter(url, env, officeOnly) {
  const parts = ["InternetEntireListingDisplayYN eq true"];
  const q = (url.searchParams.get("q") || url.searchParams.get("city") || url.searchParams.get("mls") || "").trim();
  const minPrice = url.searchParams.get("minPrice");
  const maxPrice = url.searchParams.get("maxPrice");
  const beds = url.searchParams.get("beds");
  const baths = url.searchParams.get("baths");
  const type = url.searchParams.get("type");
  const status = (url.searchParams.get("status") || "").trim();
  if (officeOnly) {
    const dres = featuredDres(url);
    if (dres.length) {
      const agentClauses = [];
      dres.forEach((d) => {
        const variants = dreVariants(d);
        agentClauses.push(licenseMatch("ListAgentStateLicense", variants));
        agentClauses.push(licenseMatch("CoListAgentStateLicense", variants));
      });
      // ENESMA office listings OR any listing/co-listing by an ENESMA agent,
      // even when CRMLS still shows the listing under another brokerage office.
      parts.push("(" + officeFilter(env) + " or " + agentClauses.join(" or ") + ")");
    } else {
      parts.push(officeFilter(env));
    }
  }
  if (q) {
    const e = odataEscape(q);
    parts.push("(contains(City,'" + e + "') or contains(StreetName,'" + e + "') or PostalCode eq '" + e + "' or ListingId eq '" + e + "' or ListingKey eq '" + e + "')");
  }
  if (minPrice) parts.push("ListPrice ge " + Number(minPrice));
  if (maxPrice) parts.push("ListPrice le " + Number(maxPrice));
  if (beds) parts.push("BedroomsTotal ge " + Number(beds));
  if (baths) parts.push("BathroomsTotalInteger ge " + Number(baths));
  if (type) parts.push("contains(PropertySubType,'" + odataEscape(type) + "')");
  else if (!officeOnly) {
    parts.push("ListPrice gt 0");
    parts.push("(PropertyType eq 'Residential' or PropertyType eq 'Residential Income' or PropertyType eq 'Land')");
  }
  if (status) {
    if (/coming soon/i.test(status)) parts.push("StandardStatus eq 'Coming Soon'");
    else if (/under contract|pending/i.test(status)) parts.push("(StandardStatus eq 'Active Under Contract' or StandardStatus eq 'Pending')");
    else if (/sold|closed/i.test(status)) parts.push("StandardStatus eq 'Closed'");
    else if (/active/i.test(status)) parts.push("StandardStatus eq 'Active'");
  } else {
    // Featured (office) feed: never let Closed listings take featured slots.
    parts.push(AVAILABLE_STATUSES);
  }
  return parts.join(" and ");
}

async function token(env) {
  if (env.PROPCAST_SERVER_TOKEN) return env.PROPCAST_SERVER_TOKEN;
  throw new Error("missing-credentials");
}

async function propcast(env, resourcePath) {
  const base = String(env.PROPCAST_API_BASE || DEFAULT_API_BASE).replace(/\/+$/, "");
  const dataset = env.PROPCAST_DATASET || DEFAULT_DATASET;
  const access = await token(env);
  const join = resourcePath.includes("?") ? "&" : "?";
  const url = base + "/" + dataset + resourcePath + join + "access_token=" + encodeURIComponent(access);
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("upstream-" + res.status);
  return res.json();
}

function orderby(url, officeOnly) {
  const sort = url.searchParams.get("sort") || "newest";
  if (!officeOnly && sort === "price-asc") return "ListPrice asc";
  if (!officeOnly && sort === "price-desc") return "ListPrice desc";
  return "OnMarketTimestamp desc,ModificationTimestamp desc";
}

function featuredDres(url) {
  const raw = String(url.searchParams.get("dres") || "");
  const out = [];
  raw.split(",").map((v) => v.trim()).forEach((v) => {
    if (!/^\d{6,10}$/.test(v)) return;
    if (v.replace(/\D/g, "") === ("02452262")) return; // never query by the brokerage DRE
    if (!out.includes(v)) out.push(v);
  });
  return out.slice(0, 25);
}

const AVAILABLE_STATUSES = "(StandardStatus eq 'Active' or StandardStatus eq 'Coming Soon' or StandardStatus eq 'Active Under Contract' or StandardStatus eq 'Pending')";

function statusRank(listing) {
  const raw = String((listing && (listing.standardStatus || listing.mlsStatus)) || "").toLowerCase();
  if (raw.includes("coming")) return 0;
  if (raw.includes("under contract")) return 2;
  if (raw.includes("pending")) return 3;
  if (raw.includes("closed") || raw.includes("sold")) return 4;
  return 1; // Active
}
function listingStamp(listing) {
  return Date.parse(listing.onMarketTimestamp || listing.listingContractDate || listing.modificationTimestamp || "") || 0;
}
function sortAvailable(listings) {
  return listings.slice().sort((a, b) => (statusRank(a) - statusRank(b)) || (listingStamp(b) - listingStamp(a)));
}
function isAvailable(listing) {
  return statusRank(listing) <= 3;
}

async function search(url, env, officeOnly) {
  const top = officeOnly ? 40 : 40;
  const skip = Math.max(0, Number(url.searchParams.get("skip") || 0) || 0);
  const filter = buildFilter(url, env, officeOnly);
  const path = "/Property?$top=" + top +
    "&$skip=" + skip +
    "&$count=true" +
    "&$orderby=" + encodeURIComponent(orderby(url, officeOnly)) +
    "&$filter=" + encodeURIComponent(filter);
  const data = await propcast(env, path);
  let listings = (data.value || []).map(sanitize).filter(Boolean);
  const stamps = listings.map((l) => l.modificationTimestamp || l.onMarketTimestamp).filter(Boolean).sort();
  let count = data["@odata.count"] != null ? data["@odata.count"] : listings.length;
  if (officeOnly) {
    if (!(url.searchParams.get("status") || "").trim()) listings = listings.filter(isAvailable);
    listings = sortAvailable(listings).slice(0, 24);
    count = listings.length;
  }
  return {
    mode: "live",
    lastUpdated: stamps[stamps.length - 1] || new Date().toISOString(),
    count,
    listings
  };
}

async function listing(url, env) {
  const mls = (url.searchParams.get("mls") || "").trim();
  if (!mls) return { mode: "live", listing: null };
  const filter = "(ListingId eq '" + odataEscape(mls) + "' or ListingKey eq '" + odataEscape(mls) + "') and InternetEntireListingDisplayYN eq true";
  const path = "/Property?$top=1&$filter=" + encodeURIComponent(filter);
  const data = await propcast(env, path);
  const item = sanitize((data.value || [])[0]);
  return {
    mode: "live",
    lastUpdated: (item && item.modificationTimestamp) || new Date().toISOString(),
    listing: item
  };
}


/* ===================== IDX lead intake -> Transaction Center CRM ===================== */
const DEFAULT_TC_URL = "https://script.google.com/macros/s/AKfycbzYtmzYv74D0yi0sVy-_JaLDYlNLSU795sqhREsqbGYYU1BEDR5KDAB7Du9Mm0Gp4ba/exec";

function leadJson(data, origin, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...corsHeaders(origin) }
  });
}
function originAllowed(origin) {
  if (!origin) return false;
  try {
    const u = new URL(origin);
    return origin === "https://www.enesmarealty.com" || origin === "https://enesmarealty.com" ||
      /\.github\.io$/.test(u.hostname) || u.hostname === "localhost" || u.hostname === "127.0.0.1";
  } catch (e) { return false; }
}
function b64url(buf) {
  let s = "";
  new Uint8Array(buf).forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function hmacB64u(secret, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg)));
}
async function tcPost(env, body) {
  const url = env.TC_API_URL || DEFAULT_TC_URL;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(body),
    redirect: "follow"
  });
  const text = await res.text();
  try { return JSON.parse(text); } catch (e) { throw new Error("tc-bad-response-" + res.status); }
}
async function tcSigned(env, action, payloadObj) {
  if (!env.IDX_LEAD_SECRET) throw new Error("missing-lead-secret");
  const ts = String(Date.now());
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const payload = payloadObj === undefined ? "" : JSON.stringify(payloadObj);
  const sig = await hmacB64u(env.IDX_LEAD_SECRET, action + "|" + ts + "|" + nonce + "|" + payload);
  return tcPost(env, { action, ts, nonce, payload, sig });
}
const clip = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f<>]/g, " ").trim().slice(0, n);
function digits10(p) {
  let d = String(p || "").replace(/\D/g, "");
  if (d.length === 11 && d[0] === "1") d = d.slice(1);
  return d.length === 10 ? d : "";
}

async function lead(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (!originAllowed(origin)) return leadJson({ ok: false, error: "origin" }, origin, 403);
  let b;
  try { b = await request.json(); } catch (e) { return leadJson({ ok: false, error: "bad-json" }, origin, 400); }
  if (!b || typeof b !== "object") return leadJson({ ok: false, error: "bad-json" }, origin, 400);
  if (clip(b.website, 50) || clip(b.company_url, 50)) return leadJson({ ok: true, received: true }, origin); // honeypot

  const agentSlug = clip(b.agentSlug || b.agent, 80).toLowerCase();
  const agentId = clip(b.agentId, 40);
  if (!agentSlug && !agentId && b.office !== true) return leadJson({ ok: false, error: "agent-required" }, origin, 400);

  const kindRaw = clip(b.type || b.inquiryType || b.kind || b.action, 40).toLowerCase().replace(/_/g, "");
  const favorite = kindRaw === "listingfavorite";
  const removeFavorite = kindRaw === "removelistingfavorite";
  const buyerId = clip(b.buyerId || b.buyer, 80);
  const alertId = clip(b.alertId || b.alert, 80);
  const alertToken = clip(b.token, 120);
  const name = clip(b.name || b.leadName, 100) || ((favorite || removeFavorite) ? "Listing Favorite" : "");
  const firstName = clip(b.firstName, 50), lastName = clip(b.lastName, 50);
  if (!name && !firstName && !lastName) return leadJson({ ok: false, error: "name-required" }, origin, 400);
  const phoneIn = b.phone || b.leadPhone;
  const phone = digits10(phoneIn);
  if (phoneIn && !phone) return leadJson({ ok: false, error: "phone-invalid" }, origin, 400);
  const email = clip(b.email || b.leadEmail, 120).toLowerCase();
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return leadJson({ ok: false, error: "email-invalid" }, origin, 400);
  if (!phone && !email && !((favorite || removeFavorite) && (buyerId || alertId || removeFavorite))) return leadJson({ ok: false, error: "contact-required" }, origin, 400);
  // Accept explicit consent, or an omitted consent (the live agent-site form requires the
  // consent checkbox before it submits). Reject only an explicit consent: false.
  if (b.consent === false || b.consent === "false") {
    return leadJson({ ok: false, error: "consent-required" }, origin, 400);
  }

  const L = b.listing && typeof b.listing === "object" ? b.listing
    : (b.property && typeof b.property === "object" ? b.property : {});
  const kindMap = { tour_request: "tour", property_question: "question", agent_contact: "contact", listing_favorite: "listing_favorite", remove_listing_favorite: "remove_listing_favorite", removelistingfavorite: "remove_listing_favorite" };
  const kindIn = clip(b.kind || b.type || b.inquiryType || b.action || "question", 40).toLowerCase();
  const kind = kindMap[kindIn] || kindMap[kindIn.replace(/_/g, "")] || kindIn;
  let message = clip(b.message, 2000);
  if (favorite || removeFavorite) {
    message = clip([
      removeFavorite ? "Remove Listing Favorite" : "Listing Favorite",
      buyerId ? "Buyer: " + buyerId : "",
      alertId ? "Alert: " + alertId : "",
      b.mlsId ? "MLS#: " + clip(b.mlsId, 30) : "",
      b.listingUrl ? clip(b.listingUrl, 300) : ""
    ].filter(Boolean).join("\n"), 2000);
  }
  const preferredTime = clip(b.preferredTime, 120);
  if (preferredTime) message = clip((message ? message + "\n" : "") + "Preferred time: " + preferredTime, 2200);
  const payload = {
    agentSlug, agentId,
    fallbackToOwner: b.office === true || agentSlug === "office",
    leadRef: clip(b.leadRef, 60) || crypto.randomUUID(),
    name, firstName, lastName, phone, email,
    kind: clip(kind, 40),
    intent: clip(b.intent || "buying", 30),
    message,
    preferredContact: clip(b.preferredContact, 40),
    pageUrl: clip(b.pageUrl || b.sourceUrl, 300),
    consent: true,
    notifyAgent: removeFavorite ? false : b.notifyAgent !== false,
    alertAgent: removeFavorite ? false : b.alertAgent !== false,
    buyerId: buyerId,
    alertId: alertId,
    token: alertToken,
    action: removeFavorite ? "removeListingFavorite" : (favorite ? "listingFavorite" : ""),
    listing: {
      mls: clip(L.mls || L.mlsId || b.mls || b.mlsId, 30),
      address: clip(b.address || [L.address, L.city && !String(L.address || "").includes(L.city) ? L.city : "", L.postalCode && !String(L.address || "").includes(L.postalCode) ? L.postalCode : ""].filter(Boolean).join(", "), 200),
      price: clip(b.price != null && b.price !== "" ? b.price : (L.price != null && L.price !== "" ? L.price : L.listPrice), 30),
      status: clip(L.status, 40),
      listAgent: clip(L.listAgent || L.listingAgent, 80),
      listAgentDre: clip(L.listAgentDre || L.listingAgentDre, 20),
      listOffice: clip(L.listOffice || L.listingOffice, 100)
    }
  };
  if ((favorite || removeFavorite) && alertToken && alertId) {
    try {
      const crm = await tcPost(env, {
        action: removeFavorite ? "removeListingFavorite" : "recordListingFavorite",
        alertId: alertId,
        buyerId: buyerId,
        mlsId: clip(b.mlsId || b.mls || (b.listing && b.listing.mls) || "", 30),
        token: alertToken,
        address: clip(b.address, 200),
        price: clip(b.price, 30),
        listingUrl: clip(b.listingUrl, 300)
      });
      if (crm && crm.ok !== false && !crm.error) {
        return leadJson({ ok: true, received: true, favorite: crm.favorite || null }, origin);
      }
      return leadJson({ ok: false, error: "favorite-rejected" }, origin, 400);
    } catch (e) {
      return leadJson({ ok: false, error: "crm-unavailable" }, origin, 502);
    }
  }
  let r;
  try { r = await tcSigned(env, "idxLead", payload); }
  catch (e) { return leadJson({ ok: false, error: "crm-unavailable" }, origin, 502); }
  if (r && r.ok && r.data && r.data.received) {
    return leadJson({ ok: true, received: true, created: !!r.data.created, matched: !!r.data.matched, agent: r.data.agentName || "" }, origin);
  }
  const code = (r && r.code) || "ERROR";
  if (code === "AGENT_NOT_FOUND") return leadJson({ ok: false, error: "agent-not-found" }, origin, 404);
  if (r && /unknown action/i.test(String(r.error || ""))) return leadJson({ ok: false, error: "crm-not-ready" }, origin, 503);
  if (code === "FIELDS" || code === "BAD_REQUEST") return leadJson({ ok: false, error: "invalid", detail: r.error }, origin, 400);
  if (code === "SETUP" || code === "FORBIDDEN") return leadJson({ ok: false, error: "crm-not-ready" }, origin, 503);
  return leadJson({ ok: false, error: "crm-unavailable" }, origin, 502);
}

/* ===================== Agent sold history (Closed listings by agent DRE) ===================== */
const BROKERAGE_DRE = "02452262";
function dreNorm(v) { return String(v == null ? "" : v).replace(/\D/g, "").replace(/^0+/, ""); }
function noBrokerageDre(v) {
  const s = String(v == null ? "" : v);
  return s.replace(/\D/g, "") === BROKERAGE_DRE ? "" : s;
}
function soldListing(raw, dre) {
  const base = sanitize(raw);
  if (!base) return null;
  const photos = (Array.isArray(base.photos) ? base.photos : []).slice(0, 1);
  const d = dreNorm(dre);
  const listSide = [raw.ListAgentStateLicense, raw.CoListAgentStateLicense].some((v) => d && dreNorm(v) === d);
  const buySide = [raw.BuyerAgentStateLicense, raw.CoBuyerAgentStateLicense].some((v) => d && dreNorm(v) === d);
  const agentRole = listSide && buySide ? "both" : listSide ? "seller" : buySide ? "buyer" : "";
  return {
    mlsId: base.listingId,
    listingKey: base.listingKey,
    status: "Closed",
    closePrice: raw.ClosePrice,
    closeDate: raw.CloseDate || "",
    listPrice: raw.ListPrice,
    address: base.streetAddress,
    city: base.city,
    state: base.stateOrProvince,
    postalCode: base.postalCode,
    beds: raw.BedroomsTotal,
    baths: raw.BathroomsTotalDecimal != null ? raw.BathroomsTotalDecimal : raw.BathroomsTotalInteger,
    sqft: raw.LivingArea,
    propertySubType: base.propertySubType,
    listingAgent: raw.ListAgentFullName || "",
    listingAgentDre: noBrokerageDre(raw.ListAgentStateLicense || ""),
    listingOffice: raw.ListOfficeName || "",
    agentRole,
    photos,
    photo: photos[0] || null
  };
}
async function agentSold(url, env, origin) {
  const dre = String(url.searchParams.get("dre") || "").trim();
  const headers = (status) => {
    const h = { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) };
    h["Cache-Control"] = status === 200 ? "public, max-age=600" : "no-store";
    return h;
  };
  if (!/^\d{6,10}$/.test(dre)) {
    return new Response(JSON.stringify({ ok: false, error: "invalid-dre" }), { status: 400, headers: headers(400) });
  }
  let limit = parseInt(url.searchParams.get("limit") || "12", 10);
  if (!Number.isFinite(limit)) limit = 12;
  limit = Math.min(50, Math.max(1, limit));
  let page = parseInt(url.searchParams.get("page") || "1", 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  page = Math.min(page, 1000);
  const e = odataEscape(dre);
  const filter = "StandardStatus eq 'Closed' and InternetEntireListingDisplayYN eq true and ClosePrice gt 0 and (" +
    "ListAgentStateLicense eq '" + e + "' or BuyerAgentStateLicense eq '" + e + "' or " +
    "CoListAgentStateLicense eq '" + e + "' or CoBuyerAgentStateLicense eq '" + e + "')";
  const path = "/Property?$top=" + limit +
    "&$skip=" + ((page - 1) * limit) +
    "&$count=true" +
    "&$orderby=" + encodeURIComponent("ClosePrice desc") +
    "&$filter=" + encodeURIComponent(filter);
  let data;
  try { data = await propcast(env, path); }
  catch (err) {
    return new Response(JSON.stringify({ ok: false, error: "unavailable" }), { status: 502, headers: headers(502) });
  }
  const listings = (data.value || [])
    .filter((raw) => String(raw.StandardStatus || "").toLowerCase() === "closed")
    .map((raw) => soldListing(raw, dre))
    .filter(Boolean)
    .sort((a, b) => (Number(b.closePrice) || 0) - (Number(a.closePrice) || 0));
  const total = data["@odata.count"] != null ? Number(data["@odata.count"]) : listings.length;
  return new Response(JSON.stringify({
    ok: true, dre, total, page, limit,
    hasMore: page * limit < total,
    updatedAt: new Date().toISOString(),
    listings
  }), { status: 200, headers: headers(200) });
}


/* ===================== Agent active listings (by listing / co-listing agent DRE) ===================== */
function dreVariants(dre) {
  const digits = String(dre || "").replace(/\D/g, "");
  const out = [];
  if (!digits) return out;
  out.push(digits);
  const stripped = digits.replace(/^0+/, "") || digits;
  if (!out.includes(stripped)) out.push(stripped);
  const padded = stripped.padStart(8, "0");
  if (!out.includes(padded)) out.push(padded);
  return out;
}
function licenseMatch(field, variants) {
  return "(" + variants.map((v) => field + " eq '" + odataEscape(v) + "'").join(" or ") + ")";
}
async function agentListings(url, env, origin) {
  const dre = String(url.searchParams.get("dre") || "").trim();
  if (!/^\d{6,10}$/.test(dre)) return json({ ok: false, error: "invalid-dre" }, origin, 400);
  const variants = dreVariants(dre);
  const agentMatch = "(" + ["ListAgentStateLicense", "CoListAgentStateLicense"]
    .map((f) => licenseMatch(f, variants)).join(" or ") + ")";
  // No PropertyType restriction: Residential, Manufactured In Park, Land, Lease, etc. all show.
  const filter = "InternetEntireListingDisplayYN eq true and " + AVAILABLE_STATUSES + " and " + agentMatch;
  const path = "/Property?$top=50&$count=true" +
    "&$orderby=" + encodeURIComponent("OnMarketTimestamp desc,ModificationTimestamp desc") +
    "&$filter=" + encodeURIComponent(filter);
  let data;
  try { data = await propcast(env, path); }
  catch (err) { return json({ ok: false, error: "unavailable" }, origin, 502); }
  const want = dreNorm(dre);
  const listings = sortAvailable((data.value || [])
    .filter((raw) => [raw.ListAgentStateLicense, raw.CoListAgentStateLicense].some((v) => want && dreNorm(v) === want))
    .map((raw) => {
      const item = sanitize(raw);
      if (!item) return null;
      item.coListAgentFullName = raw.CoListAgentFullName || "";
      item.coListAgentStateLicense = noBrokerageDre(raw.CoListAgentStateLicense || "");
      item.listAgentStateLicense = noBrokerageDre(item.listAgentStateLicense);
      return item;
    })
    .filter(Boolean)
    .filter(isAvailable));
  const stamps = listings.map((l) => l.modificationTimestamp || l.onMarketTimestamp).filter(Boolean).sort();
  return json({
    mode: "live",
    ok: true,
    dre,
    lastUpdated: stamps[stamps.length - 1] || new Date().toISOString(),
    count: listings.length,
    listings
  }, origin);
}

/* ===================== Agent production (rolling last 12 months, closed sales) =====================
   /agent-production?dres=01926362,02022136
   For each DRE: CRMLS Closed sales in the rolling last 12 months where the agent is the
   listing, co-listing, buyer or co-buyer agent. Leases (PropertyType containing "Lease")
   are excluded. Each deal counts once (ListingKey / ListingId) for volume and deals;
   sides counts a dual (both sides) deal as 2. Edge-cached for 6 hours. */
const PRODUCTION_TTL = 6 * 60 * 60;
const ROSTER_FEED = "https://script.google.com/macros/s/AKfycbzYtmzYv74D0yi0sVy-_JaLDYlNLSU795sqhREsqbGYYU1BEDR5KDAB7Du9Mm0Gp4ba/exec?action=publicAgents";
const ROSTER_TTL = 5 * 60;

async function publicRoster(origin) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = new Request("https://enesma-idx.enesma.workers.dev/roster", { method: "GET" });
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      const headers = new Headers(hit.headers);
      Object.entries(corsHeaders(origin)).forEach(([key, value]) => headers.set(key, value));
      headers.set("X-Cache", "HIT");
      return new Response(hit.body, { status: hit.status, headers });
    }
  }
  const upstream = await fetch(ROSTER_FEED, { redirect: "follow" });
  const body = await upstream.text();
  const ok = upstream.ok && body;
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": ok ? "public, max-age=" + ROSTER_TTL : "no-store",
    "X-Cache": "MISS",
    ...corsHeaders(origin)
  };
  const response = new Response(body || JSON.stringify({ ok: false }), { status: ok ? 200 : 502, headers });
  if (cache && ok) {
    try { await cache.put(cacheKey, response.clone()); } catch (e) {}
  }
  return response;
}
function productionWindowStart(now) {
  // Use the Pacific calendar date so the window matches the brokerage's day.
  const pt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const d = new Date(pt + "T00:00:00Z");
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}
function isLeaseRecord(raw) {
  return /lease/i.test(String(raw.PropertyType || "")) || /lease/i.test(String(raw.PropertySubType || ""));
}
async function productionForDre(env, dre, since) {
  const variants = dreVariants(dre);
  const fields = ["ListAgentStateLicense", "CoListAgentStateLicense", "BuyerAgentStateLicense", "CoBuyerAgentStateLicense"];
  const agentMatch = "(" + fields.map((f) => licenseMatch(f, variants)).join(" or ") + ")";
  const filter = "StandardStatus eq 'Closed' and InternetEntireListingDisplayYN eq true and ClosePrice gt 0 and CloseDate ge " + since + " and " + agentMatch;
  const want = dreNorm(dre);
  const seen = new Set();
  let volume = 0, deals = 0, sides = 0, leasesExcluded = 0;
  const top = 200;
  for (let skip = 0; skip < 2000; skip += top) {
    const path = "/Property?$top=" + top + "&$skip=" + skip +
      "&$orderby=" + encodeURIComponent("CloseDate desc") +
      "&$filter=" + encodeURIComponent(filter);
    const data = await propcast(env, path);
    const rows = data.value || [];
    for (const raw of rows) {
      if (String(raw.StandardStatus || "").toLowerCase() !== "closed") continue;
      if (yn(raw.InternetEntireListingDisplayYN, true) === false) continue;
      const closeDate = String(raw.CloseDate || "").slice(0, 10);
      if (!closeDate || closeDate < since) continue;
      const price = Number(raw.ClosePrice) || 0;
      if (price <= 0) continue;
      const listSide = [raw.ListAgentStateLicense, raw.CoListAgentStateLicense].some((v) => want && dreNorm(v) === want);
      const buySide = [raw.BuyerAgentStateLicense, raw.CoBuyerAgentStateLicense].some((v) => want && dreNorm(v) === want);
      if (!listSide && !buySide) continue;
      const key = String(raw.ListingKey || raw.ListingId || "");
      if (key && seen.has(key)) continue;
      if (key) seen.add(key);
      if (isLeaseRecord(raw)) { leasesExcluded++; continue; }
      deals++;
      volume += price;
      sides += listSide && buySide ? 2 : 1;
    }
    if (rows.length < top) break;
  }
  return { dre, volume: Math.round(volume), deals, sides, leasesExcluded };
}
async function agentProduction(request, url, env, origin) {
  const headers = (status, cache) => {
    const h = { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) };
    h["Cache-Control"] = status === 200 && cache ? "public, max-age=" + PRODUCTION_TTL : "no-store";
    return h;
  };
  const dres = [];
  String(url.searchParams.get("dres") || url.searchParams.get("dre") || "").split(",").map((v) => v.trim()).forEach((v) => {
    if (!/^\d{6,10}$/.test(v)) return;
    if (v.replace(/\D/g, "") === BROKERAGE_DRE) return;
    if (!dres.includes(v)) dres.push(v);
  });
  if (!dres.length || dres.length > 50) {
    return new Response(JSON.stringify({ ok: false, error: "invalid-dres" }), { status: 400, headers: headers(400) });
  }
  dres.sort();
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = new Request("https://enesma-idx.enesma.workers.dev/agent-production?dres=" + dres.join(","), { method: "GET" });
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      const body = await hit.text();
      const h = headers(200, true);
      h["X-Cache"] = "HIT";
      return new Response(body, { status: 200, headers: h });
    }
  }
  const now = new Date();
  const since = productionWindowStart(now);
  let agents;
  try {
    agents = await Promise.all(dres.map((dre) => productionForDre(env, dre, since)));
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: "unavailable" }), { status: 502, headers: headers(502) });
  }
  const body = JSON.stringify({
    ok: true,
    windowStart: since,
    windowEnd: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(now),
    months: 12,
    updatedAt: now.toISOString(),
    agents
  });
  if (cache) {
    try { await cache.put(cacheKey, new Response(body, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=" + PRODUCTION_TTL } })); } catch (e) {}
  }
  const h = headers(200, true);
  h["X-Cache"] = "MISS";
  return new Response(body, { status: 200, headers: h });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    const url = new URL(request.url);
    if (url.pathname === "/agent-listings") {
      if (request.method !== "GET") return json({ error: "method" }, origin, 405);
      return agentListings(url, env, origin);
    }
    if (url.pathname === "/agent-production") {
      if (request.method !== "GET") return json({ error: "method" }, origin, 405);
      return agentProduction(request, url, env, origin);
    }
    if (url.pathname === "/roster") {
      if (request.method !== "GET") return json({ error: "method" }, origin, 405);
      return publicRoster(origin);
    }
    if (url.pathname === "/agent-sold") {
      if (request.method !== "GET") return json({ error: "method" }, origin, 405);
      return agentSold(url, env, origin);
    }
    if (url.pathname === "/lead") {
      if (request.method !== "POST") return leadJson({ error: "method" }, origin, 405);
      return lead(request, env);
    }
    if (request.method !== "GET") return json({ error: "method" }, origin, 405);
    try {
      if (url.pathname === "/health") {
        return json({ ok: true, dataset: env.PROPCAST_DATASET || DEFAULT_DATASET }, origin);
      }
      if (url.pathname === "/featured") return json(await search(url, env, true), origin);
      if (url.pathname === "/search") return json(await search(url, env, false), origin);
      if (url.pathname === "/listing") return json(await listing(url, env), origin);
      return json({ error: "not-found" }, origin, 404);
    } catch (err) {
      return json({ error: "unavailable", detail: String(err && err.message || err) }, origin, 502);
    }
  }
};
