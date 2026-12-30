/* Listing hearts: persist MLS IDs, alert the attributed agent, auto-heart
   Listing Alert links with ?favorite=1. */
(function () {
  var FAV_KEY = "enesma_favorites_v1";
  var BUYER_KEY = "enesma_fav_buyer_v1";
  var ALERT_KEY = "enesma_fav_alert_v1";
  var DEFAULT_SCOPE = "default";

  function params() {
    try { return new URLSearchParams(location.search); }
    catch (e) { return new URLSearchParams(); }
  }

  function readJson(store, key, fallback) {
    try {
      var raw = store.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(store, key, value) {
    try { store.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function slugOk(value) {
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(value || ""));
  }

  function normalizeSlug(value) {
    var slug = String(value || "").trim().toLowerCase();
    return slugOk(slug) ? slug : "";
  }

  function cleanKey(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function slugFromClean(clean) {
    clean = cleanKey(clean);
    if (!clean) return "";
    var list = window.ENESMA_AGENTS || [];
    for (var i = 0; i < list.length; i++) {
      var agent = list[i] || {};
      if (cleanKey(agent.slug) === clean || cleanKey(agent.name) === clean) {
        return normalizeSlug(agent.slug);
      }
    }
    return "";
  }

  function activeAgentSlug() {
    var LOCK = window.ENESMA_LOCK;
    var IDX = window.ENESMA_IDX;
    if (LOCK && LOCK.active && LOCK.active()) {
      var locked = normalizeSlug(LOCK.slug && LOCK.slug());
      if (locked) return locked;
      var rec = LOCK.record && LOCK.record();
      locked = normalizeSlug(rec && rec.slug);
      if (locked) return locked;
      locked = slugFromClean((LOCK.cleanUrl && LOCK.cleanUrl()) || (rec && rec.cleanUrl) || "");
      if (locked) return locked;
    }
    if (IDX && IDX.lockedRecord && IDX.lockedRecord()) {
      var lockedRec = IDX.lockedRecord();
      var fromLock = normalizeSlug(lockedRec && lockedRec.slug) || slugFromClean(lockedRec && lockedRec.cleanUrl);
      if (fromLock) return fromLock;
    }
    var q = params();
    var fromQuery = normalizeSlug(q.get("agent") || q.get("a") || "");
    if (fromQuery) return fromQuery;
    var body = document.body;
    var fromBody = body && normalizeSlug(body.getAttribute("data-agent") || body.getAttribute("data-idx-agent") || "");
    if (fromBody) return fromBody;
    if (IDX && IDX.agentScope) {
      var scoped = normalizeSlug(IDX.agentScope());
      if (scoped) return scoped;
    }
    return DEFAULT_SCOPE;
  }

  function scopedKey(base) {
    return base + ":" + activeAgentSlug();
  }

  function favKey() { return scopedKey(FAV_KEY); }
  function buyerKey() { return scopedKey(BUYER_KEY); }
  function alertKey() { return scopedKey(ALERT_KEY); }

  function favorites() {
    var list = readJson(localStorage, favKey(), []);
    return Array.isArray(list) ? list.map(String) : [];
  }

  function isHearted(mls) {
    return favorites().indexOf(String(mls || "")) !== -1;
  }

  function setHearted(mls, on) {
    mls = String(mls || "");
    if (!mls) return;
    var list = favorites().filter(function (id) { return id !== mls; });
    if (on) list.push(mls);
    writeJson(localStorage, favKey(), list);
  }

  function buyerRecord() {
    var saved = readJson(localStorage, buyerKey(), null);
    return saved && typeof saved === "object" ? saved : {};
  }

  function saveBuyer(record) {
    writeJson(localStorage, buyerKey(), {
      name: String(record.name || ""),
      email: String(record.email || ""),
      phone: String(record.phone || ""),
      buyerId: String(record.buyerId || ""),
      alertId: String(record.alertId || ""),
      token: String(record.token || "")
    });
  }

  function cleanShareUrl(href) {
    try {
      var url = new URL(href || location.href, location.href);
      ["ls", "alert", "buyer", "token", "favorite"].forEach(function (key) {
        url.searchParams.delete(key);
      });
      return url.toString();
    } catch (e) {
      return String(href || location.href);
    }
  }

  function readLanding() {
    return readJson(localStorage, "enesma_alert_landing_v1", null);
  }

  function captureUrlIdentity() {
    var q = params();
    var landing = readLanding();
    var fromUrl = q.has("alert") || q.has("buyer") || q.has("token") || q.has("ls") || q.get("favorite") === "1";
    if (!fromUrl && !landing) return;
    var prev = buyerRecord();
    var alertId = fromUrl ? String(q.get("alert") || "").trim() : String((landing && landing.alertId) || "").trim();
    var buyerId = fromUrl ? String(q.get("buyer") || "").trim() : String((landing && landing.buyerId) || "").trim();
    var token = fromUrl ? String(q.get("token") || "").trim() : String((landing && landing.token) || "").trim();
    if (!fromUrl && landing && landing.applied) return;
    if (!alertId && !buyerId && !token && !(landing && landing.favorite)) return;
    saveBuyer({
      name: prev.name || "",
      email: prev.email || "",
      phone: prev.phone || "",
      buyerId: buyerId,
      alertId: alertId,
      token: token
    });
    if (landing) {
      landing.applied = true;
      writeJson(localStorage, "enesma_alert_landing_v1", landing);
    }
  }

  function alerted() {
    var list = readJson(sessionStorage, alertKey(), []);
    return Array.isArray(list) ? list.map(String) : [];
  }

  function markAlerted(mls) {
    var list = alerted();
    if (list.indexOf(String(mls)) === -1) list.push(String(mls));
    writeJson(sessionStorage, alertKey(), list);
  }

  function alreadyAlerted(mls) {
    return alerted().indexOf(String(mls)) !== -1;
  }

  function attributedAgent() {
    var IDX = window.ENESMA_IDX;
    if (!IDX) return null;
    if (IDX.lockedRecord && IDX.lockedRecord()) {
      return IDX.resolveAgent ? IDX.resolveAgent() : IDX.lockedAgentFallback && IDX.lockedAgentFallback();
    }
    return IDX.resolveAgent ? IDX.resolveAgent({ fallbackBroker: true }) : null;
  }

  function listingFromButton(btn) {
    if (!btn) return null;
    return {
      mlsId: btn.getAttribute("data-mls") || "",
      address: btn.getAttribute("data-address") || "",
      price: btn.getAttribute("data-price") || "",
      listingUrl: cleanShareUrl(btn.getAttribute("data-url") || location.href)
    };
  }

  function heartSvg(filled) {
    if (filled) {
      return '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 21s-6.7-4.35-9.33-8.1C.7 10.2 1.4 6.7 4.2 5.2 6.3 4.05 8.9 4.6 12 7.1c3.1-2.5 5.7-3.05 7.8-1.9 2.8 1.5 3.5 5 1.53 7.7C18.7 16.65 12 21 12 21z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 20.2S5.7 16.1 3.3 12.6C1.5 10 2.1 6.9 4.5 5.6 6.3 4.6 8.6 5.1 12 7.5c3.4-2.4 5.7-2.9 7.5-1.9 2.4 1.3 3 4.4 1.2 7-2.4 3.5-8.7 7.6-8.7 7.6z"/></svg>';
  }

  function paint(btn) {
    if (!btn) return;
    var on = isHearted(btn.getAttribute("data-mls"));
    var pressed = btn.getAttribute("aria-pressed") === "true";
    if (pressed === on && btn.querySelector("svg")) return;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "Remove Favorite" : "Save Favorite");
    btn.classList.toggle("is-on", on);
    btn.innerHTML = heartSvg(on);
  }

  function paintAll(root) {
    var nodes = (root || document).querySelectorAll("[data-fav-heart]");
    for (var i = 0; i < nodes.length; i++) paint(nodes[i]);
  }

  function postFavorite(listing, identity, remove) {
    var IDX = window.ENESMA_IDX || {};
    var agent = attributedAgent() || {};
    var buyer = identity || buyerRecord();
    var kind = remove ? "remove_listing_favorite" : "listing_favorite";
    var payload = {
      type: kind,
      inquiryType: kind,
      action: remove ? "removeListingFavorite" : "listingFavorite",
      notifyAgent: !remove,
      alertAgent: !remove,
      agentSlug: agent.slug || "",
      agentId: agent.id || "",
      agentName: agent.name || "",
      agentEmail: agent.email || "",
      agentDre: agent.dre || "",
      alertId: buyer.alertId || params().get("alert") || "",
      buyerId: buyer.buyerId || params().get("buyer") || "",
      token: buyer.token || params().get("token") || "",
      mlsId: listing.mlsId || "",
      address: listing.address || "",
      price: listing.price || "",
      listingUrl: cleanShareUrl(listing.listingUrl || location.href),
      leadName: buyer.name || "",
      leadEmail: buyer.email || "",
      leadPhone: buyer.phone || "",
      name: buyer.name || "",
      email: buyer.email || "",
      phone: buyer.phone || "",
      property: {
        mlsId: listing.mlsId || "",
        address: listing.address || "",
        listPrice: listing.price || "",
        listingUrl: cleanShareUrl(listing.listingUrl || location.href)
      },
      sourceUrl: cleanShareUrl(location.href),
      website: ""
    };
    var token = String(payload.token || "").trim();
    var crm = String((IDX.cfg && IDX.cfg.crmFavoriteUrl) || "").trim();
    if (token && payload.alertId && crm) {
      var action = remove ? "removeListingFavorite" : "recordListingFavorite";
      var q = [
        "action=" + encodeURIComponent(action),
        "alertId=" + encodeURIComponent(payload.alertId),
        "buyerId=" + encodeURIComponent(payload.buyerId || ""),
        "mlsId=" + encodeURIComponent(payload.mlsId || ""),
        "token=" + encodeURIComponent(token),
        "address=" + encodeURIComponent(payload.address || ""),
        "price=" + encodeURIComponent(payload.price || ""),
        "listingUrl=" + encodeURIComponent(payload.listingUrl || "")
      ].join("&");
      return fetch(crm + (crm.indexOf("?") === -1 ? "?" : "&") + q, {
        method: "GET",
        credentials: "omit"
      }).then(function (res) {
        return res.text().then(function (text) {
          try { return JSON.parse(text); }
          catch (e) { return { ok: false, pending: true }; }
        });
      }).catch(function () {
        return { ok: false };
      });
    }
    if (remove) return Promise.resolve({ ok: true, local: true });
    return postWorkerFavorite(payload);
  }

  function postWorkerFavorite(payload) {
    var IDX = window.ENESMA_IDX || {};
    var base = String((IDX.cfg && IDX.cfg.idxApiBase) || "").replace(/\/+$/, "");
    if (!base) return Promise.resolve({ ok: false });
    return fetch(base + "/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return { ok: res.ok }; });
    }).catch(function () {
      return { ok: false };
    });
  }

  function hasIdentity() {
    var buyer = buyerRecord();
    var q = params();
    return !!(buyer.buyerId || buyer.alertId || buyer.token || q.get("buyer") || q.get("alert") || q.get("token") || (buyer.name && (buyer.email || buyer.phone)));
  }

  function fireAlert(listing) {
    if (!listing || !listing.mlsId || alreadyAlerted(listing.mlsId)) return Promise.resolve();
    if (!hasIdentity()) return Promise.resolve();
    markAlerted(listing.mlsId);
    return postFavorite(listing, null, false);
  }

  function clearAlerted(mls) {
    writeJson(sessionStorage, alertKey(), alerted().filter(function (id) { return id !== String(mls); }));
  }

  function syncRemoval(listing) {
    if (!listing || !listing.mlsId) return Promise.resolve();
    clearAlerted(listing.mlsId);
    var buyer = buyerRecord();
    if (!buyer.token || !buyer.alertId) return Promise.resolve({ ok: true, local: true });
    return postFavorite(listing, null, true);
  }

  function closePopup() {
    var pop = document.getElementById("idx-fav-pop");
    if (pop) pop.hidden = true;
  }

  function openPopup(listing) {
    var pop = document.getElementById("idx-fav-pop");
    if (!pop) {
      pop = document.createElement("div");
      pop.id = "idx-fav-pop";
      pop.className = "idx-fav-pop";
      pop.innerHTML =
        '<form class="idx-fav-card" id="idx-fav-form">' +
          "<h2>Save Your Favorites</h2>" +
          '<label for="idx-fav-name">Full Name</label>' +
          '<input id="idx-fav-name" name="name" required autocomplete="name">' +
          '<label for="idx-fav-email">Email</label>' +
          '<input id="idx-fav-email" name="email" type="email" autocomplete="email">' +
          '<label for="idx-fav-phone">Phone</label>' +
          '<input id="idx-fav-phone" name="phone" autocomplete="tel">' +
          '<button class="idx-go" type="submit">Save</button>' +
        "</form>";
      document.body.appendChild(pop);
      pop.addEventListener("click", function (e) {
        if (e.target === pop) closePopup();
      });
      pop.querySelector("#idx-fav-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var name = document.getElementById("idx-fav-name").value.trim();
        var email = document.getElementById("idx-fav-email").value.trim();
        var phone = document.getElementById("idx-fav-phone").value.trim();
        if (!name || (!email && phone.replace(/\D/g, "").length < 10)) return;
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
        var prev = buyerRecord();
        saveBuyer({
          name: name,
          email: email,
          phone: phone,
          buyerId: prev.buyerId || "",
          alertId: prev.alertId || "",
          token: prev.token || ""
        });
        closePopup();
        fireAlert(pop._listing);
      });
    }
    pop._listing = listing;
    pop.hidden = false;
    var nameEl = document.getElementById("idx-fav-name");
    if (nameEl) nameEl.focus();
  }

  function heartListing(listing, fromAlert) {
    if (!listing || !listing.mlsId) return;
    setHearted(listing.mlsId, true);
    paintAll(document);
    if (fromAlert || hasIdentity()) fireAlert(listing);
    else openPopup(listing);
  }

  function onClick(event) {
    var btn = event.target && event.target.closest ? event.target.closest("[data-fav-heart]") : null;
    if (!btn) return;
    event.preventDefault();
    event.stopPropagation();
    var listing = listingFromButton(btn);
    if (!listing.mlsId) return;
    if (isHearted(listing.mlsId)) {
      setHearted(listing.mlsId, false);
      paintAll(document);
      syncRemoval(listing);
      return;
    }
    heartListing(listing, false);
  }

  function autoHeartFromUrl() {
    if (navigator.webdriver) return;
    var landing = readLanding();
    var wantsFavorite = params().get("favorite") === "1" || !!(landing && landing.favorite && !landing.hearted);
    if (!wantsFavorite) return;
    var mls = params().get("mls") || (landing && landing.mls) || "";
    var btn = mls
      ? document.querySelector('[data-fav-heart][data-mls="' + mls.replace(/"/g, "") + '"]')
      : document.querySelector("[data-fav-heart]");
    if (!btn) return;
    if (!btn) return;
    heartListing(listingFromButton(btn), true);
    if (landing) {
      landing.hearted = true;
      landing.favorite = false;
      writeJson(localStorage, "enesma_alert_landing_v1", landing);
    }
  }

  function start() {
    captureUrlIdentity();
    document.addEventListener("click", onClick, true);
    paintAll(document);
    if (window.MutationObserver) {
      var obs = new MutationObserver(function () { paintAll(document); });
      obs.observe(document.body, { childList: true, subtree: true });
    }
    autoHeartFromUrl();
    setTimeout(autoHeartFromUrl, 400);
    setTimeout(autoHeartFromUrl, 1600);
    window.addEventListener("enesma-lock", function () { paintAll(document); });
    window.addEventListener("enesma-roster", function () { paintAll(document); });
  }

  window.ENESMA_FAV = {
    isHearted: isHearted,
    paintAll: paintAll,
    autoHeartFromUrl: autoHeartFromUrl,
    agentSlug: activeAgentSlug,
    storageKey: favKey
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
