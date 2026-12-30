/* Listing detail, single-photo gallery, map pin, attributed inquiry form. */
(function () {
  var IDX = window.ENESMA_IDX;
  if (!IDX) return;

  function $(id) { return document.getElementById(id); }

  function detailHeartHtml(listing) {
    var price = IDX.statusKey(listing) === "sold" && listing.closePrice ? listing.closePrice : listing.listPrice;
    return (
      '<button type="button" class="idx-heart idx-heart-detail" data-fav-heart data-mls="' + IDX.esc(listing.listingId || listing.listingKey || "") + '" data-address="' + IDX.esc(IDX.displayAddress(listing)) + '" data-price="' + IDX.esc(price != null ? price : "") + '" data-url="' + IDX.esc(window.location.href) + '" aria-pressed="false" aria-label="Save Favorite"></button>'
    );
  }

  function gallery(listing) {
    var photos = IDX.photosOf(listing);
    var heart = detailHeartHtml(listing);
    if (!photos.length) {
      return '<div class="idx-gallery idx-gallery-single"><div class="idx-slide-stage"><div class="idx-slide-empty"></div>' + heart + "</div></div>";
    }
    var slides = photos.map(function (src, i) {
      return '<div class="idx-slide' + (i === 0 ? " on" : "") + '" data-slide="' + i + '">' +
        '<img src="' + IDX.esc(src) + '" alt=""' + (i === 0 ? "" : ' loading="lazy" decoding="async"') + ">" +
      "</div>";
    }).join("");
    var many = photos.length > 1;
    return (
      '<div class="idx-gallery idx-gallery-single" data-gallery>' +
        '<div class="idx-slide-stage">' +
          slides +
          heart +
          (many ? '<button type="button" class="idx-slide-btn idx-slide-prev" aria-label="Previous photo">‹</button>' : "") +
          (many ? '<button type="button" class="idx-slide-btn idx-slide-next" aria-label="Next photo">›</button>' : "") +
          (many ? '<div class="idx-slide-count" data-slide-count>1 / ' + photos.length + "</div>" : "") +
        "</div>" +
      "</div>"
    );
  }

  function bindGallery(root) {
    var galleryEl = (root || document).querySelector("[data-gallery]");
    if (!galleryEl || galleryEl._bound) return;
    galleryEl._bound = true;
    var slides = galleryEl.querySelectorAll(".idx-slide");
    var count = galleryEl.querySelector("[data-slide-count]");
    var index = 0;
    function show(next) {
      if (!slides.length) return;
      index = (next + slides.length) % slides.length;
      for (var i = 0; i < slides.length; i++) slides[i].classList.toggle("on", i === index);
      if (count) count.textContent = (index + 1) + " / " + slides.length;
    }
    var prev = galleryEl.querySelector(".idx-slide-prev");
    var next = galleryEl.querySelector(".idx-slide-next");
    if (prev) prev.addEventListener("click", function () { show(index - 1); });
    if (next) next.addEventListener("click", function () { show(index + 1); });
    var startX = 0;
    var startY = 0;
    galleryEl.addEventListener("touchstart", function (e) {
      var t = e.changedTouches[0];
      startX = t.clientX;
      startY = t.clientY;
    }, { passive: true });
    galleryEl.addEventListener("touchend", function (e) {
      var t = e.changedTouches[0];
      var dx = t.clientX - startX;
      var dy = t.clientY - startY;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      show(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  function bindDetails(root) {
    var toggle = (root || document).querySelector("[data-details-toggle]");
    var panel = (root || document).querySelector("[data-details-panel]");
    if (!toggle || !panel) return;
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", open ? "false" : "true");
      panel.hidden = open;
      panel.classList.toggle("is-open", !open);
    });
  }

  function photoSrc(agent) {
    var src = String((agent && (agent.img || agent.photoUrl)) || "");
    if (!src) return "";
    if (/^(https?:|data:)/i.test(src) || src.charAt(0) === "/") return src;
    return IDX.root() + src;
  }

  function responderCopy(agent) {
    var name = agent && agent.name ? agent.name : "Enrique Esparza";
    return name + " will respond as your buyer's representative and is not the listing agent unless named in the listing credit above.";
  }

  function listingEmail(agent) {
    if (agent && agent.email) return agent.email;
    return (IDX.cfg && IDX.cfg.accuracyEmail) || "info@enesmarealty.com";
  }

  function agentCard(agent) {
    if (!agent) {
      return (
        '<div class="idx-agent-card">' +
          "<div>" +
            "<b>ENESMA Realty</b>" +
            '<div><a href="mailto:info@enesmarealty.com">info@enesmarealty.com</a></div>' +
            '<div><a href="tel:+19095660505">909.566.0505</a></div>' +
          "</div>" +
        "</div>"
      );
    }
    var src = photoSrc(agent);
    var phone = agent.phone ? IDX.formatPhone(agent.phone) : "";
    var tel = agent.phone ? IDX.telHref(agent.phone) : "";
    var email = listingEmail(agent);
    return (
      '<div class="idx-agent-card">' +
        (src ? '<img src="' + IDX.esc(src) + '" alt="">' : "") +
        "<div>" +
          "<b>" + IDX.esc(agent.name) + "</b>" +
          (agent.dre ? "<div>DRE# " + IDX.esc(agent.dre) + "</div>" : "") +
          (phone ? '<div><a href="' + IDX.esc(tel) + '">' + IDX.esc(phone) + "</a></div>" : "") +
          (email ? '<div><a href="mailto:' + IDX.esc(email) + '">' + IDX.esc(email) + "</a></div>" : "") +
        "</div>" +
      "</div>"
    );
  }

  function keyFact(label, value) {
    if (value == null || value === "" || value === "—") return "";
    return "<div><span>" + label + "</span>" + IDX.esc(value) + "</div>";
  }

  function setMeta(listing) {
    var address = IDX.displayAddress(listing);
    var title = address + " · ENESMA Realty";
    document.title = title;
    var desc = address + " listed at " + IDX.money(IDX.statusKey(listing) === "sold" && listing.closePrice ? listing.closePrice : listing.listPrice) + ". Contact ENESMA Realty at info@enesmarealty.com.";
    function upsert(selector, attr, value) {
      var node = document.querySelector(selector);
      if (!node) {
        node = document.createElement(selector.indexOf("link") === 0 ? "link" : "meta");
        if (selector.indexOf("canonical") !== -1) node.setAttribute("rel", "canonical");
        else if (selector.indexOf("property=") !== -1) node.setAttribute("property", selector.split('"')[1]);
        else if (selector.indexOf("name=") !== -1) node.setAttribute("name", selector.split('"')[1]);
        document.head.appendChild(node);
      }
      node.setAttribute(attr, value);
    }
    upsert('meta[name="description"]', "content", desc);
    var canon = "https://www.enesmarealty.com/homes/listing/?mls=" + encodeURIComponent(listing.listingId || listing.listingKey || "");
    upsert('link[rel="canonical"]', "href", canon);
    upsert('meta[property="og:title"]', "content", title);
    upsert('meta[property="og:description"]', "content", desc);
    upsert('meta[property="og:url"]', "content", canon);
    var photo = (IDX.photosOf(listing) || [])[0];
    if (photo) upsert('meta[property="og:image"]', "content", photo);
  }

  function render(pack, agent) {
    var host = $("idx-detail");
    var listing = pack.listing;
    if (!listing) {
      host.innerHTML = '<div class="idx-detail-wrap"><p class="idx-empty">That listing is not available for public display.</p></div>';
      IDX.placeDisclaimer(pack);
      return;
    }
    setMeta(listing);
    var sold = IDX.statusKey(listing) === "sold";
    var first = IDX.firstName(agent) || "ENESMA";
    var remarks = listing.publicRemarks || "";
    var beds = listing.bedroomsTotal;
    var baths = listing.bathroomsTotalDecimal != null ? listing.bathroomsTotalDecimal : listing.bathroomsTotalInteger;
    host.innerHTML =
      '<div class="idx-detail-wrap">' +
        gallery(listing) +
        '<div class="idx-detail-head">' +
          "<div>" +
            '<span class="idx-pill idx-pill-' + IDX.statusKey(listing) + '" style="position:static;display:inline-block">' + IDX.esc(IDX.statusLabel(listing)) + "</span>" +
            "<h1>" + IDX.esc(IDX.streetLine(listing)) + "</h1>" +
            "<p>" + IDX.esc(IDX.cityLine(listing)) + " · MLS# " + IDX.esc(listing.listingId) + "</p>" +
          "</div>" +
          '<div class="idx-detail-price">' + IDX.esc(IDX.money(IDX.statusKey(listing) === "sold" && listing.closePrice ? listing.closePrice : listing.listPrice)) + "</div>" +
        "</div>" +
        IDX.detailAttributionHtml(listing) +
        '<div class="idx-detail-grid">' +
          "<div>" +
            '<div class="idx-details">' +
              '<button type="button" class="idx-details-toggle" data-details-toggle aria-expanded="false">' +
                "<b>Property Details</b><span aria-hidden=\"true\"></span>" +
              "</button>" +
              '<div class="idx-details-panel" data-details-panel hidden>' +
                (remarks ? '<p class="idx-copy">' + IDX.esc(remarks) + "</p>" : '<p class="idx-copy">No additional description is available for this listing.</p>') +
              "</div>" +
            "</div>" +
            '<div class="idx-keys">' +
              keyFact("Beds", beds) +
              keyFact("Baths", baths) +
              keyFact("Sq Ft", listing.livingArea ? Number(listing.livingArea).toLocaleString("en-US") : "") +
              keyFact("Lot", listing.lotSizeSquareFeet ? Number(listing.lotSizeSquareFeet).toLocaleString("en-US") + " sqft" : (listing.lotSizeAcres ? listing.lotSizeAcres + " acres" : "")) +
              keyFact("Year built", listing.yearBuilt || "") +
              keyFact("Type", listing.propertySubType || listing.propertyType || "") +
              keyFact("Days on market", listing.daysOnMarket != null ? listing.daysOnMarket : "") +
            "</div>" +
            '<div class="idx-mini-map" id="idx-detail-map"></div>' +
          "</div>" +
          '<aside class="idx-side">' +
            "<h2>" + (sold ? "Ask About Similar Homes with " : "Schedule a Tour or Ask ") + IDX.esc(agent && agent.name ? agent.name : "ENESMA Realty") + "</h2>" +
            agentCard(agent) +
            '<p class="idx-form-note" id="idx-responder">' + IDX.esc(sold ? ((agent && agent.name ? agent.name : "ENESMA Realty") + " can share similar homes that are currently available.") : responderCopy(agent)) + "</p>" +
            '<form class="idx-form" id="idx-lead-form">' +
              '<label class="hp" aria-hidden="true">Website<input id="lead-website" name="website" tabindex="-1" autocomplete="off"></label>' +
              '<label for="lead-name">Full name</label><input id="lead-name" name="name" required autocomplete="name">' +
              '<label for="lead-phone">Phone</label><input id="lead-phone" name="phone" required autocomplete="tel">' +
              '<label for="lead-email">Email</label><input id="lead-email" name="email" type="email" required autocomplete="email">' +
              (sold ? "" : '<label for="lead-time">Preferred time</label><input id="lead-time" name="preferredTime">') +
              '<label for="lead-msg">Message</label><textarea id="lead-msg" name="message"></textarea>' +
              '<label><input id="lead-consent" type="checkbox" required> I agree to be contacted by ENESMA Realty about my inquiry.</label>' +
              '<button class="idx-go" type="submit">Send to ' + IDX.esc(first) + "</button>" +
              '<p class="idx-form-note" id="idx-lead-status" hidden></p>' +
            "</form>" +
            '<iframe name="idx-lead-sink" id="idx-lead-sink" title="" hidden></iframe>' +
          "</aside>" +
        "</div>" +
      "</div>";

    bindGallery(host);
    bindDetails(host);

    if (typeof L !== "undefined" && listing.latitude && listing.longitude) {
      var cfg = (IDX.cfg && IDX.cfg.map) || {};
      var map = L.map("idx-detail-map", { scrollWheelZoom: false }).setView([listing.latitude, listing.longitude], 14);
      L.tileLayer(cfg.tiles, { attribution: cfg.attribution, maxZoom: 19 }).addTo(map);
      L.marker([listing.latitude, listing.longitude]).addTo(map);
    }
    bindLead(listing, agent);
    IDX.placeDisclaimer(pack);
  }

  function bindLead(listing, agent) {
    var form = $("idx-lead-form");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = $("idx-lead-status");
      var honeypot = $("lead-website");
      if (honeypot && honeypot.value) return;
      var name = $("lead-name").value.trim();
      var phone = $("lead-phone").value.trim();
      var email = $("lead-email").value.trim();
      if (!name || phone.replace(/\D/g, "").length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !$("lead-consent").checked) {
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
        agentId: (agent && agent.id) || "",
        agentSlug: (agent && agent.slug) || "enrique-esparza",
        agentName: (agent && agent.name) || "Enrique Esparza",
        agentEmail: (agent && agent.email) || "",
        agentDre: (agent && agent.dre) || "",
        leadName: name,
        leadEmail: email,
        leadPhone: phone,
        message: $("lead-msg").value.trim(),
        preferredTime: ($("lead-time") && $("lead-time").value.trim()) || "",
        inquiryType: IDX.statusKey(listing) === "sold" ? "similar_homes" : "tour_request",
        property: {
          mlsId: listing.listingId,
          address: IDX.displayAddress(listing),
          city: listing.city || "",
          state: listing.stateOrProvince || "CA",
          postalCode: listing.postalCode || "",
          listPrice: listing.listPrice,
          status: IDX.statusLabel(listing),
          listingAgent: listing.listAgentFullName || "",
          listingAgentDre: listing.listAgentStateLicense || "",
          listingOffice: listing.listOfficeName || "",
          listingUrl: (function () {
            try {
              var url = new URL(window.location.href);
              ["ls", "alert", "buyer", "token", "favorite"].forEach(function (key) { url.searchParams.delete(key); });
              return url.toString();
            } catch (e) { return window.location.href; }
          })()
        },
        sourceUrl: window.location.href,
        website: ""
      };
      window.ENESMA_IDX_LEAD.postLead(payload).then(function () {
        status.className = "idx-form-note idx-form-ok";
        status.textContent = "Sent directly to " + payload.agentName + ".";
        btn.textContent = "Sent";
      });
    });
  }

  function start() {
    var mls = IDX.params().get("mls") || "";
    IDX.whenRoster(function () {
      var locked = !!(IDX.lockedRecord && IDX.lockedRecord());
      var params = IDX.params();
      var requested = String(params.get("agent") || params.get("a") || "").trim().toLowerCase();
      var agent = locked ? IDX.resolveAgent() : (requested ? IDX.findAgent(requested) : IDX.resolveAgent({ fallbackBroker: true }));
      if (agent) IDX.rememberAgent(agent);
      else agent = IDX.resolveAgent({ fallbackBroker: !requested && !locked });
      IDX.listingByMls(mls).then(function (pack) {
        render(pack, agent);
      }).catch(function () {
        $("idx-detail").innerHTML = '<div class="idx-detail-wrap"><p class="idx-empty">This listing could not be loaded.</p></div>';
        IDX.placeDisclaimer({});
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
