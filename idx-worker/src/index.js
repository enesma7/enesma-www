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
  if (officeOnly) parts.push(officeFilter(env));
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
  } else if (!officeOnly) {
    parts.push("(StandardStatus eq 'Active' or StandardStatus eq 'Coming Soon' or StandardStatus eq 'Active Under Contract' or StandardStatus eq 'Pending')");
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

async function search(url, env, officeOnly) {
  const top = officeOnly ? 8 : 40;
  const skip = Math.max(0, Number(url.searchParams.get("skip") || 0) || 0);
  const filter = buildFilter(url, env, officeOnly);
  const path = "/Property?$top=" + top +
    "&$skip=" + skip +
    "&$count=true" +
    "&$orderby=" + encodeURIComponent(orderby(url, officeOnly)) +
    "&$filter=" + encodeURIComponent(filter);
  const data = await propcast(env, path);
  const listings = (data.value || []).map(sanitize).filter(Boolean);
  const stamps = listings.map((l) => l.modificationTimestamp || l.onMarketTimestamp).filter(Boolean).sort();
  return {
    mode: "live",
    lastUpdated: stamps[stamps.length - 1] || new Date().toISOString(),
    count: data["@odata.count"] != null ? data["@odata.count"] : listings.length,
    listings: officeOnly ? listings.slice(0, 4) : listings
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

function dreKey(value) {
  return String(value || "").replace(/\D/g, "");
}

function dreVariants(dre) {
  const digits = dreKey(dre);
  const out = [];
  if (!digits) return out;
  out.push(digits);
  const stripped = digits.replace(/^0+/, "") || digits;
  if (stripped !== digits) out.push(stripped);
  if (digits.length < 8) {
    const padded = digits.padStart(8, "0");
    if (out.indexOf(padded) === -1) out.push(padded);
  }
  return out;
}

function licenseMatch(field, variants) {
  return "(" + variants.map((value) => field + " eq '" + odataEscape(value) + "'").join(" or ") + ")";
}

function dreHit(value, dre) {
  const got = dreKey(value);
  const want = dreKey(dre);
  if (!got || !want) return false;
  return got === want || got.replace(/^0+/, "") === want.replace(/^0+/, "");
}

function soldRole(raw, dre) {
  const seller = dreHit(raw.ListAgentStateLicense, dre);
  const buyer = dreHit(raw.BuyerAgentStateLicense, dre);
  if (seller && buyer) return "both";
  if (seller) return "seller";
  if (buyer) return "buyer";
  return "";
}

function sanitizeSold(raw, dre) {
  if (!raw || yn(raw.InternetEntireListingDisplayYN, true) === false) return null;
  BLOCKED.forEach((key) => { delete raw[key]; });
  const photos = photosFrom(raw).slice(0, 1);
  const addressOk = yn(raw.InternetAddressDisplayYN, true);
  const street = addressOk ? streetAddress(raw) : "";
  const mlsId = raw.ListingId || raw.ListingKey || "";
  if (!mlsId) return null;
  return {
    mlsId: mlsId,
    status: "Closed",
    closePrice: raw.ClosePrice != null ? raw.ClosePrice : raw.ListPrice,
    closeDate: raw.CloseDate || raw.closeDate || "",
    listPrice: raw.ListPrice,
    address: street,
    city: raw.City || "",
    state: raw.StateOrProvince || "CA",
    postalCode: raw.PostalCode || "",
    beds: raw.BedroomsTotal,
    baths: raw.BathroomsTotalDecimal != null ? raw.BathroomsTotalDecimal : raw.BathroomsTotalInteger,
    sqft: raw.LivingArea,
    photo: photos[0] || "",
    photos: photos,
    listingAgent: raw.ListAgentFullName || "",
    listingAgentDre: raw.ListAgentStateLicense || "",
    listingOffice: raw.ListOfficeName || "",
    agentRole: soldRole(raw, dre)
  };
}

async function soldPage(env, filter, skip, top, orderby) {
  const path = "/Property?$top=" + top +
    "&$skip=" + skip +
    "&$count=true" +
    "&$orderby=" + encodeURIComponent(orderby) +
    "&$filter=" + encodeURIComponent(filter);
  return propcast(env, path);
}

async function agentSold(url, env) {
  const dre = dreKey(url.searchParams.get("dre"));
  const limit = Math.min(24, Math.max(1, Number(url.searchParams.get("limit") || 12) || 12));
  const page = Math.max(1, Number(url.searchParams.get("page") || 1) || 1);
  if (!dre) {
    return { ok: true, dre: "", total: 0, page: page, limit: limit, hasMore: false, updatedAt: new Date().toISOString(), listings: [] };
  }
  const variants = dreVariants(dre);
  const closed = "InternetEntireListingDisplayYN eq true and StandardStatus eq 'Closed'";
  const sellerFilter = closed + " and " + licenseMatch("ListAgentStateLicense", variants);
  const bothFilter = closed + " and (" + licenseMatch("ListAgentStateLicense", variants) + " or " + licenseMatch("BuyerAgentStateLicense", variants) + ")";
  const skip = (page - 1) * limit;
  let data;
  try {
    data = await soldPage(env, bothFilter, skip, limit, "ClosePrice desc");
  } catch (err) {
    try {
      data = await soldPage(env, sellerFilter, skip, limit, "ClosePrice desc");
    } catch (err2) {
      data = await soldPage(env, sellerFilter, skip, limit, "ModificationTimestamp desc");
    }
  }
  const listings = (data.value || []).map((raw) => sanitizeSold(raw, dre)).filter(Boolean);
  listings.sort((a, b) => Number(b.closePrice || 0) - Number(a.closePrice || 0));
  const total = data["@odata.count"] != null ? data["@odata.count"] : listings.length;
  const stamps = (data.value || []).map((row) => row.ModificationTimestamp || row.CloseDate).filter(Boolean).sort();
  return {
    ok: true,
    dre: dre,
    total: total,
    page: page,
    limit: limit,
    hasMore: skip + ((data.value || []).length) < total,
    updatedAt: stamps[stamps.length - 1] || new Date().toISOString(),
    listings: listings
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/lead") {
      try {
        const body = await request.json();
        if (body && String(body.website || "").trim()) return json({ ok: true }, origin);
        if (!body || !body.leadName || !body.leadEmail || !body.agentSlug) {
          return json({ error: "invalid" }, origin, 400);
        }
        return json({ ok: true, routedTo: body.agentSlug }, origin);
      } catch (err) {
        return json({ error: "invalid" }, origin, 400);
      }
    }
    if (request.method !== "GET") return json({ error: "method" }, origin, 405);
    try {
      if (url.pathname === "/health") {
        return json({ ok: true, dataset: env.PROPCAST_DATASET || DEFAULT_DATASET }, origin);
      }
      if (url.pathname === "/featured") return json(await search(url, env, true), origin);
      if (url.pathname === "/search") return json(await search(url, env, false), origin);
      if (url.pathname === "/listing") return json(await listing(url, env), origin);
      if (url.pathname === "/agent-sold") return json(await agentSold(url, env), origin);
      return json({ error: "not-found" }, origin, 404);
    } catch (err) {
      return json({ error: "unavailable", detail: String(err && err.message || err) }, origin, 502);
    }
  }
};
