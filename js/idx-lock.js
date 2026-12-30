/* Strict Locked-Agent Mode. Listing Alert visits with ?locked=1 stay on
   that agent's website, /homes/, and /homes/listing/. The lock is stored
   in localStorage and a first-party cookie. */
(function () {
  var STORE = "enesma_locked_agent_v1";
  var COOKIE = "enesma_locked_agent";
  var COOKIE_MAX_AGE = 60 * 60 * 24 * 400;
  var RESERVED = {
    buy: 1, sell: 1, refinance: 1, join: 1, agents: 1, contact: 1,
    homes: 1, assets: 1, css: 1, js: 1, data: 1, "idx-worker": 1, "404": 1
  };
  var GENERAL = {
    "": 1, buy: 1, sell: 1, refinance: 1, join: 1, contact: 1
  };

  function slugOk(value) {
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(value || ""));
  }

  function cleanKey(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function params() {
    try { return new URLSearchParams(location.search); }
    catch (e) { return new URLSearchParams(); }
  }

  function siteBase() {
    var el = document.currentScript;
    var src = el && el.src ? String(el.src) : "";
    var marker = "/js/idx-lock.js";
    var at = src.indexOf(marker);
    if (at !== -1) {
      try {
        var path = new URL(src).pathname;
        var cut = path.indexOf(marker);
        if (cut !== -1) return path.slice(0, cut + 1) || "/";
      } catch (e) {}
    }
    var loc = location.pathname || "/";
    var preview = "/enesma-www/";
    var p = loc.indexOf(preview);
    if (p !== -1) return loc.slice(0, p + preview.length);
    return "/";
  }

  var BASE = siteBase();

  function pagePath() {
    var path = location.pathname || "/";
    if (BASE !== "/" && path.indexOf(BASE) === 0) path = "/" + path.slice(BASE.length);
    if (path.charAt(0) !== "/") path = "/" + path;
    return path;
  }

  function pathParts() {
    return String(pagePath() || "").replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
  }

  function readCookie() {
    var raw = "";
    try {
      var parts = String(document.cookie || "").split(";");
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i].replace(/^\s+/, "");
        if (part.indexOf(COOKIE + "=") === 0) {
          raw = decodeURIComponent(part.slice(COOKIE.length + 1));
          break;
        }
      }
    } catch (e) {}
    return parseRecord(raw);
  }

  function parseRecord(raw) {
    if (!raw) return null;
    try {
      var data = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!data || data.locked !== true) return null;
      var slug = String(data.slug || "").trim().toLowerCase();
      var cleanUrl = cleanKey(data.cleanUrl || slug);
      if (!slugOk(slug) && !cleanUrl) return null;
      return {
        slug: slugOk(slug) ? slug : "",
        cleanUrl: cleanUrl,
        locked: true,
        id: String(data.id || "")
      };
    } catch (e) {
      return null;
    }
  }

  function readStore() {
    var local = null;
    try { local = parseRecord(localStorage.getItem(STORE) || ""); } catch (e) {}
    return local || readCookie();
  }

  function writeStore(record) {
    if (!record || record.locked !== true) return;
    var payload = JSON.stringify({
      slug: String(record.slug || ""),
      cleanUrl: cleanKey(record.cleanUrl || record.slug),
      locked: true,
      id: String(record.id || "")
    });
    try { localStorage.setItem(STORE, payload); } catch (e) {}
    try {
      var secure = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = COOKIE + "=" + encodeURIComponent(payload) +
        "; Path=/; Max-Age=" + COOKIE_MAX_AGE + "; SameSite=Lax" + secure;
    } catch (e) {}
  }

  function findAgent(slug, clean) {
    var list = window.ENESMA_AGENTS || [];
    var i;
    if (slug) {
      for (i = 0; i < list.length; i++) {
        if (list[i] && list[i].slug === slug) return list[i];
      }
    }
    if (clean) {
      for (i = 0; i < list.length; i++) {
        var agent = list[i] || {};
        if (cleanKey(agent.name) === clean || cleanKey(agent.slug) === clean) return agent;
      }
    }
    return null;
  }

  function recordFromAgent(agent, fallback) {
    fallback = fallback || {};
    var slug = String((agent && agent.slug) || fallback.slug || "").trim().toLowerCase();
    var cleanUrl = cleanKey((agent && (agent.name || agent.slug)) || fallback.cleanUrl || slug);
    return {
      slug: slugOk(slug) ? slug : "",
      cleanUrl: cleanUrl,
      locked: true,
      id: String((agent && agent.id) || fallback.id || "")
    };
  }

  function querySlug() {
    var q = params();
    var value = String(q.get("agent") || q.get("a") || "").trim().toLowerCase();
    return slugOk(value) ? value : "";
  }

  function pathAgentHint() {
    var parts = pathParts();
    if (!parts.length) return { slug: "", cleanUrl: "" };
    if (parts.length === 1 && !RESERVED[parts[0].toLowerCase()]) {
      return { slug: "", cleanUrl: cleanKey(parts[0]) };
    }
    if (parts[0] === "agents" && parts[1] && parts[1] !== "profile") {
      return { slug: slugOk(parts[1]) ? parts[1].toLowerCase() : "", cleanUrl: cleanKey(parts[1]) };
    }
    return { slug: "", cleanUrl: "" };
  }

  function lockedParam() {
    return params().get("locked") === "1";
  }

  function currentRecord() {
    return window.ENESMA_LOCKED_AGENT || readStore();
  }

  function active() {
    var rec = currentRecord();
    return !!(rec && rec.locked && (rec.slug || rec.cleanUrl));
  }

  function agentHomeHref() {
    var rec = currentRecord();
    var clean = rec && rec.cleanUrl ? rec.cleanUrl : "";
    if (!clean && rec && rec.slug) clean = cleanKey(rec.slug);
    if (!clean) return BASE;
    return BASE + clean + "/?locked=1";
  }

  function homesHref(extra) {
    var rec = currentRecord();
    var q = extra instanceof URLSearchParams ? extra : new URLSearchParams(extra || "");
    if (rec && rec.slug) q.set("agent", rec.slug);
    q.set("locked", "1");
    if (!q.get("view")) q.set("view", "list");
    return BASE + "homes/?" + q.toString();
  }

  function applyLockQuery(search) {
    var rec = currentRecord();
    var q = search instanceof URLSearchParams ? search : new URLSearchParams(search || "");
    if (!active() || !rec) return q;
    if (rec.slug) q.set("agent", rec.slug);
    q.set("locked", "1");
    return q;
  }

  function persist(partial) {
    var prev = readStore() || {};
    var next = {
      slug: String((partial && partial.slug) || prev.slug || "").trim().toLowerCase(),
      cleanUrl: cleanKey((partial && partial.cleanUrl) || prev.cleanUrl || (partial && partial.slug) || prev.slug),
      locked: true,
      id: String((partial && partial.id) || prev.id || "")
    };
    var agent = findAgent(next.slug, next.cleanUrl);
    if (agent) next = recordFromAgent(agent, next);
    if (!next.slug && !next.cleanUrl) return null;
    writeStore(next);
    window.ENESMA_LOCKED_AGENT = next;
    try { document.documentElement.classList.add("locked-agent"); } catch (e) {}
    if (document.body) document.body.classList.add("locked-agent");
    return next;
  }

  function isHomesPath(parts) {
    return parts[0] === "homes";
  }

  function isLockedAgentPath(parts, rec) {
    if (!rec) return false;
    if (parts.length === 1 && rec.cleanUrl && cleanKey(parts[0]) === rec.cleanUrl) return true;
    if (parts[0] === "agents" && parts[1] === "profile") {
      var slug = querySlug();
      return !slug || !rec.slug || slug === rec.slug;
    }
    if (parts[0] === "agents" && parts[1] && rec.slug && parts[1].toLowerCase() === rec.slug) return true;
    if (parts[0] === "agents" && parts[1] && rec.cleanUrl && cleanKey(parts[1]) === rec.cleanUrl) return true;
    return false;
  }

  function isOtherAgentPath(parts, rec) {
    if (!rec) return false;
    if (parts.length === 1 && !RESERVED[parts[0].toLowerCase()]) {
      return !rec.cleanUrl || cleanKey(parts[0]) !== rec.cleanUrl;
    }
    if (parts[0] === "agents" && parts[1] && parts[1] !== "profile") {
      var key = parts[1].toLowerCase();
      if (rec.slug && key === rec.slug) return false;
      if (rec.cleanUrl && cleanKey(key) === rec.cleanUrl) return false;
      return true;
    }
    if (parts[0] === "agents" && parts[1] === "profile") {
      var slug = querySlug();
      return !!(slug && rec.slug && slug !== rec.slug);
    }
    return false;
  }

  function shouldRedirect(rec) {
    if (!rec) return false;
    var parts = pathParts();
    if (!parts.length) return true;
    if (parts[0] === "agents" && parts.length === 1) return true;
    if (GENERAL[parts[0]]) return true;
    if (isOtherAgentPath(parts, rec)) return true;
    return false;
  }

  function keepOnAllowedPage(rec) {
    if (!rec) return;
    var parts = pathParts();
    var q = params();
    var changed = false;
    if (isHomesPath(parts)) {
      if (rec.slug && q.get("agent") !== rec.slug) { q.set("agent", rec.slug); changed = true; }
      if (q.get("locked") !== "1") { q.set("locked", "1"); changed = true; }
      if (parts[1] !== "listing" && !q.get("view")) { q.set("view", "list"); changed = true; }
    } else if (isLockedAgentPath(parts, rec)) {
      if (q.get("locked") !== "1") { q.set("locked", "1"); changed = true; }
      if (rec.slug && parts[0] === "agents" && parts[1] === "profile" && q.get("a") !== rec.slug && q.get("agent") !== rec.slug) {
        q.set("a", rec.slug);
        changed = true;
      }
    }
    if (!changed) return;
    var next = location.pathname + "?" + q.toString() + (location.hash || "");
    try { history.replaceState(null, "", next); } catch (e) {}
  }

  function hrefPath(href) {
    try {
      var url = new URL(href, location.href);
      if (url.origin !== location.origin) return null;
      var path = url.pathname || "/";
      if (BASE !== "/" && path.indexOf(BASE) === 0) path = "/" + path.slice(BASE.length);
      return { path: path, url: url };
    } catch (e) {
      return null;
    }
  }

  function isForbiddenHref(href) {
    if (!href || href.charAt(0) === "#" || /^(mailto:|tel:|javascript:)/i.test(href)) return false;
    var parsed = hrefPath(href);
    if (!parsed) return false;
    var parts = String(parsed.path || "").replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
    var rec = currentRecord();
    if (!parts.length) return true;
    if (parts[0] === "agents" && parts.length === 1) return true;
    if (GENERAL[parts[0]]) return true;
    if (isOtherAgentPath(parts, rec)) return true;
    return false;
  }

  function rewriteAllowedHref(anchor) {
    if (!anchor || !anchor.getAttribute) return;
    var href = anchor.getAttribute("href");
    if (!href || href.charAt(0) === "#" || /^(mailto:|tel:|javascript:)/i.test(href)) return;
    var parsed = hrefPath(href);
    if (!parsed) return;
    var rec = currentRecord();
    if (!rec) return;
    var parts = String(parsed.path || "").replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
    if (isHomesPath(parts)) {
      if (rec.slug) parsed.url.searchParams.set("agent", rec.slug);
      parsed.url.searchParams.set("locked", "1");
      if (parts[1] !== "listing" && !parsed.url.searchParams.get("view")) {
        parsed.url.searchParams.set("view", "list");
      }
      anchor.setAttribute("href", parsed.url.pathname + parsed.url.search + parsed.url.hash);
      return;
    }
    if (isLockedAgentPath(parts, rec) || (parts.length === 1 && rec.cleanUrl && cleanKey(parts[0]) === rec.cleanUrl)) {
      parsed.url.searchParams.set("locked", "1");
      anchor.setAttribute("href", parsed.url.pathname + parsed.url.search + parsed.url.hash);
    }
  }

  function guardDom(root) {
    if (!active()) return;
    var scope = root || document;
    var nodes = scope.querySelectorAll ? scope.querySelectorAll("a[href]") : [];
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      if (isForbiddenHref(a.getAttribute("href"))) {
        a.setAttribute("href", agentHomeHref());
        a.setAttribute("data-locked-home", "1");
      } else {
        rewriteAllowedHref(a);
      }
    }
  }

  function onClick(event) {
    if (!active()) return;
    var t = event.target;
    while (t && t !== document) {
      if (t.tagName === "A") {
        var href = t.getAttribute("href") || "";
        if (isForbiddenHref(href)) {
          event.preventDefault();
          location.replace(agentHomeHref());
        }
        return;
      }
      t = t.parentNode;
    }
  }

  function bootLock() {
    var stored = readStore();
    var trigger = lockedParam();
    var hint = pathAgentHint();
    var slug = querySlug() || hint.slug;
    var clean = hint.cleanUrl || (slug ? cleanKey(slug) : "");
    var rec = null;

    if (trigger) {
      rec = persist({
        slug: slug || (stored && stored.slug) || "",
        cleanUrl: clean || (stored && stored.cleanUrl) || "",
        id: (stored && stored.id) || ""
      });
    } else if (stored) {
      rec = persist(stored);
    }

    if (!rec) return;

    if (shouldRedirect(rec)) {
      window.__ENESMA_LOCK_REDIRECT = true;
      location.replace(agentHomeHref());
      return;
    }
    keepOnAllowedPage(rec);
  }

  function refreshFromRoster() {
    if (!active()) return;
    var rec = currentRecord();
    var agent = findAgent(rec && rec.slug, rec && rec.cleanUrl);
    if (agent) persist(recordFromAgent(agent, rec));
    if (shouldRedirect(currentRecord())) {
      window.__ENESMA_LOCK_REDIRECT = true;
      location.replace(agentHomeHref());
      return;
    }
    keepOnAllowedPage(currentRecord());
    guardDom(document);
    try { window.dispatchEvent(new Event("enesma-lock")); } catch (e) {}
  }

  function whenDom(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  var CRM_FAVORITE_URL = "https://script.google.com/macros/s/AKfycbzYtmzYv74D0yi0sVy-_JaLDYlNLSU795sqhREsqbGYYU1BEDR5KDAB7Du9Mm0Gp4ba/exec";
  var LANDING_KEY = "enesma_alert_landing_v1";
  var CLICK_KEY = "enesma_alert_click_v1";
  var STRIP_KEYS = ["ls", "alert", "buyer", "token", "favorite"];

  function captureAlertLanding() {
    var q = params();
    var sendId = String(q.get("ls") || "").trim();
    var alertId = String(q.get("alert") || "").trim();
    var buyerId = String(q.get("buyer") || "").trim();
    var token = String(q.get("token") || "").trim();
    var favorite = q.get("favorite") === "1";
    var mls = String(q.get("mls") || "").trim();
    if (!sendId && !alertId && !buyerId && !token && !favorite) return;
    try {
      localStorage.setItem(LANDING_KEY, JSON.stringify({
        sendId: sendId,
        alertId: alertId,
        buyerId: buyerId,
        token: token,
        favorite: favorite,
        mls: mls,
        agent: querySlug(),
        at: Date.now()
      }));
    } catch (e) {}
    if (sendId && token) {
      var seen = "";
      try { seen = sessionStorage.getItem(CLICK_KEY + ":" + sendId) || ""; } catch (e) {}
      if (!seen) {
        try { sessionStorage.setItem(CLICK_KEY + ":" + sendId, "1"); } catch (e) {}
        var track = CRM_FAVORITE_URL + "?action=trackListingAlertClick&sendId=" + encodeURIComponent(sendId) + "&token=" + encodeURIComponent(token);
        try { fetch(track, { method: "GET", credentials: "omit", keepalive: true }); } catch (e) {}
      }
    }
  }

  function stripAlertParams() {
    var q = params();
    var changed = false;
    for (var i = 0; i < STRIP_KEYS.length; i++) {
      if (q.has(STRIP_KEYS[i])) {
        q.delete(STRIP_KEYS[i]);
        changed = true;
      }
    }
    if (!changed) return;
    var next = location.pathname + (q.toString() ? "?" + q.toString() : "") + (location.hash || "");
    try { history.replaceState(null, "", next); } catch (e) {}
  }

  captureAlertLanding();
  bootLock();
  if (!window.__ENESMA_LOCK_REDIRECT) stripAlertParams();

  window.ENESMA_LOCK = {
    active: active,
    record: currentRecord,
    slug: function () {
      var rec = currentRecord();
      return rec && rec.slug ? rec.slug : "";
    },
    cleanUrl: function () {
      var rec = currentRecord();
      return rec && rec.cleanUrl ? rec.cleanUrl : "";
    },
    agentHomeHref: agentHomeHref,
    homesHref: homesHref,
    applyLockQuery: applyLockQuery,
    persist: persist,
    refreshFromRoster: refreshFromRoster,
    guardDom: guardDom
  };

  whenDom(function () {
    if (window.__ENESMA_LOCK_REDIRECT) return;
    if (active() && document.body) document.body.classList.add("locked-agent");
    guardDom(document);
    document.addEventListener("click", onClick, true);
    if (window.MutationObserver && document.body) {
      var watching = false;
      var obs = new MutationObserver(function () {
        if (watching) return;
        watching = true;
        guardDom(document);
        watching = false;
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  });

  window.addEventListener("enesma-roster", refreshFromRoster);
})();
