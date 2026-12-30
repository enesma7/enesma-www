/* Agent website: persist attribution, embedded IDX search, sold history, direct contact. */
(function () {
  var IDX = window.ENESMA_IDX;
  if (!IDX) return;

  var SLIDER_MAX = 10;

  function $(id) { return document.getElementById(id); }

  var soldState = {
    slug: "",
    page: 0,
    listings: [],
    total: 0,
    hasMore: false,
    loading: false,
    expanded: false,
    updatedAt: "",
    req: 0
  };

  var mineState = {
    listings: [],
    expanded: false
  };

  function currentAgent() {
    var slug = IDX.agentScope();
    return slug ? IDX.findAgent(slug) : null;
  }

  function dreKey(value) {
    return String(value == null ? "" : value).replace(/\D/g, "").replace(/^0+/, "");
  }

  function mine(listing, agent) {
    if (!listing || !agent) return false;
    var dre = dreKey(agent.dre);
    var listingDre = dreKey(listing.listAgentStateLicense);
    var coDre = dreKey(listing.coListAgentStateLicense);
    if (dre && listingDre && dre === listingDre) return true;
    if (dre && coDre && dre === coDre) return true;
    var name = String(agent.name || "").trim().toLowerCase();
    var listingName = String(listing.listAgentFullName || "").trim().toLowerCase();
    return !!(name && listingName && listingName === name);
  }

  function readQuery() {
    var status = ($("agent-idx-status") || {}).value || "";
    return {
      q: ($("agent-idx-q") || {}).value || "",
      minPrice: ($("agent-idx-min") || {}).value || "",
      maxPrice: ($("agent-idx-max") || {}).value || "",
      beds: ($("agent-idx-beds") || {}).value || "",
      baths: ($("agent-idx-baths") || {}).value || "",
      type: ($("agent-idx-type") || {}).value || "",
      status: IDX.isDefaultStatus(status) ? "" : status,
      sort: ($("agent-idx-sort") || {}).value || "newest",
      agent: IDX.agentScope()
    };
  }

  function compactCard(listing) {
    return IDX.cardHtml(listing, { compact: true });
  }

  function featuredSearchHref(agent, query) {
    var q = new URLSearchParams();
    query = query || {};
    ["q", "minPrice", "maxPrice", "beds", "baths", "type", "status", "sort"].forEach(function (key) {
      if (query[key]) q.set(key, query[key]);
    });
    if (agent && agent.slug) q.set("agent", agent.slug);
    if (IDX.lockedRecord && IDX.lockedRecord()) {
      q.set("locked", "1");
      if (!q.get("view")) q.set("view", "list");
    }
    var path = (IDX.cfg && IDX.cfg.searchPath) || "homes/";
    var s = q.toString();
    return IDX.root() + path + (s ? "?" + s : "");
  }

  function renderFeaturedHomes(agent, listings, query) {
    var grid = $("agent-search-grid");
    if (!grid) return;
    listings = listings || [];
    if (!listings.length) {
      grid.innerHTML = '<p class="idx-empty">No listings match those filters.</p>';
      return;
    }
    var shown = listings.slice(0, SLIDER_MAX);
    var html = shown.map(compactCard).join("");
    if (listings.length > SLIDER_MAX) {
      html += IDX.seeAllLinkHtml(featuredSearchHref(agent, query), listings.length - SLIDER_MAX);
    }
    grid.innerHTML = IDX.sliderHtml(html);
    IDX.bindSliders(grid);
  }

  function renderMine(agent) {
    var myWrap = $("agent-my-listings");
    var myGrid = $("agent-my-grid");
    var myAll = $("agent-my-all");
    if (!myWrap || !myGrid) return;
    var listings = mineState.listings || [];
    if (!listings.length) {
      myWrap.hidden = true;
      myGrid.innerHTML = "";
      if (myAll) {
        myAll.hidden = true;
        myAll.innerHTML = "";
      }
      return;
    }
    myWrap.hidden = false;
    if (mineState.expanded) {
      myGrid.innerHTML = "";
      myGrid.hidden = true;
      if (myAll) {
        myAll.hidden = false;
        myAll.innerHTML = listings.map(compactCard).join("");
      }
      return;
    }
    myGrid.hidden = false;
    if (myAll) {
      myAll.hidden = true;
      myAll.innerHTML = "";
    }
    var shown = listings.slice(0, SLIDER_MAX);
    var html = shown.map(compactCard).join("");
    if (listings.length > SLIDER_MAX) html += IDX.seeAllTileHtml(listings.length - SLIDER_MAX);
    myGrid.innerHTML = IDX.sliderHtml(html);
    IDX.bindSliders(myGrid);
    var see = myGrid.querySelector("[data-see-all]");
    if (see) see.addEventListener("click", function () {
      mineState.expanded = true;
      renderMine(agent);
    });
  }

  function renderSite() {
    var agent = currentAgent();
    if (!agent || !$("agent-idx-form")) return;
    IDX.rememberAgent(agent);

    var query = readQuery();
    Promise.all([
      IDX.agentListings(agent.dre).catch(function () { return { listings: [] }; }),
      IDX.search(query),
      IDX.featured().catch(function () { return { listings: [] }; })
    ]).then(function (packs) {
      var seen = {};
      var mineList = [];
      (packs[0].listings || []).concat(packs[2].listings || []).forEach(function (listing) {
        if (!mine(listing, agent) || !IDX.myListingStatus(listing)) return;
        var key = String(listing.listingId || listing.listingKey || "");
        if (key && seen[key]) return;
        if (key) seen[key] = true;
        mineList.push(listing);
      });
      mineState.listings = IDX.sortAgentListings(mineList);
      mineState.expanded = false;
      renderMine(agent);
      var results = (packs[1].listings || []).filter(function (listing) {
        return IDX.listingMatchesStatus(listing, query.status);
      });
      /* Default Featured Homes on an agent page: never repeat this agent's own
         listings (they are already in My Listings). Active searches/filters stay
         complete, including the agent's own listings when they match. */
      var filtered = ["q", "minPrice", "maxPrice", "beds", "baths", "type", "status"].some(function (key) {
        return !!String(query[key] || "").trim();
      });
      if (!filtered) {
        var mineIds = {};
        (mineState.listings || []).forEach(function (listing) {
          [listing.listingId, listing.listingKey].forEach(function (id) {
            if (id) mineIds[String(id)] = true;
          });
        });
        results = results.filter(function (listing) {
          if (mine(listing, agent)) return false;
          var ids = [listing.listingId, listing.listingKey].filter(Boolean).map(String);
          return !ids.some(function (id) { return mineIds[id]; });
        });
      }
      renderFeaturedHomes(agent, results, query);
      IDX.placeDisclaimer(packs[1]);
    }).catch(function () {
      var grid = $("agent-search-grid");
      if (grid) grid.innerHTML = '<p class="idx-empty">Listings could not be loaded.</p>';
      IDX.placeDisclaimer({});
    });
  }

  function bindContact(agent) {
    var form = $("agent-contact-form");
    if (!form || form._bound) return;
    form._bound = true;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = $("agent-lead-status");
      var honeypot = form.querySelector('input[name="website"]');
      if (honeypot && honeypot.value) return;
      var name = $("agent-lead-name").value.trim();
      var phone = $("agent-lead-phone").value.trim();
      var email = $("agent-lead-email").value.trim();
      if (!name || phone.replace(/\D/g, "").length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !$("agent-lead-consent").checked) {
        status.hidden = false;
        status.textContent = "Please complete name, phone, email, and consent.";
        return;
      }
      var btn = form.querySelector("button");
      btn.disabled = true;
      btn.textContent = "Sending…";
      status.hidden = false;
      status.textContent = "Sending…";
      var payload = {
        agentId: agent.id || "",
        agentSlug: agent.slug,
        agentName: agent.name,
        agentEmail: agent.email || "",
        agentDre: agent.dre || "",
        leadName: name,
        leadEmail: email,
        leadPhone: phone,
        message: $("agent-lead-msg").value.trim(),
        preferredTime: "",
        inquiryType: "agent_contact",
        property: null,
        sourceUrl: window.location.href,
        website: ""
      };
      window.ENESMA_IDX_LEAD.postLead(payload).then(function () {
        status.className = "idx-form-note idx-form-ok";
        status.textContent = "Sent directly to " + agent.name + ".";
        btn.textContent = "Sent";
      });
    });
  }

  function dreDigits(agent) {
    return String((agent && agent.dre) || "").replace(/\D/g, "");
  }

  function hideSold() {
    var wrap = $("agent-sold");
    if (wrap) wrap.hidden = true;
  }

  function soldWhen(iso) {
    var raw = String(iso || "");
    var match = raw.match(/^(\d{4})-(\d{2})/);
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (match) return "Sold " + months[Number(match[2]) - 1] + " " + match[1];
    var date = new Date(raw);
    if (isNaN(date.getTime())) return "";
    return "Sold " + date.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  }

  function soldHref(listing, agent) {
    var mls = (listing && (listing.mlsId || listing.listingId)) || "";
    var href = IDX.root() + "homes/listing/?mls=" + encodeURIComponent(mls) + "&agent=" + encodeURIComponent(agent.slug);
    if (IDX.lockedRecord && IDX.lockedRecord()) href += "&locked=1";
    return href;
  }

  function sortSold(list) {
    return (list || []).slice().sort(function (a, b) {
      return Number(b.closePrice || 0) - Number(a.closePrice || 0);
    });
  }

  function soldMls(item) {
    return String((item && (item.mlsId || item.listingId)) || "").trim().toUpperCase();
  }

  function soldAddressKey(item) {
    var street = String((item && (item.address || item.unparsedAddress || item.streetAddress)) || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\b(street|st|avenue|ave|boulevard|blvd|drive|dr|road|rd|court|ct|lane|ln|way|place|pl)\b/g, "")
      .replace(/\s+/g, " ")
      .trim();
    var city = String((item && item.city) || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    var date = String((item && item.closeDate) || "").slice(0, 10);
    var price = String(Math.round(Number(item && item.closePrice) || 0));
    if (!street || !city || !date || price === "0") return "";
    return street + "|" + city + "|" + date + "|" + price;
  }

  function soldRichness(item) {
    if (!item) return 0;
    var score = 0;
    if (item.photo || ((item.photos || [])[0])) score += 4;
    if (item.beds != null && item.beds !== "") score += 2;
    if (item.baths != null && item.baths !== "") score += 2;
    if (item.sqft) score += 1;
    if (item.address) score += 1;
    if (/^https:\/\//i.test(String(item.photo || (item.photos || [])[0] || ""))) score += 1;
    return score;
  }

  function isLeaseSold(item) {
    var kind = String((item && (item.propertyType || item.propertySubType)) || "").toLowerCase();
    if (/lease|rental|rented/.test(kind)) return true;
    var price = Number(item && item.closePrice);
    return isFinite(price) && price > 0 && price < 20000;
  }

  function isJunkSold(item) {
    var address = String((item && (item.address || item.unparsedAddress)) || "").trim();
    var city = String((item && item.city) || "").trim();
    var state = String((item && (item.state || item.stateOrProvince)) || "").trim().toUpperCase();
    var blob = (address + " " + city + " " + state).toUpperCase();
    if (/GREECE|ARGOSTOLI|ANTHOUSON|KEFALONIA/.test(blob)) return true;
    if (state && state !== "CA" && state !== "CALIFORNIA") return true;
    if (/^0+(\s+0+)*$/.test(address) || /000000/.test(address)) return true;
    if (/^0\s+VACANT LAND$/i.test(address)) return true;
    if (!address && !city) return true;
    return false;
  }

  function soldPhoto(item) {
    var photo = (item && (item.photo || ((item.photos || [])[0]))) || "";
    return IDX.httpsUrl ? IDX.httpsUrl(photo) : photo;
  }

  function dedupeSold(list) {
    var byMls = {};
    var byAddr = {};
    var out = [];
    (list || []).forEach(function (item) {
      if (!item || isLeaseSold(item) || isJunkSold(item)) return;
      var mls = soldMls(item);
      var addr = soldAddressKey(item);
      var existing = (mls && byMls[mls]) || (addr && byAddr[addr]) || null;
      if (existing) {
        if (soldRichness(item) > soldRichness(existing)) {
          var idx = out.indexOf(existing);
          if (idx !== -1) out[idx] = item;
          if (mls) byMls[mls] = item;
          if (addr) byAddr[addr] = item;
          var oldMls = soldMls(existing);
          var oldAddr = soldAddressKey(existing);
          if (oldMls) byMls[oldMls] = item;
          if (oldAddr) byAddr[oldAddr] = item;
        }
        return;
      }
      out.push(item);
      if (mls) byMls[mls] = item;
      if (addr) byAddr[addr] = item;
    });
    return out;
  }

  function soldCardHtml(listing, agent) {
    var photo = soldPhoto(listing);
    var street = listing.address || "";
    var city = [listing.city, listing.state, listing.postalCode].filter(Boolean).join(", ");
    var when = soldWhen(listing.closeDate);
    var soldMls = listing.mlsId || listing.listingId || "";
    var soldUrl = soldHref(listing, agent);
    return (
      '<article class="idx-card idx-card-sold idx-card-compact">' +
        '<button type="button" class="idx-heart" data-fav-heart data-mls="' + IDX.esc(soldMls) + '" data-address="' + IDX.esc(street + (city ? ", " + city : "")) + '" data-price="' + IDX.esc(listing.closePrice != null ? listing.closePrice : "") + '" data-url="' + IDX.esc(soldUrl) + '" aria-pressed="false" aria-label="Save Favorite"></button>' +
        '<a class="idx-card-link" href="' + IDX.esc(soldUrl) + '">' +
          '<div class="idx-ph">' +
            (photo ? '<img src="' + IDX.esc(photo) + '" alt="" loading="lazy" decoding="async">' : "") +
            '<span class="idx-pill idx-pill-sold-gold">SOLD</span>' +
          "</div>" +
          '<div class="idx-cb">' +
            '<div class="idx-price">' + IDX.esc(IDX.money(listing.closePrice)) + "</div>" +
            (when ? '<div class="idx-sold-when">' + IDX.esc(when) + "</div>" : "") +
            '<div class="idx-addr">' + IDX.esc(street) + (city ? "<br>" + IDX.esc(city) : "") + "</div>" +
            '<div class="idx-facts">' +
              (listing.beds != null && listing.beds !== "" ? "<div><b>" + IDX.esc(listing.beds) + "</b> <span>bd</span></div>" : "") +
              (listing.baths != null && listing.baths !== "" ? "<div><b>" + IDX.esc(listing.baths) + "</b> <span>ba</span></div>" : "") +
              (listing.sqft ? "<div><b>" + IDX.esc(Number(listing.sqft).toLocaleString("en-US")) + "</b> <span>sqft</span></div>" : "") +
            "</div>" +
          "</div>" +
        "</a>" +
      "</article>"
    );
  }

  function renderSold(agent) {
    var wrap = $("agent-sold");
    var grid = $("agent-sold-grid");
    var all = $("agent-sold-all");
    if (!wrap || !grid) return;
    if (!soldState.listings.length) {
      hideSold();
      return;
    }
    wrap.hidden = false;
    var listings = sortSold(soldState.listings);
    soldState.listings = listings;
    if (soldState.expanded) {
      grid.innerHTML = "";
      grid.hidden = true;
      if (all) {
        all.hidden = false;
        all.innerHTML = listings.map(function (listing) { return soldCardHtml(listing, agent); }).join("");
      }
    } else {
      grid.hidden = false;
      if (all) {
        all.hidden = true;
        all.innerHTML = "";
      }
      var shown = listings.slice(0, SLIDER_MAX);
      var html = shown.map(function (listing) { return soldCardHtml(listing, agent); }).join("");
      var total = soldState.total || listings.length;
      if (total > SLIDER_MAX || listings.length > SLIDER_MAX || soldState.hasMore) {
        html += IDX.seeAllTileHtml(Math.max(0, total - SLIDER_MAX));
      }
      grid.innerHTML = IDX.sliderHtml(html);
      IDX.bindSliders(grid);
      var see = grid.querySelector("[data-see-all]");
      if (see) see.addEventListener("click", function () { expandSold(agent); });
    }
    IDX.placeDisclaimer({ lastUpdated: soldState.updatedAt, mode: "live" });
  }

  function fetchSold(agent, page) {
    var cfg = IDX.cfg || window.ENESMA_IDX_CONFIG || {};
    var base = String(cfg.idxApiBase || "").replace(/\/+$/, "");
    var dre = dreDigits(agent);
    if (!base || !dre) return Promise.resolve(null);
    return fetch(base + "/agent-sold?dre=" + encodeURIComponent(dre) + "&limit=24&page=" + encodeURIComponent(page), {
      credentials: "omit"
    }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    });
  }

  function ingestSold(pack, page) {
    var incoming = Array.isArray(pack.listings) ? pack.listings : [];
    if (page === 1) soldState.listings = [];
    var seen = {};
    soldState.listings.forEach(function (item) {
      var id = item && (item.mlsId || item.listingId);
      if (id) seen[id] = true;
    });
    incoming.forEach(function (item) {
      if (!item) return;
      var id = item.mlsId || item.listingId;
      if (id && seen[id]) return;
      if (id) seen[id] = true;
      soldState.listings.push(item);
    });
    soldState.listings = sortSold(dedupeSold(soldState.listings));
    soldState.page = pack.page || page;
    soldState.total = pack.total != null ? Number(pack.total) : soldState.listings.length;
    soldState.hasMore = !!pack.hasMore;
    soldState.updatedAt = pack.updatedAt || pack.lastUpdated || soldState.updatedAt || "";
  }

  function loadSold(agent, page) {
    if (!agent) return Promise.resolve();
    if (!dreDigits(agent)) {
      hideSold();
      return Promise.resolve();
    }
    if (soldState.loading && page > 1) return Promise.resolve();
    soldState.loading = true;
    var req = ++soldState.req;
    return fetchSold(agent, page).then(function (pack) {
      if (req !== soldState.req) return;
      soldState.loading = false;
      if (!pack || pack.ok === false) {
        if (page === 1) hideSold();
        else renderSold(agent);
        return;
      }
      ingestSold(pack, page);
      if (!soldState.listings.length) {
        hideSold();
        return;
      }
      renderSold(agent);
    }).catch(function () {
      if (req !== soldState.req) return;
      soldState.loading = false;
      if (page === 1) hideSold();
      else renderSold(agent);
    });
  }

  function expandSold(agent) {
    soldState.expanded = true;
    function next() {
      if (!soldState.hasMore) {
        renderSold(agent);
        return Promise.resolve();
      }
      return loadSold(agent, (soldState.page || 1) + 1).then(next);
    }
    if (soldState.listings.length >= (soldState.total || 0) && !soldState.hasMore) {
      renderSold(agent);
      return;
    }
    soldState.loading = false;
    next();
  }

  function startSold(agent) {
    var grid = $("agent-sold-grid");
    if (!grid) return;
    if (soldState.slug === agent.slug && (grid.children.length || soldState.loading || soldState.listings.length)) {
      if (soldState.listings.length) renderSold(agent);
      return;
    }
    soldState.slug = agent.slug;
    soldState.page = 0;
    soldState.listings = [];
    soldState.total = 0;
    soldState.hasMore = false;
    soldState.expanded = false;
    soldState.updatedAt = "";
    hideSold();
    loadSold(agent, 1);
  }

  function start() {
    IDX.whenRoster(function () {
      var agent = currentAgent();
      if (!agent || !$("agent-idx-form")) return;
      IDX.rememberAgent(agent);
      var form = $("agent-idx-form");
      if (form && !form._bound) {
        form._bound = true;
        IDX.bindFilterPopover(form);
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          renderSite();
        });
        ["agent-idx-status", "agent-idx-sort", "agent-idx-type", "agent-idx-beds", "agent-idx-baths", "agent-idx-min", "agent-idx-max"].forEach(function (id) {
          var el = $(id);
          if (el) el.addEventListener("change", renderSite);
        });
      }
      bindContact(agent);
      renderSite();
      startSold(agent);
    });
  }

  window.addEventListener("enesma-agent-site", start);
  window.addEventListener("enesma-roster", start);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
