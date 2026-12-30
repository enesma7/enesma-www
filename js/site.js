/* Shared header and footer. Pages set data-root ("" | "../" | "../../")
   and data-page. 404.html sets window.__ENESMA_BASE instead.
   Agent names in the Agents menu come from js/agents.js. */
(function () {
  var NAV = [
    { id: "home", path: "", label: "Home" },
    { id: "buy", path: "buy/", label: "Buy" },
    { id: "sell", path: "sell/", label: "Sell" },
    { id: "refinance", path: "refinance/", label: "Refinance" },
    { id: "join", path: "join/", label: "Join" },
    { id: "agents", path: "agents/", label: "Agents", menu: true },
    { id: "contact", path: "contact/", label: "Contact" }
  ];

  function base() {
    var body = document.body;
    if (body && body.hasAttribute("data-root")) return body.getAttribute("data-root");
    if (window.__ENESMA_BASE) return window.__ENESMA_BASE;
    return "/";
  }

  function url(path) {
    var root = base();
    if (!path) return root || "./";
    return root + path;
  }

  function lockApi() {
    return window.ENESMA_LOCK || null;
  }

  function locked() {
    var api = lockApi();
    return !!(api && api.active && api.active());
  }

  function lockedAgent() {
    if (!locked()) return null;
    var rec = lockApi().record() || {};
    var list = window.ENESMA_AGENTS || [];
    for (var i = 0; i < list.length; i++) {
      if (rec.slug && list[i].slug === rec.slug) return list[i];
      var key = String(list[i].name || list[i].slug || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (rec.cleanUrl && key === rec.cleanUrl) return list[i];
    }
    return rec.slug || rec.cleanUrl ? rec : null;
  }

  function lockedHomeHref() {
    var api = lockApi();
    if (api && api.agentHomeHref) return api.agentHomeHref();
    return url("");
  }

  function lockedHomesHref() {
    var api = lockApi();
    if (api && api.homesHref) return api.homesHref();
    return url("homes/");
  }

  function formatLockPhone(phone) {
    var digits = String(phone || "").replace(/\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
    if (digits.length === 10) return "(" + digits.slice(0, 3) + ") " + digits.slice(3, 6) + "-" + digits.slice(6);
    return String(phone || "");
  }

  function lockTelHref(phone) {
    var digits = String(phone || "").replace(/\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
    if (digits.length === 10) return "tel:+1" + digits;
    if (digits) return "tel:+" + digits;
    return "";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function agentMenu() {
    var list = window.ENESMA_AGENTS || [];
    var items = ['<a href="' + url("agents/") + '">All Agents</a>'];
    for (var i = 0; i < list.length; i++) {
      var agent = list[i];
      items.push('<a href="' + url(agent.pageHref || ("agents/" + agent.slug + "/")) + '">' + esc(agent.name) + "</a>");
    }
    return items.join("");
  }

  function navItem(item, page) {
    var current = item.id === page ? ' aria-current="page"' : "";
    if (!item.menu) {
      return '<a href="' + url(item.path) + '"' + current + ">" + item.label + "</a>";
    }
    return (
      '<div class="drop">' +
        '<a class="drop-link" href="' + url(item.path) + '"' + current + ">" + item.label + "</a>" +
        '<button class="caret-btn" type="button" aria-expanded="false" aria-controls="agents-menu" aria-label="Show agent pages">' +
          '<i class="caret" aria-hidden="true"></i>' +
        "</button>" +
        '<div class="drop-menu" id="agents-menu">' + agentMenu() + "</div>" +
      "</div>"
    );
  }

  function headerHtml() {
    var page = (document.body && document.body.getAttribute("data-page")) || "";
    if (locked()) {
      var home = lockedHomeHref();
      var homes = lockedHomesHref();
      var agent = lockedAgent();
      var label = (agent && agent.name) ? agent.name : "Home";
      return (
        '<header class="top">' +
          '<a class="brand" href="' + home + '" aria-label="' + esc(label) + '">' +
            '<img src="' + url("assets/logo-white.webp") + '" alt="" width="1600" height="369">' +
          "</a>" +
          '<button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">' +
            "<span></span><span></span><span></span>" +
          "</button>" +
          '<nav id="site-nav" class="nav" aria-label="Primary">' +
            '<a href="' + home + '"' + (page === "agents" ? ' aria-current="page"' : "") + ">Home</a>" +
            '<a href="' + homes + '"' + (page === "homes" ? ' aria-current="page"' : "") + ">Homes</a>" +
          "</nav>" +
        "</header>"
      );
    }
    if (isAgentWebsite()) {
      return (
        '<header class="top top-agent">' +
          brandLinkHtml() +
        "</header>"
      );
    }
    var links = NAV.map(function (item) { return navItem(item, page); }).join("");
    return (
      '<header class="top">' +
        brandLinkHtml() +
        '<button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">' +
          "<span></span><span></span><span></span>" +
        "</button>" +
        '<nav id="site-nav" class="nav" aria-label="Primary">' + links +
          '<a class="nav-login" href="https://agent.enesmarealty.com">AGENT LOGIN</a>' +
        "</nav>" +
      "</header>"
    );
  }

  function pagePath() {
    var path = location.pathname || "";
    var marker = "/enesma-www/";
    var at = path.indexOf(marker);
    if (at !== -1) return path.slice(at + marker.length - 1);
    return path;
  }

  function queryAgentSlug() {
    var value = "";
    try {
      var params = new URLSearchParams(location.search);
      value = params.get("a") || params.get("agent") || "";
    } catch (e) { value = ""; }
    value = String(value).trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) return "";
    return value;
  }

  function cleanKey(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function rosterAgents() {
    if (window.ENESMA_AGENTS && window.ENESMA_AGENTS.length) return window.ENESMA_AGENTS;
    try {
      var parsed = JSON.parse(localStorage.getItem("enesma_public_roster_v3") || "null");
      if (parsed && parsed.agents && parsed.agents.length) return parsed.agents;
    } catch (e) {}
    return [];
  }

  function findAgentBySlug(slug) {
    slug = String(slug || "").trim().toLowerCase();
    if (!slug) return null;
    var list = rosterAgents();
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].slug || "").toLowerCase() === slug) return list[i];
    }
    return null;
  }

  function findAgentByCleanKey(key) {
    key = cleanKey(key);
    if (!key) return null;
    var list = rosterAgents();
    for (var i = 0; i < list.length; i++) {
      var agent = list[i];
      if (cleanKey(agent.name) === key || cleanKey(agent.slug) === key) return agent;
    }
    return null;
  }

  function agentFromPath() {
    var path = pagePath();
    var slugMatch = path.match(/\/agents\/([a-z0-9-]+)\/?$/i);
    if (slugMatch && slugMatch[1].toLowerCase() !== "profile") {
      return findAgentBySlug(slugMatch[1]);
    }
    var stripped = String(path || "").replace(/^\/+|\/+$/g, "");
    if (!stripped || stripped.indexOf("/") !== -1) return null;
    return findAgentByCleanKey(stripped);
  }

  function currentAgent() {
    var body = document.body;
    var slug = "";
    if (body) slug = body.getAttribute("data-agent") || body.getAttribute("data-idx-agent") || "";
    if (!slug && /\/agents\/profile\/?$/i.test(pagePath())) slug = queryAgentSlug();
    if (slug) return findAgentBySlug(slug);
    return agentFromPath();
  }

  function isAgentWebsite() {
    var body = document.body;
    if (!body) return false;
    if (body.getAttribute("data-agent") || body.getAttribute("data-idx-agent")) return true;
    var path = pagePath();
    if (/\/agents\/profile\/?$/i.test(path) && queryAgentSlug()) return true;
    if (body.getAttribute("data-page") === "404" && agentFromPath()) return true;
    return false;
  }

  function agentHomePath(agent) {
    if (agent) {
      if (agent.pageHref) return agent.pageHref;
      var key = cleanKey(agent.name) || cleanKey(agent.slug);
      if (key) return key + "/";
      if (agent.slug) return "agents/" + agent.slug + "/";
    }
    var path = pagePath();
    var stripped = String(path || "").replace(/^\/+|\/+$/g, "");
    if (stripped) return stripped + "/" + (location.search || "");
    return "";
  }

  function brandHref() {
    if (!isAgentWebsite()) return url("");
    var home = agentHomePath(currentAgent());
    if (!home) return location.pathname + (location.search || "");
    if (home.indexOf("?") !== -1) {
      var parts = home.split("?");
      return url(parts[0]) + "?" + parts[1];
    }
    return url(home);
  }

  function brandLabel() {
    if (!isAgentWebsite()) return "ENESMA Realty home";
    var agent = currentAgent();
    if (agent && agent.name) return agent.name + " home";
    var title = String(document.title || "").split(" · ")[0].trim();
    if (title && title !== "Agent" && title !== "Page not found") return title + " home";
    return "Agent home";
  }

  function brandLinkHtml() {
    return (
      '<a class="brand" href="' + brandHref() + '" aria-label="' + esc(brandLabel()) + '">' +
        '<img src="' + url("assets/logo-white.webp") + '" alt="" width="1600" height="369">' +
      "</a>"
    );
  }

  function footerBrandHtml() {
    return (
      '<div class="foot-brand">' +
        brandLinkHtml() +
        '<p class="tag">Underpromise &amp; Overdeliver</p>' +
        '<div class="eho">' +
          '<img src="' + url("assets/eho-white.png") + '" alt="Equal Housing Opportunity" width="421" height="446">' +
          "<span>DRE# 02452262</span>" +
        "</div>" +
      "</div>"
    );
  }

  function footerHtml() {
    if (locked()) {
      var agent = lockedAgent() || {};
      var home = lockedHomeHref();
      var name = agent.name || "";
      var phone = agent.phone ? formatLockPhone(agent.phone) : "";
      var tel = agent.phone ? lockTelHref(agent.phone) : "";
      var email = agent.email || "";
      var dre = agent.dre ? String(agent.dre).replace(/\D/g, "") : "";
      return (
        '<footer class="site-footer site-footer-agent">' +
          '<div class="foot foot-agent">' +
            '<div class="foot-brand">' +
              '<a class="brand" href="' + home + '" aria-label="' + esc(name || "Home") + '">' +
                '<img src="' + url("assets/logo-white.webp") + '" alt="" width="1600" height="369">' +
              "</a>" +
              '<p class="tag">Underpromise &amp; Overdeliver</p>' +
              '<div class="eho">' +
                '<img src="' + url("assets/eho-white.png") + '" alt="Equal Housing Opportunity" width="421" height="446">' +
                "<span>DRE# 02452262</span>" +
              "</div>" +
            "</div>" +
            "<div>" +
              "<h2>Contact</h2>" +
              "<ul>" +
                (name ? "<li>" + esc(name) + "</li>" : "") +
                (dre ? "<li>DRE# " + esc(dre) + "</li>" : "") +
                (phone ? "<li>" + (tel ? '<a href="' + esc(tel) + '">' + esc(phone) + "</a>" : esc(phone)) + "</li>" : "") +
                (email ? '<li><a href="mailto:' + esc(email) + '">' + esc(email) + "</a></li>" : "") +
              "</ul>" +
            "</div>" +
          "</div>" +
          '<p class="legal">© 2026 ENESMA Realty. All rights reserved.</p>' +
        "</footer>"
      );
    }
    if (isAgentWebsite()) {
      return (
        '<footer class="site-footer site-footer-agent">' +
          '<div class="foot foot-agent">' +
            footerBrandHtml() +
          "</div>" +
          '<p class="legal">© 2026 ENESMA Realty. All rights reserved.</p>' +
        "</footer>"
      );
    }
    return (
      '<footer class="site-footer">' +
        '<div class="foot">' +
          footerBrandHtml() +
          "<div>" +
            "<h2>Explore</h2>" +
            "<ul>" +
              '<li><a href="' + url("buy/") + '">Buy</a></li>' +
              '<li><a href="' + url("sell/") + '">Sell</a></li>' +
              '<li><a href="' + url("refinance/") + '">Refinance</a></li>' +
            "</ul>" +
          "</div>" +
          "<div>" +
            "<h2>Company</h2>" +
            "<ul>" +
              '<li><a href="' + url("join/") + '">Join</a></li>' +
              '<li><a href="' + url("agents/") + '">Agents</a></li>' +
              '<li><a href="' + url("contact/") + '">Contact</a></li>' +
            "</ul>" +
          "</div>" +
          "<div>" +
            "<h2>Contact</h2>" +
            "<ul>" +
              "<li>Enrique Esparza, Broker</li>" +
              '<li><a href="tel:+19095660505">(909) 566-0505</a></li>' +
              '<li><a href="mailto:info@enesmarealty.com">info@enesmarealty.com</a></li>' +
              "<li>Southern California</li>" +
            "</ul>" +
          "</div>" +
        "</div>" +
        '<p class="legal">© 2026 ENESMA Realty. All rights reserved.</p>' +
      "</footer>"
    );
  }

  function paintFooter() {
    var footerSlot = document.getElementById("site-footer");
    if (footerSlot) footerSlot.innerHTML = footerHtml();
  }

  var headerDocBound = false;

  function bindHeader() {
    var btn = document.querySelector(".menu-btn");
    var top = document.querySelector(".top");
    if (!btn || !top) return;

    btn.addEventListener("click", function () {
      setOpen(top, btn, !top.classList.contains("nav-open"));
    });

    var caret = top.querySelector(".caret-btn");
    var drop = top.querySelector(".drop");
    if (caret && drop) {
      caret.addEventListener("click", function (event) {
        event.stopPropagation();
        var open = !drop.classList.contains("open");
        drop.classList.toggle("open", open);
        caret.setAttribute("aria-expanded", open ? "true" : "false");
      });
      drop.addEventListener("mouseleave", function () {
        if (window.matchMedia("(min-width: 960px)").matches) closeDrop(top);
      });
    }

    var navBox = top.querySelector(".nav");
    if (navBox) {
      navBox.addEventListener("click", function (event) {
        var t = event.target;
        while (t && t !== navBox) {
          if (t.tagName === "A") { setOpen(top, btn, false); return; }
          t = t.parentNode;
        }
      });
    }

    if (headerDocBound) return;
    headerDocBound = true;
    document.addEventListener("keydown", function (event) {
      var liveTop = document.querySelector(".top");
      var liveBtn = document.querySelector(".menu-btn");
      if (event.key === "Escape" && liveTop && liveBtn) setOpen(liveTop, liveBtn, false);
    });
    document.addEventListener("click", function (event) {
      var liveTop = document.querySelector(".top");
      var liveBtn = document.querySelector(".menu-btn");
      var liveDrop = liveTop ? liveTop.querySelector(".drop") : null;
      if (liveTop && liveBtn && liveTop.classList.contains("nav-open") && !liveTop.contains(event.target)) {
        setOpen(liveTop, liveBtn, false);
      }
      if (liveDrop && liveDrop.classList.contains("open") && !liveDrop.contains(event.target)) closeDrop(liveTop);
    });
  }

  function paintHeader() {
    var headerSlot = document.getElementById("site-header");
    if (!headerSlot) return;
    headerSlot.innerHTML = headerHtml();
    bindHeader();
  }

  function paintChrome() {
    paintHeader();
    paintFooter();
  }

  function setOpen(top, btn, open) {
    top.classList.toggle("nav-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("nav-lock", open);
    if (!open) closeDrop(top);
  }

  function closeDrop(top) {
    var drop = top.querySelector(".drop");
    var caret = top.querySelector(".caret-btn");
    if (drop) drop.classList.remove("open");
    if (caret) caret.setAttribute("aria-expanded", "false");
  }

  var INTRO_MS = 1500;
  var introToken = 0;

  function introSeen() {
    try { return sessionStorage.getItem("enesma_intro_seen") === "1"; }
    catch (e) { return false; }
  }
  function markIntroSeen() {
    try { sessionStorage.setItem("enesma_intro_seen", "1"); } catch (e) {}
  }
  function clearIntroPending() {
    document.documentElement.classList.remove("brand-intro-pending");
  }
  function endBrandIntro(token) {
    if (token && token !== introToken) return;
    var el = document.querySelector(".brand-intro");
    if (el && el.parentNode) el.parentNode.removeChild(el);
    clearIntroPending();
    startMedia();
  }
  function maybePlayIntro() {
    var page = (document.body && document.body.getAttribute("data-page")) || "";
    if (page !== "home") return;
    if (window.__enesmaIntroSkip) {
      clearIntroPending();
      return;
    }
    if (introSeen()) {
      clearIntroPending();
      return;
    }
    markIntroSeen();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      clearIntroPending();
      return;
    }
    var token = ++introToken;
    var overlay = document.createElement("div");
    overlay.className = "brand-intro";
    overlay.setAttribute("role", "button");
    overlay.setAttribute("tabindex", "0");
    overlay.setAttribute("aria-label", "ENESMA");
    var mark = document.createElement("div");
    mark.className = "brand-intro-mark";
    var zoom = document.createElement("div");
    zoom.className = "brand-intro-zoom";
    var logo = document.createElement("img");
    logo.className = "brand-intro-logo";
    logo.alt = "";
    logo.draggable = false;
    logo.src = url("assets/logo-gold.svg?v=1");
    var glint = document.createElement("div");
    glint.className = "brand-intro-glint";
    glint.setAttribute("aria-hidden", "true");
    var streak = document.createElement("span");
    glint.appendChild(streak);
    zoom.appendChild(logo);
    zoom.appendChild(glint);
    mark.appendChild(zoom);
    overlay.appendChild(mark);
    document.body.appendChild(overlay);
    clearIntroPending();
    var finished = false;
    var raf = 0;
    var safety = 0;
    function finish() {
      if (finished || token !== introToken) return;
      finished = true;
      if (raf) cancelAnimationFrame(raf);
      if (safety) clearTimeout(safety);
      document.removeEventListener("keydown", onKey);
      endBrandIntro(token);
    }
    function onKey(e) {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finish();
      }
    }
    overlay.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      finish();
    });
    document.addEventListener("keydown", onKey);
    safety = setTimeout(finish, INTRO_MS + 700);
    var started = false;
    setTimeout(function () { if (!started) finish(); }, 700);
    function playMark() {
      started = true;
      var start = 0;
      function frame(now) {
        if (finished || token !== introToken) return;
        if (!start) start = now;
        var t = Math.min(1, (now - start) / INTRO_MS);
        drawIntroFrame(zoom, streak, overlay, t);
        if (t >= 1) { finish(); return; }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    }
    if (logo.complete) playMark();
    else {
      logo.onload = function () { if (!finished) playMark(); };
      logo.onerror = function () { finish(); };
    }
  }
  function drawIntroFrame(zoom, streak, overlay, t) {
    var visual = 1;
    var alpha = 1;
    var veil = 1;
    if (t < 0.14) {
      alpha = 1 - Math.pow(1 - t / 0.14, 3);
    } else if (t >= 0.46) {
      var u = (t - 0.46) / 0.54;
      var rush = u * u;
      visual = 1 + 7 * rush;
      var fadeU = Math.max(0, (u - 0.22) / 0.78);
      veil = 1 - fadeU * fadeU * (3 - 2 * fadeU);
    }
    zoom.style.transform = "translate(-50%, -50%) scale(" + (visual / 8).toFixed(4) + ")";
    zoom.style.opacity = alpha.toFixed(3);
    overlay.style.opacity = veil.toFixed(3);
    if (t >= 0.14 && t < 0.46) {
      var g = (t - 0.14) / 0.32;
      var sweep = g * g * (3 - 2 * g);
      streak.style.opacity = "1";
      streak.style.transform = "translate3d(" + (-150 + sweep * 860).toFixed(1) + "%, 0, 0)";
    } else {
      streak.style.opacity = "0";
    }
  }

  var HERO_BASE = "https://agent.enesmarealty.com/assets/hero/";
  var HERO_CLIPS = [
    "hero-01-santa-monica.mp4",
    "hero-02-hollywood.mp4",
    "hero-03-downtown-la.mp4",
    "hero-04-big-bear.mp4",
    "hero-05-palm-springs.mp4",
    "hero-06-palos-verdes.mp4",
    "hero-07-catalina.mp4",
    "hero-08-marina-del-rey.mp4",
    "hero-09-beverly-hills.mp4",
    "hero-10-long-beach.mp4",
    "hero-11-redondo-beach.mp4",
    "hero-12-san-diego.mp4"
  ];

  function heroSrc(index) {
    return HERO_BASE + HERO_CLIPS[index] + "?v=2";
  }

  var gestureVideos = [];
  var gestureBound = false;

  function prepHeroVideo(v) {
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    if (!v.getAttribute("poster")) v.setAttribute("poster", url("assets/hero/hero-01-poster.webp"));
    if (v.preload !== "auto" || v.closest(".hero-videos")) {
      v.preload = "none";
      v.setAttribute("preload", "none");
    }
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
  }

  function watchGesture(v) {
    if (gestureVideos.indexOf(v) === -1) gestureVideos.push(v);
    if (gestureBound) return;
    gestureBound = true;
    function kick() {
      for (var i = 0; i < gestureVideos.length; i++) {
        var video = gestureVideos[i];
        if (!video || video._userPaused || video._soundOn || !video.paused) continue;
        video.muted = true;
        video.defaultMuted = true;
        var result = video.play();
        if (result && result.catch) result.catch(function () {});
      }
    }
    ["touchstart", "click", "scroll"].forEach(function (type) {
      window.addEventListener(type, kick, { capture: true, passive: true, once: true });
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") kick();
    });
  }

  var soundVideos = [];
  var soundArmed = false;

  function videoHasAudio(v) {
    try {
      if (v.audioTracks && v.audioTracks.length > 0) return true;
      if (v.audioTracks && v.audioTracks.length === 0 && v.readyState >= 1) return false;
    } catch (e) {}
    if (typeof v.mozHasAudio === "boolean") return v.mozHasAudio;
    if (v.webkitAudioDecodedByteCount > 0) return true;
    try {
      var stream = v.captureStream ? v.captureStream() : null;
      if (stream) {
        if (stream.getAudioTracks().length > 0) return true;
        if (v.readyState >= 2 && stream.getAudioTracks().length === 0 && v.currentTime > 0.2) return false;
      }
    } catch (e) {}
    if (v.currentTime > 0.25 && v.webkitAudioDecodedByteCount === 0 && typeof v.audioTracks === "undefined") return false;
    return null;
  }

  function speakerIcon(muted) {
    if (muted) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M16 9l5 6M21 9l-5 6"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M16.5 8.5a4 4 0 010 7M19 6a7 7 0 010 12"/></svg>';
  }

  function syncSoundButton(v) {
    var btn = v._soundBtn;
    if (!btn) return;
    var muted = !!v.muted;
    btn.innerHTML = speakerIcon(muted);
    btn.setAttribute("aria-pressed", muted ? "true" : "false");
    btn.setAttribute("aria-label", muted ? "Unmute Video" : "Mute Video");
  }

  function ensureSoundButton(v) {
    if (v._soundBtn) return;
    var host = v.parentElement;
    if (!host) return;
    if (window.getComputedStyle(host).position === "static") host.style.position = "relative";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sound-toggle";
    btn.addEventListener("click", function (event) {
      event.stopPropagation();
      if (v.muted) unmuteVideo(v);
      else muteVideo(v);
    });
    host.appendChild(btn);
    v._soundBtn = btn;
    syncSoundButton(v);
  }

  function muteVideo(v) {
    v._soundOn = false;
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute("muted", "");
    syncSoundButton(v);
  }

  function unmuteVideo(v) {
    if (!v || !v._hasAudio) return;
    v._soundOn = true;
    v.muted = false;
    v.defaultMuted = false;
    v.removeAttribute("muted");
    syncSoundButton(v);
    var result = v.play();
    function stayMuted(err) {
      if (err && err.name === "AbortError") return;
      v._soundOn = false;
      v.muted = true;
      v.defaultMuted = true;
      v.setAttribute("muted", "");
      var again = v.play();
      if (again && again.catch) again.catch(function () {});
      syncSoundButton(v);
    }
    if (result && result.then) result.then(function () { syncSoundButton(v); }).catch(stayMuted);
  }

  function onVideoSurface(event) {
    var target = event && event.target;
    if (!target || !target.closest || !target.closest("video")) return false;
    if (target.closest(".sound-toggle")) return false;
    if (event.cancelable) event.preventDefault();
    return true;
  }

  function onFirstActivation(event) {
    if (event && event.type === "pointerdown") {
      onVideoSurface(event);
      return;
    }
    ["pointerdown", "touchend", "click", "keydown"].forEach(function (type) {
      window.removeEventListener(type, onFirstActivation, true);
    });
    var target = event && event.target;
    if (target && target.closest && target.closest(".sound-toggle")) return;
    onVideoSurface(event);
    for (var i = 0; i < soundVideos.length; i++) {
      var video = soundVideos[i];
      if (video._hasAudio && video.muted) {
        video._resumeOnce = true;
        unmuteVideo(video);
      }
    }
  }

  function trackSound(v) {
    if (soundVideos.indexOf(v) === -1) soundVideos.push(v);
    ensureSoundButton(v);
    if (soundArmed) return;
    soundArmed = true;
    ["pointerdown", "touchend", "click", "keydown"].forEach(function (type) {
      window.addEventListener(type, onFirstActivation, true);
    });
  }

  function considerSound(v) {
    if (!v || v._soundReady) return;
    var has = videoHasAudio(v);
    if (has === true) {
      v._hasAudio = true;
      v._soundReady = true;
      trackSound(v);
    } else if (has === false) {
      v._hasAudio = false;
      v._soundReady = true;
      if (v._soundBtn && v._soundBtn.parentNode) v._soundBtn.parentNode.removeChild(v._soundBtn);
      v._soundBtn = null;
    }
  }

  function armAutoplay(v, loop) {
    if (!v) return;
    prepHeroVideo(v);
    if (loop) {
      v.loop = true;
      v.setAttribute("loop", "");
    }
    function tryPlay() {
      if (!v.isConnected || v._userPaused || !v.paused) return;
      if (!v._soundOn) {
        v.muted = true;
        v.defaultMuted = true;
      }
      var result = v.play();
      if (result && result.then) {
        result.then(function () {}).catch(function (err) {
          if (err && err.name === "AbortError") return;
          if (!v.paused) return;
          watchGesture(v);
        });
      }
    }
    if (!v._autoplayHooked) {
      v._autoplayHooked = true;
      v.addEventListener("loadedmetadata", function () { considerSound(v); tryPlay(); });
      v.addEventListener("canplay", function () { considerSound(v); tryPlay(); });
      v.addEventListener("playing", function () { setTimeout(function () { considerSound(v); }, 250); });
    }
    tryPlay();
    considerSound(v);
  }

  function startMedia() {
    var videos = document.querySelectorAll("video");
    for (var i = 0; i < videos.length; i++) {
      var v = videos[i];
      if (v.id === "join-promo") continue;
      var heroClip = v.closest && v.closest(".hero-videos");
      var wants = v.hasAttribute("autoplay") || v.hasAttribute("data-autoplay") || (heroClip && v.classList.contains("over"));
      if (heroClip) prepHeroVideo(v);
      considerSound(v);
      if (!wants) continue;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) continue;
      armAutoplay(v, v.hasAttribute("loop") || v.hasAttribute("data-autoplay"));
    }
  }

  function bindHero() {
    var box = document.querySelector(".hero-videos");
    if (!box) return;
    var hero = box.closest(".home-hero");
    var clips = HERO_CLIPS.map(function (_, i) { return heroSrc(i); });
    var slots = box.querySelectorAll("video");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      box.classList.add("off");
      for (var r = 0; r < slots.length; r++) {
        slots[r].removeAttribute("autoplay");
        slots[r].removeAttribute("src");
        slots[r].removeAttribute("poster");
        try { slots[r].pause(); } catch (e) {}
      }
      return;
    }
    if (slots.length < 2 || !clips.length) return;
    for (var s = 0; s < slots.length; s++) prepHeroVideo(slots[s]);
    var active = 0;
    var clipAt = [0, 1 % clips.length];
    var fading = false;
    var fadeMs = 1600;
    slots[0]._heroSrc = slots[0]._heroSrc || clips[0];
    slots[1]._heroSrc = slots[1]._heroSrc || clips[1 % clips.length];

    function showGesture() {
      if (hero) hero.classList.add("needs-gesture");
    }
    function clearGesture() {
      if (hero) hero.classList.remove("needs-gesture");
    }
    function autoplayBlocked(err) {
      if (!err || err.name === "NotAllowedError") return true;
      return /not allowed|user gesture|interact with|user agent/i.test(String(err && err.message || ""));
    }
    function restack() {
      for (var i = 0; i < slots.length; i++) {
        var v = slots[i];
        var top = i === active;
        v.classList.toggle("over", top);
        v.classList.toggle("under", !top);
        v.classList.toggle("on", top);
        if (!v.classList.contains("fading")) v.style.opacity = "1";
      }
    }
    function arm(el, src) {
      prepHeroVideo(el);
      el.autoplay = false;
      el.removeAttribute("autoplay");
      if (el._heroSrc === src && el.getAttribute("src")) return;
      el._heroSrc = src;
      el.src = src;
      el.addEventListener("loadeddata", function parkFrame() {
        if (el.classList.contains("over")) return;
        try {
          if (el.currentTime < 0.001) el.currentTime = 0.001;
        } catch (e) {}
        try { el.pause(); } catch (e) {}
      }, { once: true });
    }
    function play(v) {
      if (!v || box.classList.contains("off")) return;
      prepHeroVideo(v);
      v.autoplay = true;
      var wasLoop = v.loop || v.hasAttribute("loop");
      v.loop = false;
      v.removeAttribute("loop");
      if (wasLoop && isFinite(v.duration) && v.currentTime > v.duration - fadeMs / 1000 - 0.3) {
        try { v.currentTime = 0.05; } catch (e) {}
      }
      v.setAttribute("autoplay", "");
      box.classList.remove("off");
      v.classList.add("on", "over");
      var result = v.play();
      if (result && result.then) {
        result.then(function () { clearGesture(); }).catch(function (err) {
          if (err && err.name === "AbortError") return;
          if (autoplayBlocked(err)) showGesture();
        });
      }
      return result;
    }
    function goNext() {
      if (fading || box.classList.contains("off")) return;
      fading = true;
      var outgoing = active;
      var incoming = outgoing ? 0 : 1;
      var incomingClip = clipAt[incoming];
      var prev = slots[outgoing];
      var next = slots[incoming];
      var started = false;
      function begin() {
        if (started || !next.isConnected) return;
        if (!(next.videoWidth > 1)) return;
        started = true;
        next.removeEventListener("playing", onPlaying);
        prev.classList.add("over", "fading");
        next.classList.add("under");
        next.classList.remove("over");
        prev.style.opacity = "1";
        void prev.offsetWidth;
        prev.style.opacity = "0";
        active = incoming;
        setTimeout(function () {
          if (!next.isConnected) { fading = false; return; }
          prev.classList.remove("fading", "over", "on");
          prev.classList.add("under");
          prev.style.opacity = "1";
          next.classList.remove("under");
          next.classList.add("over", "on");
          try { prev.pause(); } catch (e) {}
          var follow = (incomingClip + 1) % clips.length;
          arm(prev, clips[follow]);
          clipAt[outgoing] = follow;
          fading = false;
        }, fadeMs);
      }
      function onPlaying() { begin(); }
      next.addEventListener("playing", onPlaying);
      prepHeroVideo(next);
      next.autoplay = true;
      try {
        if (next.currentTime > 0.2 || next.currentTime < 0.001) next.currentTime = 0.001;
      } catch (e) {}
      var result = next.play();
      if (result && result.then) {
        result.then(function () { if (next.videoWidth > 1) begin(); }).catch(function (err) {
          if (err && err.name === "AbortError") return;
          if (autoplayBlocked(err)) showGesture();
        });
      }
      setTimeout(function () {
        if (started || !next.isConnected) return;
        fading = false;
        next.removeEventListener("playing", onPlaying);
        try { next.pause(); } catch (e) {}
        restack();
      }, 1200);
    }
    for (var i = 0; i < slots.length; i++) {
      (function (v) {
        v.addEventListener("playing", function () {
          if (v === slots[active]) clearGesture();
        });
        v.addEventListener("error", function () {
          if (v !== slots[active] || fading) return;
          goNext();
        });
        v.addEventListener("timeupdate", function () {
          if (v !== slots[active] || fading || !isFinite(v.duration)) return;
          if (v.currentTime >= v.duration - fadeMs / 1000) goNext();
        });
        v.addEventListener("ended", function () {
          if (v === slots[active]) goNext();
        });
      })(slots[i]);
    }
    slots[1].preload = "none";
    slots[1].setAttribute("preload", "none");
    function armNextWhenReady() {
      if (!slots[1].getAttribute("src")) arm(slots[1], clips[clipAt[1]]);
    }
    slots[0].addEventListener("playing", armNextWhenReady, { once: true });
    setTimeout(armNextWhenReady, 2500);
    if (slots[1].getAttribute("src")) {
      (function (el) {
        function park() {
          if (el.classList.contains("over")) return;
          try { if (el.currentTime < 0.001) el.currentTime = 0.001; } catch (e) {}
          try { el.pause(); } catch (e) {}
        }
        if (el.readyState >= 2) park();
        else el.addEventListener("loadeddata", park, { once: true });
      })(slots[1]);
    }
    restack();
    box.classList.remove("off");
    if (hero && !hero._heroClick) {
      hero._heroClick = true;
      hero.addEventListener("click", function () {
        if (!hero.classList.contains("needs-gesture")) return;
        play(slots[active]);
      });
    }
    if ("IntersectionObserver" in window && hero) {
      var io = new IntersectionObserver(function (ents) {
        var vis = ents[0] && ents[0].isIntersecting;
        if (!vis) {
          if (fading) return;
          for (var n = 0; n < slots.length; n++) {
            try { slots[n].pause(); } catch (e) {}
          }
        } else {
          play(slots[active]);
        }
      }, { threshold: 0.2 });
      io.observe(hero);
    }
    play(slots[active]);
  }

  function bindPromo() {
    var nodes = document.querySelectorAll("video[data-autoplay]:not(#join-promo)");
    if (!nodes.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (var n = 0; n < nodes.length; n++) {
      (function (v) {
        armAutoplay(v, true);
        v.addEventListener("pause", function () {
          if (v._auto) { v._auto = false; return; }
          if (v._resumeOnce) {
            v._resumeOnce = false;
            var again = v.play();
            if (again && again.catch) again.catch(function () {});
            return;
          }
          v._userPaused = true;
        });
        v.addEventListener("play", function () { v._userPaused = false; });
      })(nodes[n]);
    }
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (ents) {
      for (var i = 0; i < ents.length; i++) {
        var v = ents[i].target;
        if (ents[i].isIntersecting) {
          if (v._userPaused) continue;
          armAutoplay(v, true);
        } else if (!v.paused && v.currentTime > 0) {
          v._auto = true;
          v.pause();
        }
      }
    }, { threshold: 0.15 });
    for (var j = 0; j < nodes.length; j++) io.observe(nodes[j]);
  }

  function ensureDisclaimer() {
    var host = document.getElementById("idx-page-disclaimer");
    if (!host) {
      host = document.createElement("div");
      host.id = "idx-page-disclaimer";
      host.className = "idx-page-disclaimer";
      var footer = document.getElementById("site-footer");
      if (footer && footer.parentNode) footer.parentNode.insertBefore(host, footer);
      else if (document.body) document.body.appendChild(host);
    }
    if (host.getAttribute("data-filled") === "1" || (host.innerHTML && host.innerHTML.trim())) return;
    host.setAttribute("data-filled", "1");
    host.innerHTML =
      '<div class="idx-wrap"><div class="idx-disclaimer">' +
        '<div class="idx-disclaimer-bar" aria-hidden="true"></div>' +
        "<div>" +
          "<b>Listing data from California Regional MLS.</b> " +
          "Information deemed reliable but not guaranteed. Data provided by CRMLS. " +
          "This information is for your personal, non-commercial use and may not be used for any purpose other than to identify prospective properties you may be interested in purchasing. " +
          "Listing Agent and Listing Office are shown on each listing. " +
          'Accuracy comments: <a href="mailto:info@enesmarealty.com">info@enesmarealty.com</a>.' +
        "</div>" +
      "</div></div>";
  }

  function ensureSeo() {
    var head = document.head;
    if (!head) return;
    function has(sel) { return !!head.querySelector(sel); }
    var title = document.title || "ENESMA Realty";
    var descNode = head.querySelector('meta[name="description"]');
    var desc = descNode ? descNode.getAttribute("content") : "";
    var imageNode = head.querySelector('meta[property="og:image"]');
    var image = imageNode ? imageNode.getAttribute("content") : "https://www.enesmarealty.com/assets/scenic-socal.jpg";
    function addMeta(attr, key, value) {
      if (has("meta[" + attr + '="' + key + '"]')) return;
      var meta = document.createElement("meta");
      meta.setAttribute(attr, key);
      meta.setAttribute("content", value);
      head.appendChild(meta);
    }
    addMeta("name", "twitter:card", "summary_large_image");
    addMeta("name", "twitter:title", title);
    if (desc) addMeta("name", "twitter:description", desc);
    addMeta("name", "twitter:image", image);
    if (!head.querySelector('script[type="application/ld+json"]')) {
      var ld = document.createElement("script");
      ld.type = "application/ld+json";
      ld.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "RealEstateAgent",
        name: "ENESMA Realty",
        url: "https://www.enesmarealty.com/",
        email: "info@enesmarealty.com",
        telephone: "+1-909-566-0505",
        areaServed: "California",
        image: image
      });
      head.appendChild(ld);
    }
  }

  function boot() {
    if (window.__ENESMA_LOCK_REDIRECT) return;
    paintChrome();
    ensureDisclaimer();
    ensureSeo();
  }

  function refreshLockedChrome() {
    if (!locked() || window.__ENESMA_LOCK_REDIRECT) return;
    paintChrome();
    var agent = lockedAgent();
    var home = lockedHomeHref();
    var brands = document.querySelectorAll("a.brand");
    for (var i = 0; i < brands.length; i++) {
      brands[i].setAttribute("href", home);
      if (agent && agent.name) brands[i].setAttribute("aria-label", agent.name);
    }
    if (lockApi() && lockApi().guardDom) lockApi().guardDom(document);
  }

  function refreshAgentMenu() {
    var menu = document.getElementById("agents-menu");
    if (menu) menu.innerHTML = agentMenu();
  }
  window.addEventListener("enesma-roster", function () {
    refreshAgentMenu();
    if (locked()) refreshLockedChrome();
    else if (isAgentWebsite()) paintChrome();
  });
  window.addEventListener("enesma-agent-site", function () {
    if (locked()) refreshLockedChrome();
    else paintChrome();
  });
  window.addEventListener("enesma-lock", refreshLockedChrome);

  function whenDomReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  function start() {
    // The header and footer paint at once from whatever roster is on hand.
    // The Agents menu is refreshed when the roster (cache, local or live) arrives.
    whenDomReady(boot);
    // Hero and promo video binding runs exactly as before: after the roster chain settles.
    var mediaDone = false;
    function media() {
      if (mediaDone) return;
      mediaDone = true;
      whenDomReady(function () { bindHero(); bindPromo(); });
    }
    var ready = window.ENESMA_ROSTER_READY;
    if (ready && ready.then) ready.then(media, media);
    else media();
  }

  maybePlayIntro();
  startMedia();
  start();
})();
