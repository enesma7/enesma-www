/* Agent website: persist attribution, embedded IDX search, sold history, direct contact. */
(function () {
  var IDX = window.ENESMA_IDX;
  if (!IDX) return;

  function $(id) { return document.getElementById(id); }

  var soldState = {
    slug: "",
    page: 0,
    listings: [],
    total: 0,
    hasMore: false,
    loading: false,
    updatedAt: "",
    req: 0
  };

  function currentAgent() {
    var slug = IDX.agentScope();
    return slug ? IDX.findAgent(slug) : null;
  }

  function mine(listing, agent) {
    if (!listing || !agent) return false;
    var dre = String(agent.dre || "").replace(/\D/g, "");
    var listingDre = String(listing.listAgentStateLicense || "").replace(/\D/g, "");
    if (dre && listingDre && dre === listingDre) return true;
    var name = String(agent.name || "").trim().toLowerCase();
    var listingName = String(listing.listAgentFullName || "").trim().toLowerCase();
    return !!(name && listingName && listingName === name);
  }

  function readQuery() {
    return {
      q: ($("agent-idx-q") || {}).value || "",
      minPrice: ($("agent-idx-min") || {}).value || "",
      maxPrice: ($("agent-idx-max") || {}).value || "",
      beds: ($("agent-idx-beds") || {}).value || "",
      baths: ($("agent-idx-baths") || {}).value || "",
      type: ($("agent-idx-type") || {}).value || "",
      sort: ($("agent-idx-sort") || {}).value || "newest",
      agent: IDX.agentScope()
    };
  }

  function renderSite() {
    var agent = currentAgent();
    if (!agent || !$("agent-idx-form")) return;
    IDX.rememberAgent(agent);
    var viewAll = $("agent-view-all");
    if (viewAll) viewAll.setAttribute("href", IDX.searchHref(readQuery()));

    var query = readQuery();
    Promise.all([
      IDX.featured(),
      IDX.search(query)
    ]).then(function (packs) {
      var office = (packs[0].listings || []).filter(function (listing) { return mine(listing, agent); });
      var results = packs[1].listings || [];
      var myWrap = $("agent-my-listings");
      var myGrid = $("agent-my-grid");
      if (office.length && myWrap && myGrid) {
        myWrap.hidden = false;
        myGrid.innerHTML = office.map(function (listing) { return IDX.cardHtml(listing); }).join("");
      } else if (myWrap) {
        myWrap.hidden = true;
      }
      var grid = $("agent-search-grid");
      if (grid) {
        grid.innerHTML = results.length
          ? results.slice(0, 6).map(function (listing) { return IDX.cardHtml(listing); }).join("")
          : '<p class="idx-empty">No listings match those filters.</p>';
      }
      var note = $("agent-idx-note");
      if (note) note.innerHTML = IDX.disclaimerHtml(packs[1]);
      if (viewAll) viewAll.setAttribute("href", IDX.searchHref(query));
    }).catch(function () {
      var grid = $("agent-search-grid");
      if (grid) grid.innerHTML = '<p class="idx-empty">Listings could not be loaded.</p>';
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
    var hero = $("agent-sold-hero");
    if (wrap) wrap.hidden = true;
    if (hero) hero.hidden = true;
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

  function roleLabel(role) {
    if (role === "seller") return "Represented Seller";
    if (role === "buyer") return "Represented Buyer";
    if (role === "both") return "Represented Seller & Buyer";
    return "";
  }

  function soldHref(listing, agent) {
    var mls = (listing && (listing.mlsId || listing.listingId)) || "";
    return IDX.root() + "homes/listing/?mls=" + encodeURIComponent(mls) + "&agent=" + encodeURIComponent(agent.slug);
  }

  function sortSold(list) {
    return (list || []).slice().sort(function (a, b) {
      return Number(b.closePrice || 0) - Number(a.closePrice || 0);
    });
  }

  function soldCardHtml(listing, agent) {
    var photo = listing.photo || ((listing.photos || [])[0]) || "";
    var street = listing.address || "";
    var city = [listing.city, listing.state, listing.postalCode].filter(Boolean).join(", ");
    var role = roleLabel(listing.agentRole);
    var listingDre = listing.listingAgentDre ? " (DRE# " + listing.listingAgentDre + ")" : "";
    var when = soldWhen(listing.closeDate);
    return (
      '<article class="idx-card idx-card-sold">' +
        '<a class="idx-card-link" href="' + IDX.esc(soldHref(listing, agent)) + '">' +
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
            (role ? '<div class="idx-role-pill">' + IDX.esc(role) + "</div>" : "") +
            '<div class="idx-attr">' +
              '<div class="idx-attr-line"><b>Listing Agent:</b> ' + IDX.esc(listing.listingAgent || "Listing agent") + IDX.esc(listingDre) + "</div>" +
              '<div class="idx-attr-line"><b>Listing Office:</b> ' + IDX.esc(listing.listingOffice || "Listing office") + "</div>" +
              '<div class="idx-attr-line">Advertised by ' + IDX.esc((IDX.cfg && IDX.cfg.advertisingBroker) || "ENESMA Realty") + "</div>" +
            "</div>" +
          "</div>" +
        "</a>" +
      "</article>"
    );
  }

  function renderSold(agent) {
    var wrap = $("agent-sold");
    var grid = $("agent-sold-grid");
    var count = $("agent-sold-count");
    var more = $("agent-sold-more");
    var note = $("agent-sold-note");
    var hero = $("agent-sold-hero");
    if (!wrap || !grid) return;
    if (!soldState.listings.length) {
      hideSold();
      return;
    }
    wrap.hidden = false;
    grid.innerHTML = soldState.listings.map(function (listing) {
      return soldCardHtml(listing, agent);
    }).join("");
    var total = soldState.total || soldState.listings.length;
    var label = total + " Closed Sale" + (total === 1 ? "" : "s") + " · Highest to Lowest";
    if (count) count.textContent = label;
    if (more) {
      more.hidden = !soldState.hasMore;
      more.disabled = !!soldState.loading;
      more.textContent = soldState.loading ? "Loading…" : "Load More Sold Properties";
    }
    if (note) note.innerHTML = IDX.disclaimerHtml({ lastUpdated: soldState.updatedAt, mode: "live" });
    if (hero) {
      hero.hidden = false;
      hero.textContent = total + " Closed Sale" + (total === 1 ? "" : "s");
    }
  }

  function fetchSold(agent, page) {
    var cfg = IDX.cfg || window.ENESMA_IDX_CONFIG || {};
    var base = String(cfg.idxApiBase || "").replace(/\/+$/, "");
    var dre = dreDigits(agent);
    if (!base || !dre) return Promise.resolve(null);
    return fetch(base + "/agent-sold?dre=" + encodeURIComponent(dre) + "&limit=12&page=" + encodeURIComponent(page), {
      credentials: "omit"
    }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    });
  }

  function loadSold(agent, page) {
    if (!agent) return;
    if (!dreDigits(agent)) {
      hideSold();
      return;
    }
    if (soldState.loading && page > 1) return;
    soldState.loading = true;
    var req = ++soldState.req;
    var more = $("agent-sold-more");
    if (more && page > 1) {
      more.disabled = true;
      more.textContent = "Loading…";
    }
    fetchSold(agent, page).then(function (pack) {
      if (req !== soldState.req) return;
      soldState.loading = false;
      if (!pack || pack.ok === false) {
        if (page === 1) hideSold();
        else renderSold(agent);
        return;
      }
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
      soldState.listings = sortSold(soldState.listings);
      soldState.page = pack.page || page;
      soldState.total = pack.total != null ? Number(pack.total) : soldState.listings.length;
      soldState.hasMore = !!pack.hasMore;
      soldState.updatedAt = pack.updatedAt || pack.lastUpdated || "";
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

  function bindSold(agent) {
    var more = $("agent-sold-more");
    if (!more || more._bound) return;
    more._bound = true;
    more.addEventListener("click", function () {
      if (!soldState.hasMore || soldState.loading) return;
      loadSold(agent, (soldState.page || 1) + 1);
    });
  }

  function startSold(agent) {
    var grid = $("agent-sold-grid");
    if (!grid) return;
    bindSold(agent);
    if (soldState.slug === agent.slug && (grid.children.length || soldState.loading)) {
      if (grid.children.length) renderSold(agent);
      return;
    }
    soldState.slug = agent.slug;
    soldState.page = 0;
    soldState.listings = [];
    soldState.total = 0;
    soldState.hasMore = false;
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
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          renderSite();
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
