/* Home hero search + Featured Listings (ENESMA office only). */
(function () {
  var IDX = window.ENESMA_IDX;
  if (!IDX) return;

  function $(sel, root) { return (root || document).querySelector(sel); }

  function fillSelect(sel, value) {
    if (sel && value) sel.value = value;
  }

  function collect(form) {
    var q = new URLSearchParams();
    var loc = ($("#idx-q", form) || {}).value || "";
    var tab = form.getAttribute("data-tab") || "buy";
    if (loc.trim()) q.set("q", loc.trim());
    var minPrice = ($("#idx-min", form) || {}).value || "";
    var maxPrice = ($("#idx-max", form) || {}).value || "";
    var beds = ($("#idx-beds", form) || {}).value || "";
    var baths = ($("#idx-baths", form) || {}).value || "";
    var type = ($("#idx-type", form) || {}).value || "";
    var status = ($("#idx-status", form) || {}).value || "";
    if (minPrice) q.set("minPrice", minPrice);
    if (maxPrice) q.set("maxPrice", maxPrice);
    if (beds) q.set("beds", beds);
    if (baths) q.set("baths", baths);
    if (type) q.set("type", type);
    if (status) q.set("status", status);
    else if (tab === "sold") q.set("status", "Sold");
    if (tab === "rent") q.set("type", type || "Residential Lease");
    var agent = IDX.agentScope();
    if (agent) q.set("agent", agent);
    if (IDX.lockedRecord && IDX.lockedRecord()) q.set("locked", "1");
    return q;
  }

  function bindSearch() {
    var form = document.getElementById("idx-home-search");
    if (!form) return;
    form.addEventListener("click", function (e) { e.stopPropagation(); });
    IDX.bindFilterPopover(form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      location.href = IDX.searchHref(collect(form));
    });
    form.querySelectorAll(".idx-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        form.querySelectorAll(".idx-tab").forEach(function (t) { t.classList.remove("on"); });
        tab.classList.add("on");
        form.setAttribute("data-tab", tab.getAttribute("data-tab") || "buy");
      });
    });
    form.querySelectorAll(".idx-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var input = $("#idx-q", form);
        if (input) input.value = chip.getAttribute("data-city") || chip.textContent;
      });
    });
    var map = form.querySelector(".idx-maplink");
    if (map) {
      map.addEventListener("click", function (e) {
        e.preventDefault();
        var q = collect(form);
        q.set("view", "map");
        location.href = IDX.searchHref(q);
      });
    }
  }

  function renderFeatured() {
    var grid = document.getElementById("idx-featured-grid");
    if (!grid) return;
    IDX.featured("agents").then(function (pack) {
      var all = pack.listings || [];
      var listings = all.filter(function (listing) {
        return IDX.featuredHomeStatus(listing);
      });
      if (!listings.length) {
        /* No Coming Soon / Active office listings right now: show Under Contract
           office listings instead of an empty Featured Homes section. */
        listings = all.filter(function (listing) {
          return IDX.statusKey(listing) === "contract";
        });
      }
      if (!listings.length) {
        grid.innerHTML = '<p class="idx-empty">No featured listings are available to display right now.</p>';
      } else {
        grid.innerHTML = IDX.sliderHtml(listings.map(function (listing) {
          return IDX.cardHtml(listing);
        }).join(""));
        grid.classList.add("idx-featured-slider");
        IDX.bindSliders(grid);
      }
      IDX.placeDisclaimer(pack);
    }).catch(function () {
      grid.innerHTML = '<p class="idx-empty">Featured listings could not be loaded.</p>';
      IDX.placeDisclaimer({});
    });
  }

  function start() {
    bindSearch();
    /* Wait for the agent roster so Featured Homes can include every ENESMA
       agent's listings by DRE (agents.js loads before this script). */
    if (document.getElementById("idx-featured-grid") && IDX.whenRoster) IDX.whenRoster(renderFeatured);
    else renderFeatured();
    var viewAll = document.getElementById("idx-view-all");
    if (viewAll) viewAll.setAttribute("href", IDX.searchHref({}));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
