/* /homes/ search, filters, URL params, Leaflet map. */
(function () {
  var IDX = window.ENESMA_IDX;
  if (!IDX) return;

  var map, markers = [];
  var PAGE_SIZE = 24;
  var shownCount = PAGE_SIZE;
  var lastPack = null;

  function $(id) { return document.getElementById(id); }

  function readForm() {
    var status = ($("idx-status") || {}).value || "";
    return {
      q: ($("idx-q") || {}).value || "",
      minPrice: ($("idx-min") || {}).value || "",
      maxPrice: ($("idx-max") || {}).value || "",
      beds: ($("idx-beds") || {}).value || "",
      baths: ($("idx-baths") || {}).value || "",
      type: ($("idx-type") || {}).value || "",
      status: IDX.isDefaultStatus(status) ? "" : status,
      sort: ($("idx-sort") || {}).value || "newest",
      agent: IDX.agentScope(),
      view: currentView(),
      locked: (IDX.lockedRecord && IDX.lockedRecord()) ? "1" : ""
    };
  }

  function currentView() {
    var split = $("idx-split");
    if (split && split.classList.contains("map-on")) return "map";
    var q = IDX.params();
    var view = String(q.get("view") || "").toLowerCase();
    if (view === "map") return "map";
    if (view === "list") return "list";
    return (IDX.lockedRecord && IDX.lockedRecord()) ? "list" : "";
  }

  function writeForm(query) {
    if ($("idx-q")) $("idx-q").value = query.q || query.city || query.mls || "";
    if ($("idx-min")) $("idx-min").value = query.minPrice || "";
    if ($("idx-max")) $("idx-max").value = query.maxPrice || "";
    if ($("idx-beds")) $("idx-beds").value = query.beds || "";
    if ($("idx-baths")) $("idx-baths").value = query.baths || "";
    if ($("idx-type")) $("idx-type").value = query.type || "";
    if ($("idx-status")) $("idx-status").value = IDX.isDefaultStatus(query.status) ? "" : (query.status || "");
    if ($("idx-sort")) $("idx-sort").value = query.sort || "newest";
  }

  function pushUrl(query) {
    var q = new URLSearchParams();
    Object.keys(query).forEach(function (key) {
      if (query[key]) q.set(key, query[key]);
    });
    var next = location.pathname + (q.toString() ? "?" + q.toString() : "");
    history.replaceState(null, "", next);
  }

  function ensureMap() {
    if (map || typeof L === "undefined") return map;
    var cfg = (IDX.cfg && IDX.cfg.map) || {};
    map = L.map("idx-map", { scrollWheelZoom: true }).setView(cfg.center || [34.05, -117.55], cfg.zoom || 9);
    L.tileLayer(cfg.tiles || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: cfg.attribution || "&copy; OpenStreetMap &copy; CARTO",
      maxZoom: 19
    }).addTo(map);
    return map;
  }

  function plot(listings) {
    var m = ensureMap();
    if (!m) return;
    markers.forEach(function (mk) { m.removeLayer(mk); });
    markers = [];
    var bounds = [];
    listings.forEach(function (listing) {
      var lat = Number(listing.latitude);
      var lng = Number(listing.longitude);
      if (!isFinite(lat) || !isFinite(lng)) return;
      var mk = L.marker([lat, lng]).addTo(m);
      var credit = IDX.attributionLabel ? IDX.attributionLabel(listing) : "";
      mk.bindPopup(
        "<b>" + IDX.esc(IDX.money(listing.listPrice)) + "</b><br>" +
        IDX.esc(IDX.displayAddress(listing)) + "<br>" +
        (credit ? '<span class="idx-attr-line">Listed by ' + IDX.esc(credit) + "</span><br>" : "") +
        '<a href="' + IDX.esc(IDX.listingHref(listing)) + '">View listing</a>',
        { maxWidth: 240, autoPan: true, autoPanPadding: [20, 20], keepInView: true }
      );
      markers.push(mk);
      bounds.push([lat, lng]);
    });
    if (bounds.length) m.fitBounds(bounds, { padding: [28, 28], maxZoom: 13 });
    setTimeout(function () { m.invalidateSize(); }, 80);
  }

  function ensureMoreButton() {
    var host = $("idx-load-more-wrap");
    if (host) return host;
    var results = document.querySelector(".idx-results");
    if (!results) return null;
    host = document.createElement("div");
    host.id = "idx-load-more-wrap";
    host.className = "idx-load-more-wrap";
    host.innerHTML = '<button type="button" class="idx-go" id="idx-load-more">Load more homes</button>';
    results.appendChild(host);
    host.querySelector("button").addEventListener("click", function () {
      shownCount += PAGE_SIZE;
      run(false);
    });
    return host;
  }

  function render(pack) {
    lastPack = pack;
    var grid = $("idx-results-grid");
    var count = $("idx-count");
    var listings = (pack.listings || []).filter(function (listing) {
      return IDX.listingMatchesStatus(listing, readForm().status);
    });
    var visible = listings.slice(0, shownCount);
    var more = ensureMoreButton();
    if (count) {
      count.textContent = listings.length + (listings.length === 1 ? " home" : " homes") +
        (listings.length > visible.length ? " · showing " + visible.length : "");
    }
    if (!listings.length) grid.innerHTML = '<p class="idx-empty">No listings match those filters.</p>';
    else grid.innerHTML = visible.map(function (listing) { return IDX.cardHtml(listing); }).join("");
    if (more) more.hidden = !(listings.length > visible.length || pack.hasMore);
    IDX.placeDisclaimer(pack);
    plot(visible);
  }

  function run(reset) {
    if (reset !== false) shownCount = PAGE_SIZE;
    var query = readForm();
    pushUrl(query);
    query.limit = Math.max(shownCount, PAGE_SIZE);
    IDX.search(query).then(render).catch(function () {
      $("idx-results-grid").innerHTML = '<p class="idx-empty">Search could not be loaded.</p>';
      IDX.placeDisclaimer({});
    });
  }

  function bind() {
    var form = $("idx-search-form");
    if (!form) return;
    IDX.bindFilterPopover(form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      run(true);
    });
    ["idx-status", "idx-sort", "idx-type", "idx-beds", "idx-baths", "idx-min", "idx-max"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("change", function () { run(true); });
    });
    var split = $("idx-split");
    var listBtn = $("idx-view-list");
    var mapBtn = $("idx-view-map");
    function setView(mapOn, skipUrl) {
      if (!split) return;
      split.classList.toggle("map-on", mapOn);
      split.classList.toggle("view-map", mapOn);
      split.classList.toggle("view-list", !mapOn);
      if (listBtn) listBtn.classList.toggle("off", mapOn);
      if (mapBtn) mapBtn.classList.toggle("off", !mapOn);
      if (mapOn && map) setTimeout(function () { map.invalidateSize(); }, 80);
      if (!skipUrl) pushUrl(readForm());
    }
    if (listBtn) listBtn.addEventListener("click", function () { setView(false); });
    if (mapBtn) mapBtn.addEventListener("click", function () { setView(true); });

    var query = IDX.queryFromLocation();
    if (query.mls && !query.q) {
      location.replace(IDX.listingHref({ listingId: query.mls, listingKey: query.mls }));
      return;
    }
    writeForm(query);
    var locked = !!(IDX.lockedRecord && IDX.lockedRecord());
    var wantMap = query.view === "map";
    var wantList = query.view === "list" || locked;
    if (wantMap) setView(true, true);
    else if (wantList) setView(false, true);
    IDX.whenRoster(function () {
      var agent = IDX.resolveAgent();
      var banner = $("idx-agent-banner");
      if (banner && agent) {
        banner.hidden = false;
        var photo = agent.img || agent.photoUrl || "";
        if (photo && !/^(https?:|\/)/i.test(photo)) photo = IDX.root() + photo;
        var phone = agent.phone ? IDX.formatPhone(agent.phone) : "";
        var tel = agent.phone ? IDX.telHref(agent.phone) : "";
        banner.innerHTML =
          (photo ? '<img src="' + IDX.esc(photo) + '" alt="">' : "") +
          "<div><b>Searching with " + IDX.esc(agent.name) + "</b>" +
          (phone ? "<div>" + (tel ? '<a href="' + IDX.esc(tel) + '">' + IDX.esc(phone) + "</a>" : IDX.esc(phone)) + "</div>" : "") +
          '<div class="idx-agent-banner-links"><a href="' + IDX.esc(IDX.agentSiteHref(agent)) + '">Back to ' + IDX.esc(IDX.firstName(agent)) + "'s Website</a></div></div>";
      }
      run(true);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
