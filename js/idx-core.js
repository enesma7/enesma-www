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

  function lockedRecord() {
    var api = window.ENESMA_LOCK;
    if (api && api.active && api.active()) return api.record();
    return null;
  }

  function lockedSlug() {
    var rec = lockedRecord();
    if (!rec) return "";
    if (slugOk(rec.slug)) return rec.slug;
    var clean = String(rec.cleanUrl || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    var list = window.ENESMA_AGENTS || [];
    for (var i = 0; i < list.length; i++) {
      var key = String(list[i].name || list[i].slug || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (clean && key === clean) return list[i].slug;
    }
    return "";
  }

  function agentScope() {
    var locked = lockedSlug();
    if (locked) return locked;
    var body = document.body;
    var fromBody = body && (body.getAttribute("data-idx-agent") || body.getAttribute("data-agent"));
    var q = params();
    var fromQuery = q.get((cfg.phase2 && cfg.phase2.queryKey) || "agent") || q.get("a") || "";
    var stored = readStoredAgent();
    var slug = String(fromQuery || fromBody || (stored && stored.slug) || "").trim().toLowerCase();
    if (!slugOk(slug)) return "";
    return slug;
  }

  function lockedAgentFallback() {
    var rec = lockedRecord();
    if (!rec) return null;
    var found = rec.slug ? findAgent(rec.slug) : null;
    if (found) return found;
    var clean = String(rec.cleanUrl || rec.slug || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    var list = window.ENESMA_AGENTS || [];
    for (var i = 0; i < list.length; i++) {
      var key = String(list[i].name || list[i].slug || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (clean && key === clean) return list[i];
    }
    if (!rec.slug && !clean) return null;
    var slug = rec.slug || clean;
    var name = String(rec.slug || "").split("-").filter(Boolean).map(function (part) {
      return part.charAt(0).toUpperCase() + part.slice(1);
    }).join(" ") || clean;
    return {
      id: rec.id || "",
      slug: slug,
      name: name,
      email: "",
      phone: "",
      dre: "",
      img: "",
      role: ""
    };
  }

  function resolveAgent(options) {
    options = options || {};
    if (lockedRecord()) {
      var lockedAgent = lockedAgentFallback();
      if (lockedAgent) rememberAgent(lockedAgent);
      return lockedAgent;
    }
    var slug = agentScope();
    var agent = slug ? findAgent(slug) : null;
    if (!agent && options.fallbackBroker) agent = findAgent("enrique-esparza");
    if (agent) rememberAgent(agent);
    return agent;
  }

  function agentSiteHref(agent) {
    var href = root() + "agents/";
    if (agent && agent.pageHref) href = root() + agent.pageHref;
    else if (agent) {
      var key = String(agent.name || agent.slug || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (key) href = root() + key + "/";
    }
    if (lockedRecord()) href += (href.indexOf("?") === -1 ? "?" : "&") + "locked=1";
    return href;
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

  function phoneDigits(phone) {
    var digits = String(phone || "").replace(/\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
    return digits;
  }

  function formatPhone(phone) {
    var digits = phoneDigits(phone);
    if (digits.length === 10) return digits.slice(0, 3) + "." + digits.slice(3, 6) + "." + digits.slice(6);
    return String(phone || "");
  }

  function telHref(phone) {
    var digits = phoneDigits(phone);
    if (digits.length === 10) return "tel:+1" + digits;
    if (digits) return "tel:+" + digits;
    return "";
  }

  function isDefaultStatus(status) {
    var value = String(status || "").trim().toLowerCase();
    return !value || value === "available" || value === "default" ||
      value === "coming soon & active" || value === "coming soon and active";
  }

  function listingMatchesStatus(listing, status) {
    var key = statusKey(listing);
    var raw = String((listing && (listing.mlsStatus || listing.standardStatus)) || "").toLowerCase();
    if (isDefaultStatus(status)) return key === "soon" || key === "active";
    var value = String(status || "").trim().toLowerCase();
    if (value === "coming soon") return key === "soon";
    if (value === "active") return key === "active";
    if (value === "active under contract" || value === "under contract") {
      return raw.indexOf("under contract") !== -1;
    }
    if (value === "pending") return raw.indexOf("pending") !== -1;
    if (value === "sold" || value === "closed") return key === "sold";
    return statusLabel(listing).toLowerCase().indexOf(value) !== -1;
  }

  function myListingStatus(listing) {
    var key = statusKey(listing);
    return key === "soon" || key === "active" || key === "contract";
  }

  function featuredHomeStatus(listing) {
    var key = statusKey(listing);
    return key === "soon" || key === "active";
  }

  function isInHouseListing(listing) {
    if (!listing) return false;
    var office = String(listing.listOfficeName || listing.listingOffice || "").toLowerCase();
    var mls = String(listing.listOfficeMlsId || "");
    if (mls === "IGEN01" || office.indexOf("enesma") !== -1) return true;
    // A known non-ENESMA listing office (e.g. an agent's listing still held by a
    // former brokerage) is credited to that brokerage: "Listed by <Brokerage Name>".
    if (mls || office) return false;
    var dre = String(listing.listAgentStateLicense || listing.listingAgentDre || "").replace(/\D/g, "");
    var name = String(listing.listAgentFullName || listing.listingAgent || "").trim().toLowerCase();
    var agents = window.ENESMA_AGENTS || [];
    for (var i = 0; i < agents.length; i++) {
      var agent = agents[i] || {};
      var agentDre = String(agent.dre || "").replace(/\D/g, "");
      var agentName = String(agent.name || "").trim().toLowerCase();
      if (dre && agentDre && dre.replace(/^0+/, "") === agentDre.replace(/^0+/, "")) return true;
      if (name && agentName && name === agentName) return true;
    }
    return false;
  }

  function searchIconHtml() {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m20 20-4.2-4.2"/></svg>';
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

  function httpsUrl(url) {
    var value = String(url || "");
    if (/^http:\/\/media\.crmls\.org\//i.test(value)) return "https://" + value.slice(7);
    return value;
  }

  function photosOf(listing) {
    var photos = (listing && listing.photos) || [];
    if (!photos.length && listing && listing.primaryPhoto) photos = [listing.primaryPhoto];
    photos = photos.map(httpsUrl).filter(Boolean);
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
    if (lockedRecord()) q.set("locked", "1");
    return root() + (cfg.listingPath || "homes/listing/") + "?" + q.toString();
  }

  function searchHref(query) {
    var q = query instanceof URLSearchParams ? query : new URLSearchParams(query || "");
    var agent = agentScope();
    if (agent && !q.get("agent")) q.set("agent", agent);
    if (lockedRecord()) q.set("locked", "1");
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

  function listingAgentName(listing) {
    return String((listing && (listing.listAgentFullName || listing.listingAgent)) || "").trim();
  }

  function listingOfficeName(listing) {
    return String((listing && (listing.listOfficeName || listing.listingOffice)) || "").trim();
  }

  function listingContactInfo(listing) {
    var info = String((listing && (listing.idxContactInfo || listing.IDXContactInfo)) || "").trim();
    if (info) return info;
    return String((listing && listing.listOfficePhone) || "").trim();
  }

  function stripOfficeDre(text) {
    return String(text || "").replace(/\b0*2452262\b/g, "").replace(/\s{2,}/g, " ").trim();
  }

  function attributionLabel(listing) {
    var agent = stripOfficeDre(listingAgentName(listing));
    var office = stripOfficeDre(listingOfficeName(listing));
    return isInHouseListing(listing) ? (agent || office) : (office || agent);
  }

  function attributionHtml(listing) {
    var label = attributionLabel(listing);
    if (!label) return "";
    return (
      '<div class="idx-attr">' +
        '<div class="idx-attr-line">Listed by ' + esc(label) + "</div>" +
      "</div>"
    );
  }

  function detailAttributionHtml(listing) {
    return attributionHtml(listing);
  }

  function disclaimerHtml(meta) {
    var stamp = (meta && meta.lastUpdated) || new Date().toISOString();
    var when = formatWhen(stamp);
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
          'Accuracy comments: <a href="mailto:' + esc(cfg.accuracyEmail || "info@enesmarealty.com") + '">' + esc(cfg.accuracyEmail || "info@enesmarealty.com") + "</a>." +
        "</div>" +
      "</div>"
    );
  }

  var pageDisclaimer = { lastUpdated: "", mode: "" };

  function laterStamp(a, b) {
    if (!a) return b || "";
    if (!b) return a;
    var ta = Date.parse(a);
    var tb = Date.parse(b);
    if (!isFinite(ta)) return b;
    if (!isFinite(tb)) return a;
    return tb >= ta ? b : a;
  }

  function disclaimerHost() {
    var host = document.getElementById("idx-page-disclaimer");
    if (host) return host;
    host = document.createElement("div");
    host.id = "idx-page-disclaimer";
    host.className = "idx-page-disclaimer";
    var footer = document.getElementById("site-footer");
    if (footer && footer.parentNode) footer.parentNode.insertBefore(host, footer);
    else if (document.body) document.body.appendChild(host);
    return host;
  }

  function placeDisclaimer(meta) {
    meta = meta || {};
    pageDisclaimer.lastUpdated = laterStamp(pageDisclaimer.lastUpdated, meta.lastUpdated || "");
    if (meta.mode === "demo" || pageDisclaimer.mode === "demo" || isDemo()) pageDisclaimer.mode = "demo";
    else if (meta.mode) pageDisclaimer.mode = meta.mode;
    var host = disclaimerHost();
    host.className = "idx-page-disclaimer";
    host.innerHTML = '<div class="idx-wrap">' + disclaimerHtml(pageDisclaimer) + "</div>";
    return host;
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
    var compact = !!opts.compact;
    var mls = (listing && (listing.listingId || listing.listingKey)) || "";
    return (
      '<article class="idx-card' + (compact ? " idx-card-compact" : "") + '">' +
        '<button type="button" class="idx-heart" data-fav-heart data-mls="' + esc(mls) + '" data-address="' + esc(displayAddress(listing)) + '" data-price="' + esc(listing.listPrice != null ? listing.listPrice : "") + '" data-url="' + esc(href) + '" aria-pressed="false" aria-label="Save Favorite"></button>' +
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
            (opts.credit === false ? "" : attributionHtml(listing)) +
          "</div>" +
        "</a>" +
      "</article>"
    );
  }

  function seeAllTileHtml(count) {
    var extra = Number(count) > 0 ? String(count) + " more" : "";
    return (
      '<button type="button" class="idx-card idx-card-compact idx-see-all" data-see-all>' +
        "<span>See All</span>" +
        (extra ? "<small>" + esc(extra) + "</small>" : "") +
      "</button>"
    );
  }

  function seeAllLinkHtml(href, count) {
    var extra = Number(count) > 0 ? String(count) + " more" : "";
    return (
      '<a class="idx-card idx-card-compact idx-see-all" href="' + esc(href) + '">' +
        "<span>See All</span>" +
        (extra ? "<small>" + esc(extra) + "</small>" : "") +
      "</a>"
    );
  }

  function sliderHtml(inner) {
    return (
      '<div class="idx-slider" data-slider>' +
        '<button type="button" class="idx-slider-btn idx-slider-prev" aria-label="Previous listings">‹</button>' +
        '<div class="idx-slider-track" tabindex="0">' + inner + "</div>" +
        '<button type="button" class="idx-slider-btn idx-slider-next" aria-label="Next listings">›</button>' +
      "</div>"
    );
  }

  function bindSliders(scope) {
    var root = scope || document;
    var sliders = root.querySelectorAll("[data-slider]");
    for (var i = 0; i < sliders.length; i++) {
      (function (slider) {
        if (slider._bound) return;
        slider._bound = true;
        var track = slider.querySelector(".idx-slider-track");
        var prev = slider.querySelector(".idx-slider-prev");
        var next = slider.querySelector(".idx-slider-next");
        if (!track) return;
        function step() {
          var card = track.querySelector(".idx-card");
          return card ? card.getBoundingClientRect().width + 14 : Math.round(track.clientWidth * 0.8);
        }
        function sync() {
          var max = track.scrollWidth - track.clientWidth - 2;
          slider.classList.toggle("is-start", track.scrollLeft <= 2);
          slider.classList.toggle("is-end", track.scrollLeft >= max);
        }
        if (prev) prev.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
        if (next) next.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: "smooth" }); });
        track.addEventListener("scroll", sync, { passive: true });
        sync();
      })(sliders[i]);
    }
  }

  function statusOptionsHtml(selected) {
    var current = isDefaultStatus(selected) ? "" : String(selected || "");
    var options = [
      ["", "Coming Soon & Active"],
      ["Coming Soon", "Coming Soon"],
      ["Active", "Active"],
      ["Active Under Contract", "Active Under Contract"],
      ["Pending", "Pending"],
      ["Sold", "Sold"]
    ];
    return options.map(function (pair) {
      return '<option value="' + esc(pair[0]) + '"' + (pair[0] === current ? " selected" : "") + ">" + esc(pair[1]) + "</option>";
    }).join("");
  }

  function bindFilterPopover(form) {
    if (!form || form._filtersBound) return;
    form._filtersBound = true;
    var toggle = form.querySelector(".idx-filters-toggle");
    var pop = form.querySelector(".idx-filters-pop");
    if (!toggle || !pop) return;
    function setOpen(open) {
      pop.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      form.classList.toggle("filters-open", open);
    }
    toggle.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(pop.hidden);
    });
    document.addEventListener("click", function (e) {
      if (!form.classList.contains("filters-open")) return;
      if (form.contains(e.target)) return;
      setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
    form.addEventListener("submit", function () { setOpen(false); });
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
    if (Array.isArray(raw.photos)) photos = raw.photos.filter(Boolean).map(httpsUrl);
    else if (Array.isArray(raw.Media)) {
      raw.Media.slice().sort(function (a, b) {
        return (Number(a && a.Order) || 0) - (Number(b && b.Order) || 0);
      }).forEach(function (m) {
        if (m && (m.MediaURL || m.mediaURL)) photos.push(httpsUrl(m.MediaURL || m.mediaURL));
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
      coListAgentFullName: raw.CoListAgentFullName || raw.coListAgentFullName || "",
      coListAgentStateLicense: raw.CoListAgentStateLicense || raw.coListAgentStateLicense || "",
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
      if (!officeOnly && !listingMatchesStatus(listing, query.status)) return false;
      if (officeOnly && query.status && !listingMatchesStatus(listing, query.status)) return false;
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
      view: p.get("view") || "",
      locked: p.get("locked") || (lockedRecord() ? "1" : "")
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
        listings: filterListings(pack.listings, { officeOnly: true, sort: "newest" }).slice(0, 12)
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

  function copyQuery(query) {
    var out = {};
    Object.keys(query || {}).forEach(function (key) { out[key] = query[key]; });
    return out;
  }

  function workerStatus(status) {
    var value = String(status || "").trim();
    if (/^active under contract$/i.test(value) || /^under contract$/i.test(value)) return "Under Contract";
    if (/^sold$/i.test(value) || /^closed$/i.test(value)) return "Sold";
    return value;
  }

  function liveSearchCollect(query) {
    var collected = [];
    var lastUpdated = "";
    var mode = "live";
    var request = copyQuery(query);
    var want = Math.max(24, Number(query && query.limit) || 24);
    if (request.status) request.status = workerStatus(request.status);
    function take(skip) {
      return liveSearchPage(request, skip).then(function (data) {
        mode = data.mode || "live";
        lastUpdated = data.lastUpdated || lastUpdated;
        var page = (data.listings || []).map(normalize).filter(Boolean);
        if (!query.type) page = page.filter(pricedHome);
        page = page.filter(function (listing) { return listingMatchesStatus(listing, query.status); });
        collected = collected.concat(page);
        var rawLen = (data.listings || []).length;
        var exhausted = rawLen < 40 || skip >= 2000;
        if (collected.length >= want || exhausted) {
          return {
            mode: mode,
            lastUpdated: lastUpdated,
            listings: collected,
            hasMore: !exhausted && (collected.length >= want || rawLen >= 40)
          };
        }
        return take(skip + 40);
      });
    }
    return take(0);
  }

  function mergeSearchPacks(packs, query) {
    var seen = {};
    var listings = [];
    var lastUpdated = "";
    var mode = "live";
    (packs || []).forEach(function (pack) {
      if (!pack) return;
      mode = pack.mode || mode;
      if (pack.lastUpdated) lastUpdated = pack.lastUpdated;
      (pack.listings || []).forEach(function (listing) {
        var id = listing.listingId || listing.listingKey;
        if (id && seen[id]) return;
        if (id) seen[id] = true;
        listings.push(listing);
      });
    });
    listings = filterListings(listings, query);
    var hasMore = (packs || []).some(function (pack) { return pack && pack.hasMore; });
    return { mode: mode, lastUpdated: lastUpdated, listings: listings, hasMore: hasMore };
  }

  function search(query) {
    query = query || {};
    if (isDemo()) return demoSearch(query);
    var run;
    if (isDefaultStatus(query.status)) {
      var activeQuery = copyQuery(query);
      var soonQuery = copyQuery(query);
      activeQuery.status = "Active";
      soonQuery.status = "Coming Soon";
      run = Promise.all([liveSearchCollect(activeQuery), liveSearchCollect(soonQuery)]).then(function (packs) {
        return mergeSearchPacks(packs, query);
      });
    } else {
      run = liveSearchCollect(query).then(function (pack) {
        pack.listings = filterListings(pack.listings, query);
        pack.hasMore = !!pack.hasMore || pack.listings.length >= (Number(query.limit) || 24);
        return pack;
      });
    }
    return run.catch(function () {
      return demoSearch(query);
    });
  }

  function dreKey(value) {
    return String(value == null ? "" : value).replace(/\D/g, "").replace(/^0+/, "");
  }

  function sortAgentListings(listings) {
    var rank = { soon: 0, active: 1, contract: 2 };
    function stamp(listing) {
      return Date.parse(listing.onMarketTimestamp || listing.listingContractDate || listing.modificationTimestamp || "") || 0;
    }
    return listings.slice().sort(function (a, b) {
      var ra = rank[statusKey(a)], rb = rank[statusKey(b)];
      if (ra == null) ra = 9;
      if (rb == null) rb = 9;
      return (ra - rb) || (stamp(b) - stamp(a));
    });
  }

  /* Every Active / Coming Soon / Under Contract listing where this agent is the
     listing or co-listing agent, by the agent's own DRE, regardless of which
     brokerage office the listing sits under in CRMLS. */
  function agentListings(dre) {
    var digits = String(dre == null ? "" : dre).replace(/\D/g, "");
    if (isDemo() || !digits) return featured();
    return loadJson(liveUrl("/agent-listings", { dre: digits })).then(function (data) {
      if (!data || data.ok === false) throw new Error("agent-listings");
      return {
        mode: data.mode || "live",
        lastUpdated: data.lastUpdated,
        listings: (data.listings || []).map(normalize).filter(Boolean)
      };
    }).catch(function () {
      return featured();
    });
  }

  /* DREs of every public ENESMA agent (roster), never the brokerage DRE. */
  function rosterDres() {
    var out = [];
    (window.ENESMA_AGENTS || []).forEach(function (agent) {
      var d = String((agent && agent.dre) || "").replace(/\D/g, "");
      if (!/^\d{6,10}$/.test(d) || d.replace(/^0+/, "") === "2452262") return;
      if (out.indexOf(d) === -1) out.push(d);
    });
    return out.slice(0, 25);
  }

  /* featured(dres): optional array of agent DREs, or true / "agents" to use every
     roster agent DRE. With DREs, /featured also returns listings where an ENESMA
     agent is the listing or co-listing agent under another brokerage office. */
  function featured(dres) {
    if (isDemo()) return demoFeatured();
    var list = (dres === true || dres === "agents") ? rosterDres() : (Array.isArray(dres) ? dres : []);
    var clean = [];
    list.forEach(function (v) {
      var d = String(v || "").replace(/\D/g, "");
      if (/^\d{6,10}$/.test(d) && clean.indexOf(d) === -1) clean.push(d);
    });
    var query = clean.length ? { dres: clean.slice(0, 25).join(",") } : {};
    return loadJson(liveUrl("/featured", query)).then(function (data) {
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
    }, 12000);
  }

  window.ENESMA_IDX = {
    cfg: cfg,
    root: root,
    esc: esc,
    params: params,
    agentScope: agentScope,
    lockedRecord: lockedRecord,
    lockedAgentFallback: lockedAgentFallback,
    findAgent: findAgent,
    firstName: firstName,
    formatPhone: formatPhone,
    telHref: telHref,
    isDefaultStatus: isDefaultStatus,
    listingMatchesStatus: listingMatchesStatus,
    myListingStatus: myListingStatus,
    featuredHomeStatus: featuredHomeStatus,
    isInHouseListing: isInHouseListing,
    searchIconHtml: searchIconHtml,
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
    httpsUrl: httpsUrl,
    displayAddress: displayAddress,
    streetLine: streetLine,
    cityLine: cityLine,
    listingHref: listingHref,
    searchHref: searchHref,
    formatWhen: formatWhen,
    attributionLabel: attributionLabel,
    attributionHtml: attributionHtml,
    detailAttributionHtml: detailAttributionHtml,
    disclaimerHtml: disclaimerHtml,
    placeDisclaimer: placeDisclaimer,
    cardHtml: cardHtml,
    seeAllTileHtml: seeAllTileHtml,
    seeAllLinkHtml: seeAllLinkHtml,
    sliderHtml: sliderHtml,
    bindSliders: bindSliders,
    statusOptionsHtml: statusOptionsHtml,
    bindFilterPopover: bindFilterPopover,
    queryFromLocation: queryFromLocation,
    search: search,
    featured: featured,
    rosterDres: rosterDres,
    agentListings: agentListings,
    sortAgentListings: sortAgentListings,
    dreKey: dreKey,
    listingByMls: listingByMls,
    whenRoster: whenRoster
  };
})();
