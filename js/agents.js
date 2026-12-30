/* Public agent profiles. The roster, the Agents menu, clean
   /firstnamelastname/ websites, /agents/<slug>/, and
   /agents/profile/?a=<slug> all render from the shared roster feed
   (data/roster-feed.json → feedUrl). data/roster.json is used only when
   that feed fails, times out, or returns no agents. A static profile
   folder fills from the feed too. Office phone (909) 566-0505 stays on
   the brokerage footer and Contact page, not on an agent's own line.

   Add an agent in the Agent Hub. The feed picks them up. Clean
   /firstnamelastname URLs work on day one through 404.html. A static
   folder is optional. Do not invent a bio.
*/
(function () {
  var SOCIAL_ICONS = {
  "facebook": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
  "instagram": "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077",
  "tiktok": "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
  "x": "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z",
  "linkedin": "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  "youtube": "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
  "zillow": "M12.006 0L1.086 8.627v3.868c3.386-2.013 11.219-5.13 14.763-6.015.11-.024.16.005.227.078.372.427 1.586 1.899 1.916 2.301a.128.128 0 0 1-.03.195 43.607 43.607 0 0 0-6.67 6.527c-.03.037-.006.043.012.03 2.642-1.134 8.828-2.94 11.622-3.452V8.627zm-.48 11.177c-2.136.708-8.195 3.307-10.452 4.576V24h21.852v-7.936c-2.99.506-11.902 3.16-15.959 5.246a.183.183 0 0 1-.23-.036l-2.044-2.429c-.055-.061-.062-.098.011-.208 1.574-2.3 4.789-5.899 6.833-7.418.042-.03.031-.06-.012-.042Z"
};


  /* Roster comes from data/roster-feed.json. An empty feedUrl uses
     data/roster.json. Set feedUrl to the Agent Hub public roster URL
     when that feed is live. See the README. */

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function root() {
    var body = document.body;
    if (body && body.hasAttribute("data-root")) return body.getAttribute("data-root");
    if (window.__ENESMA_BASE) return window.__ENESMA_BASE;
    return "";
  }

  function telHref(phone) {
    var digits = String(phone || "").replace(/\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
    if (digits.length === 10) digits = "1" + digits;
    return "tel:+" + digits;
  }

  function formatPhone(phone) {
    var digits = String(phone || "").replace(/\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
    if (digits.length === 10) return digits.slice(0, 3) + "." + digits.slice(3, 6) + "." + digits.slice(6);
    return String(phone || "");
  }

  function socialIcon(label) {
    var d = SOCIAL_ICONS[String(label || "").toLowerCase()];
    if (!d) return "";
    return '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="#000000" d="' + d + '"/></svg>';
  }

  function bySlug(slug) {
    var list = window.ENESMA_AGENTS || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].slug === slug) return list[i];
    }
    return null;
  }

  function cleanKey(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function byCleanKey(key) {
    key = cleanKey(key);
    if (!key) return null;
    var list = window.ENESMA_AGENTS || [];
    for (var i = 0; i < list.length; i++) {
      var agent = list[i];
      if (cleanKey(agent.name) === key || cleanKey(agent.slug) === key) return agent;
    }
    return null;
  }

  function isHiddenAgent(raw) {
    var slug = String((raw && raw.slug) || "").trim().toLowerCase();
    var name = String((raw && raw.name) || "");
    var email = String((raw && raw.email) || "").trim().toLowerCase();
    if (slug === "play-reviewer") return true;
    if (/play\s*reviewer/i.test(name)) return true;
    if (/@mail\.grokbot\.com$/i.test(email)) return true;
    if (email.indexOf("enesma+reviewer@") === 0) return true;
    return false;
  }

  function displayRole(agent) {
    var slug = String((agent && agent.slug) || "").trim().toLowerCase();
    var name = String((agent && agent.name) || "");
    var role = String((agent && (agent.role || agent.title)) || "");
    if (slug === "enrique-esparza" || /enrique\s+esparza/i.test(name)) return "Broker";
    if (/broker associate/i.test(role)) return "Broker Associate";
    return "Realtor";
  }

  function safeHttp(value) {
    var v = String(value || "").trim();
    if (/^https?:\/\//i.test(v)) return v;
    return "";
  }

  function safeMail(value) {
    var v = String(value || "").trim();
    if (!/^[^\s<>"']+@[^\s<>"']+\.[^\s<>"']+$/.test(v)) return "";
    return "mailto:" + v;
  }

  function socialRow(items) {
    return (items || []).map(function (s) {
      var href = safeHttp(s.href);
      if (!href) return "";
      var icon = socialIcon(s.label);
      return '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(s.label) + '" title="' + esc(s.label) + '">' + (icon || esc(s.label)) + "</a>";
    }).join("");
  }

  function resolveImg(img) {
    var value = String(img || "");
    if (!value) return "";
    /* https covers Drive and googleusercontent photo URLs from the feed. */
    if (/^(https?:|data:)/i.test(value)) return value;
    if (value.charAt(0) === "/") return value;
    return root() + value;
  }

  function localWebp(src) {
    var value = String(src || "");
    if (!value) return "";
    if (/\/assets\/agents\/[^/?#]+\.(png|jpe?g)(\?|$)/i.test(value) || /^assets\/agents\/[^/?#]+\.(png|jpe?g)(\?|$)/i.test(value)) {
      return value.replace(/\.(png|jpe?g)(\?|$)/i, ".webp$2");
    }
    if (/enesmarealty\.com\/assets\/agents\/[^/?#]+\.(png|jpe?g)(\?|$)/i.test(value)) {
      return value.replace(/\.(png|jpe?g)(\?|$)/i, ".webp$2");
    }
    return value;
  }

  function photoSrc(agent) {
    var src = localWebp(resolveImg(agent && agent.img));
    if (!src) return "";
    var version = String((agent && agent.updatedAt) || "").trim();
    if (!version) return src;
    return src + (src.indexOf("?") === -1 ? "?" : "&") + "v=" + encodeURIComponent(version);
  }

  function photoFallback(agent) {
    var src = resolveImg(agent && agent.img);
    if (!src) return "";
    if (/\.webp(\?|$)/i.test(src)) {
      var jpg = src.replace(/\.webp(\?|$)/i, ".jpg$1");
      return jpg;
    }
    return src;
  }

  var BADGE_LABELS = {
    "founder-realtor": "Founder Realtor",
    "top-producer-2027": "2027 Top Producer"
  };

  function badgeLabel(slug) {
    if (BADGE_LABELS[slug]) return BADGE_LABELS[slug];
    return String(slug || "").split("-").map(function (part) {
      if (!part) return "";
      return part.charAt(0).toUpperCase() + part.slice(1);
    }).join(" ");
  }

  function badgeHtml(slugs) {
    var items = (slugs || []).map(function (slug) {
      var label = badgeLabel(slug);
      var base = "https://agent.enesmarealty.com/assets/badges/" + slug;
      return (
        '<span class="agent-badge" title="' + esc(label) + '">' +
          "<picture>" +
            '<source srcset="' + esc(base + "-badge-anim-256.webp") + '" type="image/webp">' +
            '<img src="' + esc(base + "-badge-256.png") + '" alt="' + esc(label) + '" onerror="var b=this.closest(\'.agent-badge\'); if(b) b.hidden=true">' +
          "</picture>" +
        "</span>"
      );
    }).join("");
    if (!items) return "";
    return '<span class="agent-badges">' + items + "</span>";
  }

  function hideBrokenBadges(scope) {
    var node = scope || document;
    var imgs = node.querySelectorAll ? node.querySelectorAll(".agent-badge img") : [];
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        function hide() {
          var badge = img.closest ? img.closest(".agent-badge") : null;
          if (badge) badge.hidden = true;
        }
        img.addEventListener("error", hide);
      })(imgs[i]);
    }
  }

  function photoBlock(agent) {
    var src = photoSrc(agent);
    var fallback = photoFallback(agent);
    var img = src
      ? '<img src="' + esc(src) + '" width="700" height="700" alt="Portrait of ' + esc(agent.name) + '" referrerpolicy="no-referrer"' +
        (fallback && fallback !== src ? ' onerror="this.onerror=null;this.src=\'' + esc(fallback).replace(/'/g, "") + '\'"' : "") + ">"
      : "";
    return '<span class="agent-photo">' + img + badgeHtml(agent.badges) + "</span>";
  }

  function roleLine(agent) {
    var role = String(agent.role || "").trim();
    var dre = String(agent.dre || "").trim();
    if (role && dre) return role + " · DRE# " + dre;
    if (dre) return "DRE# " + dre;
    return role;
  }

  function contactHtml(a) {
    var bits = [];
    var tel = a.phone ? telHref(a.phone) : "";
    var mail = safeMail(a.email);
    var web = safeHttp(a.web);
    if (a.phone && tel.indexOf("tel:") === 0) bits.push('<a href="' + esc(tel) + '">' + esc(formatPhone(a.phone)) + "</a>");
    if (mail) bits.push('<a href="' + esc(mail) + '">' + esc(a.email) + "</a>");
    if (web) bits.push('<a href="' + esc(web) + '" target="_blank" rel="noopener noreferrer">' + esc(a.webLabel || a.web) + "</a>");
    if (!bits.length) return "";
    return '<p class="agent-contact">' + bits.join("") + "</p>";
  }

  function searchFormHtml(ids) {
    return (
      '<form class="idx-find" id="' + ids.form + '">' +
        '<div class="idx-find-bar">' +
          '<label class="idx-find-q">' +
            '<span class="sr-only">Search listings</span>' +
            '<input id="' + ids.q + '" type="search" placeholder="Address, ZIP, neighborhood, or MLS#" aria-label="Address, ZIP, neighborhood, or MLS number">' +
          "</label>" +
          '<button class="idx-go idx-go-icon" type="submit" aria-label="Search"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m20 20-4.2-4.2"/></svg></button>' +
          '<div class="idx-find-filters">' +
            '<button class="idx-filters-toggle" type="button" aria-expanded="false" aria-controls="' + ids.pop + '">Filters</button>' +
            '<div class="idx-filters-pop" id="' + ids.pop + '" hidden>' +
              '<label>Beds<select id="' + ids.beds + '"><option value="">Any beds</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option><option value="5">5+</option></select></label>' +
              '<label>Baths<select id="' + ids.baths + '"><option value="">Any baths</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option></select></label>' +
              '<label>Min price<select id="' + ids.min + '"><option value="">No min</option><option value="400000">$400,000</option><option value="500000">$500,000</option><option value="750000">$750,000</option><option value="1000000">$1,000,000</option></select></label>' +
              '<label>Max price<select id="' + ids.max + '"><option value="">No max</option><option value="500000">$500,000</option><option value="750000">$750,000</option><option value="1000000">$1,000,000</option><option value="1500000">$1,500,000</option></select></label>' +
              '<label>Property type<select id="' + ids.type + '"><option value="">Any type</option><option value="Single Family">Single family</option><option value="Condominium">Condo</option><option value="Townhouse">Townhouse</option></select></label>' +
              '<label>Status<select id="' + ids.status + '"><option value="">Coming Soon &amp; Active</option><option value="Coming Soon">Coming Soon</option><option value="Active">Active</option><option value="Active Under Contract">Active Under Contract</option><option value="Pending">Pending</option><option value="Sold">Sold</option></select></label>' +
              '<label>Sort<select id="' + ids.sort + '"><option value="newest">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>' +
            "</div>" +
          "</div>" +
        "</div>" +
      "</form>"
    );
  }

  function profileHtml(a) {
    var first = String(a.name || "").split(/\s+/)[0] || a.name;
    return (
      '<section class="agent-site">' +
        '<div class="agent-site-hero">' +
          '<div class="shell">' +
            '<article class="agent agent-site-profile">' +
              photoBlock(a) +
              '<div class="agent-body">' +
                '<div class="agent-info">' +
                  '<h1 class="agent-name">' + esc(a.name) + "</h1>" +
                  '<p class="agent-role">' + esc(roleLine(a)) + "</p>" +
                  ((a.languages && a.languages.length) ? '<p class="agent-langs">' + esc(a.languages.join(" · ")) + "</p>" : "") +
                  contactHtml(a) +
                  '<div class="socials">' + socialRow(a.social) + "</div>" +
                "</div>" +
                '<div class="bio">' + (a.bioHtml || "") + "</div>" +
              "</div>" +
            "</article>" +
          "</div>" +
        "</div>" +
        '<section class="idx-listings agent-site-idx" id="agent-idx-search">' +
          '<div class="idx-wrap">' +
            searchFormHtml({
              form: "agent-idx-form",
              q: "agent-idx-q",
              pop: "agent-idx-filters",
              beds: "agent-idx-beds",
              baths: "agent-idx-baths",
              min: "agent-idx-min",
              max: "agent-idx-max",
              type: "agent-idx-type",
              status: "agent-idx-status",
              sort: "agent-idx-sort"
            }) +
            '<div id="agent-my-listings" hidden><h3 class="agent-site-subhead">My Listings</h3><div id="agent-my-grid"></div><div class="idx-grid idx-grid-compact" id="agent-my-all" hidden></div></div>' +
            '<h3 class="agent-site-subhead">Featured Homes</h3>' +
            '<div id="agent-search-grid"></div>' +
          "</div>" +
        "</section>" +
        '<section class="idx-listings agent-site-sold" id="agent-sold" hidden>' +
          '<div class="idx-wrap">' +
            '<div class="idx-lh"><div><h2>Sold Properties</h2><div class="idx-mini-bar gold-g" aria-hidden="true"></div></div></div>' +
            '<div id="agent-sold-grid"></div>' +
            '<div class="idx-grid idx-grid-compact" id="agent-sold-all" hidden></div>' +
          "</div>" +
        "</section>" +
        '<section class="agent-site-contact" id="agent-contact">' +
          '<div class="shell">' +
            "<h2>Contact " + esc(first) + "</h2>" +
            '<p class="idx-form-note">Send a message directly to ' + esc(a.name) + " at ENESMA Realty.</p>" +
            '<form class="idx-form agent-contact-form" id="agent-contact-form">' +
              '<label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>' +
              '<label for="agent-lead-name">Full name</label><input id="agent-lead-name" required autocomplete="name">' +
              '<label for="agent-lead-phone">Phone</label><input id="agent-lead-phone" required autocomplete="tel">' +
              '<label for="agent-lead-email">Email</label><input id="agent-lead-email" type="email" required autocomplete="email">' +
              '<label for="agent-lead-msg">Message</label><textarea id="agent-lead-msg"></textarea>' +
              '<label><input id="agent-lead-consent" type="checkbox" required> I agree to be contacted by ENESMA Realty about my inquiry.</label>' +
              '<button class="idx-go" type="submit">Send to ' + esc(first) + "</button>" +
              '<p class="idx-form-note" id="agent-lead-status" hidden></p>' +
            "</form>" +
          "</div>" +
        "</section>" +
      "</section>"
    );
  }

  function rosterCard(a) {
    var href = esc(root() + (a.pageHref || ("agents/" + a.slug + "/")));
    var langs = a.languages || [];
    var phone = a.phone ? '<p class="agent-line">' + esc(formatPhone(a.phone)) + "</p>" : "";
    var email = a.email ? '<p class="agent-line">' + esc(a.email) + "</p>" : "";
    return (
      '<a class="agent-card" href="' + href + '" data-name="' + esc(a.name) + '" data-slug="' + esc(a.slug) + '" data-dre="' + esc(String(a.dre || "").replace(/\D/g, "")) + '" data-languages="' + esc(langs.join("|")) + '">' +
        photoBlock(a) +
        "<h2>" + esc(a.name) + "</h2>" +
        '<p class="agent-role">' + esc(roleLine(a)) + "</p>" +
        phone +
        email +
      "</a>"
    );
  }

  /* /agents/ roster order: Enrique Esparza is always pinned first. The other
     agents are sorted by rolling last-12-months CRMLS closed sales volume
     (high to low), ties by deal count (high to low), then name A-Z. Until the
     production data arrives (or if it fails), the others stay A-Z. The header
     Agents menu keeps the feed's alphabetical order. */
  var PRODUCTION_URL = "https://enesma-idx.enesma.workers.dev/agent-production?dres=";
  var PRODUCTION_KEY = "enesma_agent_production_v1";
  var PRODUCTION_MS = 6 * 60 * 60 * 1000;
  var productionByDre = null;
  var productionRequestedFor = "";

  function dreDigits(v) {
    return String(v || "").replace(/\D/g, "").replace(/^0+/, "");
  }

  function isPinnedBroker(a) {
    if (!a) return false;
    var slug = String(a.slug || "").trim().toLowerCase();
    if (slug === "enrique-esparza" || slug === "enriqueesparza") return true;
    if (dreDigits(a.dre) === "1926362") return true;
    return /^\s*enrique\s+esparza/i.test(String(a.name || ""));
  }

  function byName(a, b) {
    return String(a.name || "").localeCompare(String(b.name || ""), "en", { sensitivity: "base" });
  }

  function productionFor(a) {
    if (!productionByDre) return null;
    var d = dreDigits(a && a.dre);
    return d && productionByDre[d] ? productionByDre[d] : null;
  }

  function sortedRoster() {
    var list = (window.ENESMA_AGENTS || []).slice();
    var pinned = list.filter(isPinnedBroker).sort(byName);
    var rest = list.filter(function (a) { return !isPinnedBroker(a); });
    rest.sort(function (a, b) {
      if (productionByDre) {
        var pa = productionFor(a) || { volume: 0, deals: 0 };
        var pb = productionFor(b) || { volume: 0, deals: 0 };
        if ((Number(pb.volume) || 0) !== (Number(pa.volume) || 0)) return (Number(pb.volume) || 0) - (Number(pa.volume) || 0);
        if ((Number(pb.deals) || 0) !== (Number(pa.deals) || 0)) return (Number(pb.deals) || 0) - (Number(pa.deals) || 0);
      }
      return byName(a, b);
    });
    return pinned.concat(rest);
  }

  function rosterHtml() {
    return sortedRoster().map(rosterCard).join("");
  }

  function readProductionCache(key) {
    try {
      var saved = JSON.parse(window.localStorage.getItem(PRODUCTION_KEY) || "null");
      if (!saved || saved.key !== key || !saved.at || !saved.map) return null;
      if (Date.now() - saved.at > PRODUCTION_MS) return null;
      return saved.map;
    } catch (e) { return null; }
  }

  function writeProductionCache(key, map) {
    try { window.localStorage.setItem(PRODUCTION_KEY, JSON.stringify({ key: key, at: Date.now(), map: map })); } catch (e) {}
  }

  function reorderRosterCards() {
    var roster = document.getElementById("agent-roster");
    if (!roster) return;
    var cards = Array.prototype.slice.call(roster.querySelectorAll(".agent-card"));
    if (!cards.length) return;
    var order = sortedRoster().map(function (a) { return a.slug; });
    cards.sort(function (x, y) {
      return order.indexOf(x.getAttribute("data-slug")) - order.indexOf(y.getAttribute("data-slug"));
    });
    cards.forEach(function (card) { roster.appendChild(card); });
    applyRosterFilter();
  }

  function loadProduction() {
    if (!document.getElementById("agent-roster")) return;
    var dres = [];
    (window.ENESMA_AGENTS || []).forEach(function (a) {
      var raw = String(a.dre || "").replace(/\D/g, "");
      if (/^\d{6,10}$/.test(raw) && dres.indexOf(raw) === -1) dres.push(raw);
    });
    if (!dres.length) return;
    dres.sort();
    var key = dres.join(",");
    if (productionRequestedFor === key && productionByDre) return;
    var cached = readProductionCache(key);
    if (cached) {
      productionByDre = cached;
      productionRequestedFor = key;
      reorderRosterCards();
      return;
    }
    if (productionRequestedFor === key) return;
    productionRequestedFor = key;
    if (typeof fetch !== "function") return;
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : 0;
    fetch(PRODUCTION_URL + encodeURIComponent(key), { method: "GET", credentials: "omit", signal: ctrl ? ctrl.signal : undefined })
      .then(function (res) {
        if (timer) clearTimeout(timer);
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then(function (data) {
        if (!data || data.ok === false || !Array.isArray(data.agents)) throw new Error("shape");
        var map = {};
        data.agents.forEach(function (row) {
          var d = dreDigits(row && row.dre);
          if (d) map[d] = { volume: Number(row.volume) || 0, deals: Number(row.deals) || 0 };
        });
        productionByDre = map;
        writeProductionCache(key, map);
        reorderRosterCards();
      })
      .catch(function () {
        /* Keep Enrique first and the others A-Z. Allow a retry on the next roster refresh. */
        if (timer) clearTimeout(timer);
        productionRequestedFor = "";
      });
  }

  function applyRosterFilter() {
    var roster = document.getElementById("agent-roster");
    var search = document.getElementById("agent-search");
    var language = document.getElementById("agent-language");
    var empty = document.getElementById("agent-empty");
    if (!roster) return;
    var q = search ? String(search.value || "").trim().toLowerCase() : "";
    var lang = language ? String(language.value || "") : "";
    var cards = roster.querySelectorAll(".agent-card");
    var shown = 0;
    for (var i = 0; i < cards.length; i++) {
      var name = String(cards[i].getAttribute("data-name") || "").toLowerCase();
      var langs = String(cards[i].getAttribute("data-languages") || "").split("|").filter(Boolean);
      var okName = !q || name.indexOf(q) !== -1;
      var okLang = !lang || langs.indexOf(lang) !== -1;
      var show = okName && okLang;
      cards[i].hidden = !show;
      if (show) shown += 1;
    }
    if (empty) empty.hidden = shown !== 0;
  }

  function fillLanguages() {
    var language = document.getElementById("agent-language");
    if (!language) return;
    var seen = {};
    var names = [];
    (window.ENESMA_AGENTS || []).forEach(function (a) {
      (a.languages || []).forEach(function (lang) {
        if (!lang || seen[lang]) return;
        seen[lang] = true;
        names.push(lang);
      });
    });
    names.sort(function (a, b) { return a.localeCompare(b); });
    var current = language.value;
    language.innerHTML = '<option value="">All Languages</option>';
    names.forEach(function (lang) {
      var opt = document.createElement("option");
      opt.value = lang;
      opt.textContent = lang;
      language.appendChild(opt);
    });
    if (current && seen[current]) language.value = current;
  }

  function bindRoster() {
    var search = document.getElementById("agent-search");
    var language = document.getElementById("agent-language");
    if (search && !search._enesmaBound) {
      search._enesmaBound = true;
      search.addEventListener("input", applyRosterFilter);
    }
    if (language && !language._enesmaBound) {
      language._enesmaBound = true;
      language.addEventListener("change", applyRosterFilter);
    }
    fillLanguages();
    applyRosterFilter();
  }

  function missingHtml() {
    return (
      '<section class="page-hero">' +
        '<p class="kicker">SOUTHERN CALIFORNIA</p>' +
        '<h1>Agent Not Found</h1>' +
        '<div class="gold-rule" aria-hidden="true"></div>' +
        '<div class="red-fade" aria-hidden="true"></div>' +
      "</section>" +
      '<section class="not-found"><div class="shell">' +
        "<p>That agent is not on the ENESMA Realty roster.</p>" +
        '<div class="cta-wrap"><a class="cta" href="' + root() + 'agents/">Meet Our Agents</a></div>' +
      "</div></section>"
    );
  }

  function pagePath() {
    var path = location.pathname || "";
    var marker = "/enesma-www/";
    var at = path.indexOf(marker);
    if (at !== -1) return path.slice(at + marker.length - 1);
    return path;
  }

  function querySlug() {
    var value = "";
    var params = new URLSearchParams(location.search);
    try { value = params.get("a") || params.get("agent") || ""; }
    catch (e) { value = ""; }
    value = String(value).trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) return "";
    return value;
  }

  function requestedSlug() {
    var body = document.body;
    var explicit = body && body.getAttribute("data-agent");
    if (explicit) return String(explicit).trim().toLowerCase();
    var path = pagePath();
    if (/\/agents\/profile\/?$/i.test(path)) return querySlug();
    if (body && body.getAttribute("data-page") === "404") {
      var match = path.match(/\/agents\/([a-z0-9-]+)\/?$/i);
      if (match && match[1].toLowerCase() !== "profile") return match[1].toLowerCase();
    }
    return "";
  }

  var RESERVED_ROOTS = {
    buy: 1, sell: 1, refinance: 1, join: 1, agents: 1, contact: 1,
    homes: 1, assets: 1, css: 1, js: 1, data: 1, "idx-worker": 1, "404": 1
  };

  function cleanRouteKey() {
    var body = document.body;
    if (body && body.getAttribute("data-agent")) return "";
    var stripped = String(pagePath() || "").replace(/^\/+|\/+$/g, "");
    if (!stripped || stripped.indexOf("/") !== -1) return "";
    if (RESERVED_ROOTS[stripped.toLowerCase()]) return "";
    if (!/^[a-z0-9-]+$/i.test(stripped)) return "";
    return cleanKey(stripped);
  }

  var missingPending = false;

  function mount() {
    var body = document.body;
    if (!body) return;
    var main = document.getElementById("main");
    var slug = requestedSlug();
    var profileRoute = /\/agents\/profile\/?$/i.test(pagePath());
    var cleanKeyRoute = (!slug && !profileRoute) ? cleanRouteKey() : "";
    if ((slug || profileRoute || cleanKeyRoute) && main) {
      var agent = slug ? bySlug(slug) : (cleanKeyRoute ? byCleanKey(cleanKeyRoute) : null);
      if (!agent) {
        if (!window.ENESMA_ROSTER_FINAL) { missingPending = true; return; }
        if (cleanKeyRoute && !slug && !profileRoute) return;
        document.title = "Agent Not Found · ENESMA Realty";
        main.innerHTML = missingHtml();
        return;
      }
      document.title = agent.name + " · ENESMA Realty";
      document.body.classList.add("idx-page");
      document.body.setAttribute("data-page", "agents");
      document.body.setAttribute("data-idx-agent", agent.slug);
      main.innerHTML = profileHtml(agent);
      hideBrokenBadges(main);
      if (window.ENESMA_IDX && window.ENESMA_IDX.rememberAgent) window.ENESMA_IDX.rememberAgent(agent);
      try { window.dispatchEvent(new Event("enesma-agent-site")); } catch (e) {}
      return;
    }
    var roster = document.getElementById("agent-roster");
    if (roster) {
      if (!(window.ENESMA_AGENTS || []).length) {
        roster.innerHTML = '<p class="roster-empty">Agents Are Temporarily Unavailable.</p>';
      } else {
        roster.innerHTML = rosterHtml();
      }
      hideBrokenBadges(roster);
      bindRoster();
      loadProduction();
    }
  }

  function whenDom(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  var FEED_MS = 12000;

  function loadJson(url, ms) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || FEED_MS) : 0;
    return fetch(url, {
      method: "GET",
      redirect: "follow",
      credentials: "omit",
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function postJson(url) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, FEED_MS) : 0;
    return fetch(url, {
      method: "POST",
      redirect: "follow",
      credentials: "omit",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: '{"action":"publicAgents"}',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function isCors(err) {
    var msg = String(err && (err.message || err) || "");
    return !!(err && (err.name === "TypeError" || /cors|failed to fetch|networkerror/i.test(msg)));
  }

  function asList(data) {
    if (Array.isArray(data)) return data;
    if (!data || typeof data !== "object") return null;
    if (data.ok === false) throw new Error("not-ok");
    var body = data.data && typeof data.data === "object" ? data.data : data;
    if (Array.isArray(body)) return body;
    if (Array.isArray(body.agents)) return body.agents;
    if (Array.isArray(data.agents)) return data.agents;
    return null;
  }

  function bioHtmlFromText(text) {
    return String(text || "").replace(/\r\n/g, "\n").split(/\n\s*\n/).map(function (part) {
      var trimmed = part.trim();
      if (!trimmed) return "";
      return "<p>" + esc(trimmed).replace(/\n/g, "<br>") + "</p>";
    }).filter(Boolean).join("");
  }

  function safeImg(value) {
    var v = String(value || "").trim();
    /* Feed photos may be https URLs on Drive, googleusercontent, or this site. */
    if (/^https?:\/\//i.test(v)) return v;
    if (v.charAt(0) === "/" || /^assets\//.test(v)) return v;
    return "";
  }

  function badgeSlugs(raw) {
    var out = [];
    var seen = {};
    if (!Array.isArray(raw)) return out;
    raw.forEach(function (item) {
      var slug = String(item || "").trim().toLowerCase();
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || seen[slug]) return;
      seen[slug] = true;
      out.push(slug);
    });
    return out;
  }

  function normalizeAgent(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (isHiddenAgent(raw)) return null;
    var slug = String(raw.slug || "").trim().toLowerCase();
    var name = String(raw.name || "").trim();
    if (!slug || !name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
    // English is included for every agent by default (Enrique, Dec 22, 2026).
    var languages = ["English"];
    var seenLang = { english: true };
    var rawLangs = Array.isArray(raw.languages) ? raw.languages : String(raw.languages || "").split(/[,;/|]+/);
    rawLangs.forEach(function (lang) {
      var value = String(lang || "").replace(/\s+/g, " ").trim();
      var key = value.toLowerCase();
      if (!value || seenLang[key]) return;
      seenLang[key] = true;
      languages.push(value);
    });
    var source = Array.isArray(raw.links) ? raw.links : (Array.isArray(raw.social) ? raw.social : []);
    var social = [];
    source.forEach(function (item) {
      if (!item) return;
      var href = safeHttp(item.href);
      if (!href) return;
      social.push({ label: String(item.label || "Link").trim() || "Link", href: href });
    });
    var bioHtml = "";
    if (typeof raw.bio === "string") bioHtml = bioHtmlFromText(raw.bio);
    else if (typeof raw.bioHtml === "string") bioHtml = raw.bioHtml;
    return {
      id: String(raw.id || ""),
      slug: slug,
      name: name,
      role: displayRole({ slug: slug, name: name, role: String(raw.title || raw.role || "") }),
      phone: String(raw.phone || ""),
      email: String(raw.email || ""),
      web: safeHttp(raw.website || raw.web || ""),
      webLabel: String(raw.websiteLabel || raw.webLabel || ""),
      dre: String(raw.dre || ""),
      img: safeImg(raw.photoUrl || raw.img || ""),
      photoSource: (function () {
        var source = String(raw.photoSource || "").trim().toLowerCase();
        return source === "drive" || source === "static" ? source : "";
      })(),
      updatedAt: String(raw.updatedAt || "").trim(),
      languages: languages,
      social: social,
      badges: badgeSlugs(raw.badges),
      bioHtml: bioHtml
    };
  }

  function normalizeList(data) {
    var list = asList(data);
    if (!list) throw new Error("shape");
    return list.map(normalizeAgent).filter(Boolean);
  }

  function agentHref(agent) {
    var key = cleanKey(agent && agent.name) || cleanKey(agent && agent.slug);
    if (key) return key + "/";
    return "agents/";
  }

  var lastSig = null;

  function publish(list) {
    window.ENESMA_AGENTS = (list || []).map(function (agent) {
      agent.pageHref = agentHref(agent);
      return agent;
    });
    var sig = JSON.stringify(window.ENESMA_AGENTS) + JSON.stringify(window.ENESMA_STATIC_SLUGS || {});
    if (sig !== lastSig) {
      lastSig = sig;
      whenDom(mount);
      try { window.dispatchEvent(new Event("enesma-roster")); } catch (e) {}
    }
    return window.ENESMA_AGENTS;
  }

  function markFinal() {
    window.ENESMA_ROSTER_FINAL = true;
    if (missingPending) {
      missingPending = false;
      whenDom(mount);
    }
  }

  /* First paint uses a saved feed copy when one exists, otherwise
     data/roster.json, so agent pages and lead routing never wait on the
     Apps Script feed. The live feed then refreshes in the background.
     A failed or empty refresh never wipes a roster that already painted. */
  var CACHE_KEY = "enesma_public_roster_v3";
  var CACHE_MS = 24 * 60 * 60 * 1000;
  var REFRESH_MS = 2 * 60 * 1000;

  function readCache() {
    var stores = [];
    try { stores.push(window.localStorage); } catch (e) {}
    try { stores.push(window.sessionStorage); } catch (e) {}
    for (var i = 0; i < stores.length; i++) {
      try {
        var parsed = JSON.parse(stores[i].getItem(CACHE_KEY) || "null");
        if (!parsed || !parsed.at || !parsed.agents || !parsed.agents.length) continue;
        if (Date.now() - parsed.at > CACHE_MS) continue;
        var list = parsed.agents.map(normalizeAgent).filter(Boolean);
        if (!list.length) continue;
        return { at: parsed.at, list: list, slugs: parsed.slugs || [] };
      } catch (e) {}
    }
    return null;
  }

  function writeCache(list) {
    var slugs = Object.keys(window.ENESMA_STATIC_SLUGS || {});
    var data = JSON.stringify({ at: Date.now(), agents: list, slugs: slugs });
    try { window.localStorage.setItem(CACHE_KEY, data); } catch (e) {}
    try { window.sessionStorage.removeItem(CACHE_KEY); } catch (e) {}
  }

  function setSlugs(known) {
    var map = {};
    for (var i = 0; i < (known || []).length; i++) map[String(known[i] || "").toLowerCase()] = true;
    window.ENESMA_STATIC_SLUGS = map;
  }

  function keepPopulated(list) {
    var current = window.ENESMA_AGENTS || [];
    if ((!list || !list.length) && current.length) return current;
    return list || [];
  }

  function loadLocal() {
    return loadJson(root() + "data/roster.json", 6000).then(function (data) {
      return publish(keepPopulated(normalizeList(data)));
    });
  }

  function loadRemote(url) {
    return loadJson(url, FEED_MS).catch(function (err) {
      if (!isCors(err)) throw err;
      return postJson(url);
    }).then(function (data) {
      var list = normalizeList(data);
      if (!list.length) throw new Error("empty");
      writeCache(list);
      return publish(list);
    });
  }

  var localOnly = root() + "data/roster.json";
  window.ENESMA_AGENTS = window.ENESMA_AGENTS || [];
  window.ENESMA_STATIC_SLUGS = window.ENESMA_STATIC_SLUGS || {};
  window.ENESMA_ROSTER_FINAL = false;

  var cached = readCache();
  if (cached) {
    setSlugs(cached.slugs);
    publish(cached.list);
  }

  var localReady = cached
    ? Promise.resolve(window.ENESMA_AGENTS)
    : loadLocal().catch(function () { return window.ENESMA_AGENTS || []; });

  window.ENESMA_ROSTER_READY = localReady.then(function () {
    return loadJson(root() + "data/roster-feed.json", 6000).catch(function () {
      return { feedUrl: "" };
    });
  }).then(function (cfg) {
    setSlugs((cfg && cfg.staticSlugs) || []);
    var feed = String((cfg && cfg.feedUrl) || "").trim();
    function localFallback() {
      if ((window.ENESMA_AGENTS || []).length) return Promise.resolve(window.ENESMA_AGENTS);
      return loadLocal().catch(function () { return publish(keepPopulated([])); });
    }
    if (!feed || feed === localOnly) {
      return localFallback().then(function (r) { markFinal(); return r; });
    }
    var remote = loadRemote(feed).catch(localFallback);
    if ((window.ENESMA_AGENTS || []).length) {
      if (cached && Date.now() - cached.at < REFRESH_MS) {
        remote.then(markFinal, markFinal);
        return window.ENESMA_AGENTS;
      }
      remote.then(markFinal, markFinal);
      return window.ENESMA_AGENTS;
    }
    return remote.then(function (r) { markFinal(); return r; }, function () {
      markFinal();
      return window.ENESMA_AGENTS;
    });
  }).catch(function () {
    markFinal();
    return publish(keepPopulated(cached ? cached.list : []));
  });
})();
