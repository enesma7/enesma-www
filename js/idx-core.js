/* ENESMA IDX core: config, agent scope, demo/live fetch, filters,
   compliance display helpers. Phase 2 microsites reuse this file. */
(function () {
  var cfg = window.ENESMA_IDX_CONFIG || {};
  var OFFICE_FILTER = "02452262";

  function root() {
    var body = document.body;
    if (body && body.hasAttribute("data-root")) return body.getAttribute("data-root");
    if (window.__ENESMA_BASE) return window.__ENESMA_BASE;
    return "";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function params() {
    try { return new URLSearchParams(location.search); }
    catch (e) { return new URLSearchParams(); }
  }

  function slugOk(value) {
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(value || ""));
  }

  var AGENT_STORE = "enesma_idx_agent_v1";

  function readStoredAgent() {
    try { return JSON.parse(sessionStorage.getItem(AGENT_STORE) || "null"); }
    catch (e) { return null; }
  }

  function rememberAgent(agent) {
    if (!agent || !agent.slug) return;
    var record = {
      id: String(agent.id || ""),
      slug: String(agent.slug || ""),
      name: String(agent.name || ""),
      email: String(agent.email || ""),
      phone: String(agent.phone || ""),
      dre: String(agent.dre || ""),
      photoUrl: String(agent.img || agent.photoUrl || ""),
      title: String(agent.role || agent.title || "")
    };
    try { sessionStorage.setItem(AGENT_STORE, JSON.stringify(record)); } catch (e) {}
    window.ENESMA_ACTIVE_AGENT = agent;
  }

  function clearAgent() {
    try { sessionStorage.removeItem(AGENT_STORE); } catch (e) {}
    window.ENESMA_ACTIVE_AGENT = null;
  }

  function agentScope() {
    var body = document.body;
    var fromBody = body && (body.getAttribute("data-idx-agent") || body.getAttribute("data-agent"));
    var q = params();
    var fromQuery = q.get((cfg.phase2 && cfg.phase2.queryKey) || "agent") || q.get("a") || "";
    var stored = readStoredAgent();
    var slug = String(fromQuery || fromBody || (stored && stored.slug) || "").trim().toLowerCase();
    if (!slugOk(slug)) return "";
    return slug;
  }

  function resolveAgent(options) {
    options = options || {};
    var slug = agentScope();
    var agent = slug ? findAgent(slug) : null;
    if (!agent && options.fallbackBroker) agent = findAgent("enrique-esparza");
    if (agent) rememberAgent(agent);
    return agent;
  }

  function agentSiteHref(agent) {
    if (!agent) return root() + "agents/";
    if (agent.pageHref) return root() + agent.pageHref;
    return root() + "agents/profile/?a=" + encodeURIComponent(agent.slug);
  }

  function findAgent(slug) {
    var list = window.ENESMA_AGENTS || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].slug === slug) return list[i];
    }
    return null;
  }

  function firstName(agent) {
    var name = String((agent && agent.name) || "").trim();
    return name.split(/\s+/)[0] || name;
  }

  function apiBase() {
    return String(cfg.idxApiBase || "").replace(/\/+$/, "");
  }

  function isDemo() {
    return !apiBase();
  }

  function money(n) {
    var v = Number(n);
    if (!isFinite(v)) return "";
    return "$" + Math.round(v).toLocaleString("en-US");
  }

  function statusKey(listing) {
    var raw = String((listing && (listing.mlsStatus || listing.standardStatus)) || "").toLowerCase();
    if (raw.indexOf("coming") !== -1) return "soon";
    if (raw.indexOf("under contract") !== -1 || raw.indexOf("active under contract") !== -1) return "contract";
    if (raw.indexOf("pending") !== -1) return "contract";
    if (raw.indexOf("closed") !== -1 || raw.indexOf("sold") !== -1) return "sold";
    return "active";
  }

  function statusLabel(listing) {
    var key = statusKey(listing);
    if (key === "soon") return "Coming Soon";
    if (key === "contract") {
      var raw = String((listing && (listing.mlsStatus || listing.standardStatus)) || "");
      if (/pending/i.test(raw)) return "Pending";
      return "Under Contract";
    }
    if (key === "sold") return "Sold";
    return "Active";
  }

  function isClosed(listing) {
    return statusKey(listing) === "sold";
  }

  function photosOf(listing) {
    var photos = (listing && listing.photos) || [];
    if (!photos.length && listing && listing.primaryPhoto) photos = [listing.primaryPhoto];
    if (isClosed(listing)) return photos.slice(0, 1);
    return photos.slice();
  }

  function streetFromParts(raw) {
    var number = raw.StreetNumberNumeric != null && raw.StreetNumberNumeric !== ""
      ? raw.StreetNumberNumeric
      : (raw.streetNumberNumeric != null && raw.streetNumberNumeric !== "" ? raw.streetNumberNumeric : (raw.StreetNumber || raw.streetNumber));
    var unit = raw.UnitNumber || raw.unitNumber;
    return [
      number,
      raw.StreetDirPrefix || raw.streetDirPrefix,
      raw.StreetName || raw.streetName,
      raw.StreetSuffix || raw.streetSuffix,
      raw.StreetDirSuffix || raw.streetDirSuffix,
      unit ? "#" + unit : ""
    ].map(function (part) { return String(part == null ? "" : part).trim(); }).filter(Boolean).join(" ");
  }

  function displayAddress(listing) {
    if (!listing) return "";
    if (listing.internetAddressDisplayYN === false) {
      return "Address Undisclosed, " + [listing.city, listing.stateOrProvince, listing.postalCode].filter(Boolean).join(", ");
    }
    var street = listing.unparsedAddress || listing.streetAddress || "";
    var cityLine = [listing.city, listing.stateOrProvince, listing.postalCode].filter(Boolean).join(", ");
    if (street && cityLine) return street + ", " + cityLine;
    return street || cityLine;
  }

  function streetLine(listing) {
    if (!listing) return "";
    if (listing.internetAddressDisplayYN === false) return "Address Undisclosed";
    return listing.unparsedAddress || listing.streetAddress || "";
  }

  function cityLine(listing) {
    if (!listing) return "";
    return [listing.city, listing.stateOrProvince, listing.postalCode].filter(Boolean).join(", ");
  }

  function listingHref(listing, extra) {
    var q = new URLSearchParams();
    var mls = (listing && (listing.listingId || listing.listingKey)) || "";
    if (mls) q.set("mls", mls);
    var agent = (extra && extra.agent) || agentScope();
    if (agent) q.set("agent", agent);
    return root() + (cfg.listingPath || "homes/listing/") + "?" + q.toString();
  }

  function searchHref(query) {
    var q = query instanceof URLSearchParams ? query : new URLSearchParams(query || "");
    var agent = agentScope();
    if (agent && !q.get("agent")) q.set("agent", agent);
    var s = q.toString();
    return root() + (cfg.searchPath || "homes/") + (s ? "?" + s : "");
  }

  function formatWhen(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    try {
      return d.toLocaleString("en-US", {
        timeZone: "America/Los_Angeles",
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit"
      }) + " PT";
    } catch (e) {
      return d.toISOString();
    }
  }

  function attributionHtml(listing) {
    var agent = listing.listAgentFullName || "Listing agent";
    var dre = listing.listAgentStateLicense ? " · DRE# " + listing.listAgentStateLicense : "";
    var office = listing.listOfficeName || "Listing office";
    var contact = listing.idxContactInfo ? '<div class="idx-attr-line">Listing Office contact: ' + esc(listing.idxContactInfo) + "</div>" : "";
    return (
      '<div class="idx-attr">' +
        '<div class="idx-attr-line"><b>Listing Agent:</b> ' + esc(agent) + esc(dre) + "</div>" +
        '<div class="idx-attr-line"><b>Listing Office:</b> ' + esc(office) + "</div>" +
        contact +
        '<div class="idx-attr-line">Advertised by ' + esc(cfg.advertisingBroker || "ENESMA Realty") + "</div>" +
      "</div>"
    );
  }

  function disclaimerHtml(meta) {
    var when = formatWhen(meta && meta.lastUpdated);
    var demo = isDemo() || (meta && meta.mode === "demo");
    var preview = demo
      ? '<p class="idx-preview-note"><b>Preview mode.</b> These are sample California listings so search, map, and detail pages can be reviewed before the live CRMLS Worker is connected.</p>'
      : "";
    return (
      preview +
      '<div class="idx-disclaimer">' +
        '<div class="idx-disclaimer-bar" aria-hidden="true"></div>' +
        "<div>" +
          "<b>Listing data from California Regional MLS.</b> " +
          (when ? "Last updated " + esc(when) + ". " : "") +
          "Information deemed reliable but not guaranteed. Data provided by CRMLS. " +
          "This information is for your personal, non-commercial use and may not be used for any purpose other than to identify prospective properties you may be interested in purchasing. " +
          "Listing Agent and Listing Office are shown on each listing. " +
          'Accuracy comments: <a href="mailto:' + esc(cfg.accuracyEmail || "enrique@enesmabroker.com") + '">' + esc(cfg.accuracyEmail || "enrique@enesmabroker.com") + "</a>." +
        "</div>" +
      "</div>"
    );
  }

  function cardHtml(listing, opts) {
    opts = opts || {};
    var photos = photosOf(listing);
    var img = photos[0] || "";
    var href = listingHref(listing);
    var status = statusKey(listing);
    var beds = listing.bedroomsTotal;
    var baths = listing.bathroomsTotalDecimal != null ? listing.bathroomsTotalDecimal : listing.bathroomsTotalInteger;
    var sqft = listing.livingArea;
    return (
      '<article class="idx-card">' +
        '<a class="idx-card-link" href="' + esc(href) + '">' +
          '<div class="idx-ph">' +
            (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async">' : "") +
            '<span class="idx-pill idx-pill-' + status + '">' + esc(statusLabel(listing)) + "</span>" +
          "</div>" +
          '<div class="idx-cb">' +
            '<div class="idx-price">' + esc(money(listing.listPrice)) + "</div>" +
            '<div class="idx-addr">' + esc(streetLine(listing)) + "<br>" + esc(cityLine(listing)) + "</div>" +
            '<div class="idx-facts">' +
              (beds != null ? "<div><b>" + esc(beds) + "</b> <span>bd</span></div>" : "") +
              (baths != null ? "<div><b>" + esc(baths) + "</b> <span>ba</span></div>" : "") +
              (sqft ? "<div><b>" + esc(Number(sqft).toLocaleString("en-US")) + "</b> <span>sqft</span></div>" : "") +
            "</div>" +
            attributionHtml(listing) +
          "</div>" +
        "</a>" +
      "</article>"
    );
  }

  function yn(value, fallback) {
    if (value === false || value === "false" || value === 0 || value === "0") return false;
    if (value === true || value === "true" || value === 1 || value === "1") return true;
    return fallback;
  }

  function normalize(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (yn(raw.InternetEntireListingDisplayYN, yn(raw.internetEntireListingDisplayYN, true)) === false) return null;
    var photos = [];
    if (Array.isArray(raw.photos)) photos = raw.photos.filter(Boolean);
    else if (Array.isArray(raw.Media)) {
      raw.Media.slice().sort(function (a, b) {
        return (Number(a && a.Order) || 0) - (Number(b && b.Order) || 0);
      }).forEach(function (m) {
        if (m && (m.MediaURL || m.mediaURL)) photos.push(m.MediaURL || m.mediaURL);
      });
    }
    var addressOk = yn(raw.InternetAddressDisplayYN, yn(raw.internetAddressDisplayYN, true));
    var street = addressOk
      ? (streetFromParts(raw) || raw.UnparsedAddress || raw.unparsedAddress || raw.streetAddress || "")
      : "";
    var listing = {
      listingKey: String(raw.ListingKey || raw.listingKey || ""),
      listingId: String(raw.ListingId || raw.listingId || raw.ListingKey || raw.listingKey || ""),
      listPrice: raw.ListPrice != null ? raw.ListPrice : raw.listPrice,
      closePrice: raw.ClosePrice != null ? raw.ClosePrice : raw.closePrice,
      standardStatus: raw.StandardStatus || raw.standardStatus || "",
      mlsStatus: raw.MlsStatus || raw.mlsStatus || raw.StandardStatus || raw.standardStatus || "",
      propertyType: raw.PropertyType || raw.propertyType || "",
      propertySubType: raw.PropertySubType || raw.propertySubType || "",
      bedroomsTotal: raw.BedroomsTotal != null ? raw.BedroomsTotal : raw.bedroomsTotal,
      bathroomsTotalInteger: raw.BathroomsTotalInteger != null ? raw.BathroomsTotalInteger : raw.bathroomsTotalInteger,
      bathroomsTotalDecimal: raw.BathroomsTotalDecimal != null ? raw.BathroomsTotalDecimal : raw.bathroomsTotalDecimal,
      livingArea: raw.LivingArea != null ? raw.LivingArea : raw.livingArea,
      lotSizeSquareFeet: raw.LotSizeSquareFeet != null ? raw.LotSizeSquareFeet : raw.lotSizeSquareFeet,
      lotSizeAcres: raw.LotSizeAcres != null ? raw.LotSizeAcres : raw.lotSizeAcres,
      yearBuilt: raw.YearBuilt != null ? raw.YearBuilt : raw.yearBuilt,
      daysOnMarket: raw.DaysOnMarket != null ? raw.DaysOnMarket : raw.daysOnMarket,
      city: raw.City || raw.city || "",
      countyOrParish: raw.CountyOrParish || raw.countyOrParish || "",
      postalCode: raw.PostalCode || raw.postalCode || "",
      stateOrProvince: raw.StateOrProvince || raw.stateOrProvince || "CA",
      unparsedAddress: street,
      streetAddress: street,
      latitude: raw.Latitude != null ? raw.Latitude : raw.latitude,
      longitude: raw.Longitude != null ? raw.Longitude : raw.longitude,
      publicRemarks: raw.PublicRemarks || raw.publicRemarks || "",
      photos: photos,
      listAgentFullName: raw.ListAgentFullName || raw.listAgentFullName || "",
      listAgentMlsId: raw.ListAgentMlsId || raw.listAgentMlsId || "",
      listAgentStateLicense: raw.ListAgentStateLicense || raw.listAgentStateLicense || "",
      listOfficeName: raw.ListOfficeName || raw.listOfficeName || "",
      listOfficeMlsId: raw.ListOfficeMlsId || raw.listOfficeMlsId || "",
      listOfficePhone: raw.ListOfficePhone || raw.listOfficePhone || "",
      idxContactInfo: raw.IDXContactInfo || raw.idxContactInfo || "",
      internetEntireListingDisplayYN: yn(raw.InternetEntireListingDisplayYN, yn(raw.internetEntireListingDisplayYN, true)),
      internetAddressDisplayYN: addressOk,
      officeDre: String(raw.officeDre || raw.CRMLS_ListOfficeStateLicense || ""),
      listingContractDate: raw.ListingContractDate || raw.listingContractDate || "",
      onMarketTimestamp: raw.OnMarketTimestamp || raw.onMarketTimestamp || "",
      modificationTimestamp: raw.ModificationTimestamp || raw.modificationTimestamp || "",
      enesmaAgentSlug: raw.enesmaAgentSlug || ""
    };
    if (isClosed(listing)) listing.photos = listing.photos.slice(0, 1);
    return listing.listingKey || listing.listingId ? listing : null;
  }

  function loadJson(url) {
    return fetch(url, { credentials: "omit" }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    });
  }

  var demoCache = null;
  function loadDemo() {
    if (demoCache) return Promise.resolve(demoCache);
    return loadJson(root() + (cfg.demoDataUrl || "data/idx-demo.json")).then(function (data) {
      var listings = (data.listings || []).map(normalize).filter(Boolean);
      demoCache = {
        mode: "demo",
        lastUpdated: data.lastUpdated,
        listings: listings
      };
      return demoCache;
    });
  }

  function matchesQuery(listing, q) {
    if (!q) return true;
    var hay = [
      listing.listingId, listing.listingKey, listing.unparsedAddress, listing.city,
      listing.postalCode, listing.listOfficeName, listing.listAgentFullName
    ].join(" ").toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function filterListings(listings, query) {
    query = query || {};
    var q = String(query.q || query.city || query.zip || query.address || query.mls || "").trim().toLowerCase();
    var city = String(query.city || "").trim().toLowerCase();
    var minPrice = Number(query.minPrice);
    var maxPrice = Number(query.maxPrice);
    var beds = Number(query.beds);
    var baths = Number(query.baths);
    var type = String(query.type || "").trim().toLowerCase();
    var status = String(query.status || "").trim().toLowerCase();
    var agent = String(query.agent || "").trim().toLowerCase();
    var officeOnly = !!query.officeOnly;
    var out = listings.filter(function (listing) {
      if (officeOnly) {
        var officeName = String(listing.listOfficeName || "").toLowerCase();
        var officeOk = String(listing.officeDre) === OFFICE_FILTER ||
          String(listing.listOfficeMlsId) === "IGEN01" ||
          officeName === "enesma" ||
          officeName === "enesma realty";
        if (!officeOk) return false;
      }
      if (city && String(listing.city || "").toLowerCase().indexOf(city) === -1) return false;
      if (q && !matchesQuery(listing, q) && !(city && String(listing.city || "").toLowerCase().indexOf(q) !== -1)) return false;
      if (isFinite(minPrice) && minPrice > 0 && Number(listing.listPrice) < minPrice) return false;
      if (isFinite(maxPrice) && maxPrice > 0 && Number(listing.listPrice) > maxPrice) return false;
      if (isFinite(beds) && beds > 0 && Number(listing.bedroomsTotal) < beds) return false;
      if (isFinite(baths) && baths > 0 && Number(listing.bathroomsTotalInteger) < baths) return false;
      if (type && String(listing.propertySubType || listing.propertyType || "").toLowerCase().indexOf(type) === -1) return false;
      if (status) {
        var key = statusKey(listing);
        var label = statusLabel(listing).toLowerCase();
        if (status === "coming soon" && key !== "soon") return false;
        if (status === "active" && key !== "active") return false;
        if ((status === "under contract" || status === "pending") && key !== "contract") return false;
        if (status === "sold" && key !== "sold") return false;
        if (["coming soon", "active", "under contract", "pending", "sold"].indexOf(status) === -1 && label.indexOf(status) === -1) return false;
      }
      if (agent && listing.enesmaAgentSlug && listing.enesmaAgentSlug !== agent && officeOnly) return false;
      return true;
    });
    var sort = String(query.sort || "newest");
    out.sort(function (a, b) {
      if (sort === "price-asc") return Number(a.listPrice) - Number(b.listPrice);
      if (sort === "price-desc") return Number(b.listPrice) - Number(a.listPrice);
      var da = Date.parse(a.onMarketTimestamp || a.listingContractDate || a.modificationTimestamp || 0) || 0;
      var db = Date.parse(b.onMarketTimestamp || b.listingContractDate || b.modificationTimestamp || 0) || 0;
      return db - da;
    });
    return out;
  }

  function queryFromLocation() {
    var p = params();
    return {
      q: p.get("q") || "",
      city: p.get("city") || "",
      zip: p.get("zip") || "",
      mls: p.get("mls") || "",
      minPrice: p.get("minPrice") || "",
      maxPrice: p.get("maxPrice") || "",
      beds: p.get("beds") || "",
      baths: p.get("baths") || "",
      type: p.get("type") || "",
      status: p.get("status") || "",
      sort: p.get("sort") || "newest",
      agent: p.get("agent") || agentScope(),
      view: p.get("view") || ""
    };
  }

  function liveUrl(path, query) {
    var url = apiBase() + path;
    var q = new URLSearchParams();
    Object.keys(query || {}).forEach(function (key) {
      if (query[key] != null && query[key] !== "") q.set(key, query[key]);
    });
    var s = q.toString();
    return s ? url + "?" + s : url;
  }

  function demoSearch(query) {
    return loadDemo().then(function (pack) {
      return {
        mode: "demo",
        lastUpdated: pack.lastUpdated,
        listings: filterListings(pack.listings, query)
      };
    });
  }

  function demoFeatured() {
    return loadDemo().then(function (pack) {
      return {
        mode: "demo",
        lastUpdated: pack.lastUpdated,
        listings: filterListings(pack.listings, { officeOnly: true, sort: "newest" }).slice(0, 4)
      };
    });
  }

  function pricedHome(listing) {
    var price = Number(listing.listPrice);
    var kind = String(listing.propertyType || "");
    return price > 0 && (/^Residential/i.test(kind) || /^Land$/i.test(kind));
  }

  function liveSearchPage(query, skip) {
    var pageQuery = {};
    Object.keys(query || {}).forEach(function (key) { pageQuery[key] = query[key]; });
    if (skip) pageQuery.skip = skip;
    return loadJson(liveUrl("/search", pageQuery));
  }

  function search(query) {
    query = query || {};
    if (isDemo()) return demoSearch(query);
    var collected = [];
    var lastUpdated = "";
    var mode = "live";
    function take(skip) {
      return liveSearchPage(query, skip).then(function (data) {
        mode = data.mode || "live";
        lastUpdated = data.lastUpdated || lastUpdated;
        var page = (data.listings || []).map(normalize).filter(Boolean);
        if (!query.type) page = page.filter(pricedHome);
        collected = collected.concat(page);
        if (collected.length >= 24 || (data.listings || []).length < 40 || skip >= 160) {
          return { mode: mode, lastUpdated: lastUpdated, listings: collected };
        }
        return take(skip + 40);
      });
    }
    return take(0).catch(function () {
      return demoSearch(query);
    });
  }

  function featured() {
    if (isDemo()) return demoFeatured();
    return loadJson(liveUrl("/featured", {})).then(function (data) {
      return {
        mode: data.mode || "live",
        lastUpdated: data.lastUpdated,
        listings: (data.listings || []).map(normalize).filter(Boolean)
      };
    }).catch(function () {
      return demoFeatured();
    });
  }

  function listingByMls(mls) {
    mls = String(mls || "").trim();
    if (!mls) return Promise.resolve(null);
    if (isDemo()) {
      return loadDemo().then(function (pack) {
        for (var i = 0; i < pack.listings.length; i++) {
          var item = pack.listings[i];
          if (item.listingId === mls || item.listingKey === mls) {
            return { mode: "demo", lastUpdated: pack.lastUpdated, listing: item };
          }
        }
        return { mode: "demo", lastUpdated: pack.lastUpdated, listing: null };
      });
    }
    return loadJson(liveUrl("/listing", { mls: mls })).then(function (data) {
      return {
        mode: data.mode || "live",
        lastUpdated: data.lastUpdated,
        listing: normalize(data.listing)
      };
    }).catch(function () {
      return loadDemo().then(function (pack) {
        for (var i = 0; i < pack.listings.length; i++) {
          var item = pack.listings[i];
          if (item.listingId === mls || item.listingKey === mls) {
            return { mode: "demo", lastUpdated: pack.lastUpdated, listing: item };
          }
        }
        return { mode: "demo", lastUpdated: pack.lastUpdated, listing: null };
      });
    });
  }

  function whenRoster(fn) {
    var done = false;
    function run() {
      if (done) return;
      if (!(window.ENESMA_AGENTS || []).length && !window.ENESMA_ROSTER_FINAL) return;
      done = true;
      fn();
    }
    window.addEventListener("enesma-roster", run);
    var ready = window.ENESMA_ROSTER_READY;
    if (ready && ready.then) ready.then(run, run);
    else run();
    setTimeout(function () {
      if (!done) { done = true; fn(); }
    }, 6500);
  }

  window.ENESMA_IDX = {
    cfg: cfg,
    root: root,
    esc: esc,
    params: params,
    agentScope: agentScope,
    findAgent: findAgent,
    firstName: firstName,
    rememberAgent: rememberAgent,
    clearAgent: clearAgent,
    resolveAgent: resolveAgent,
    readStoredAgent: readStoredAgent,
    agentSiteHref: agentSiteHref,
    isDemo: isDemo,
    money: money,
    statusKey: statusKey,
    statusLabel: statusLabel,
    photosOf: photosOf,
    displayAddress: displayAddress,
    streetLine: streetLine,
    cityLine: cityLine,
    listingHref: listingHref,
    searchHref: searchHref,
    formatWhen: formatWhen,
    attributionHtml: attributionHtml,
    disclaimerHtml: disclaimerHtml,
    cardHtml: cardHtml,
    queryFromLocation: queryFromLocation,
    search: search,
    featured: featured,
    listingByMls: listingByMls,
    whenRoster: whenRoster
  };
})();
