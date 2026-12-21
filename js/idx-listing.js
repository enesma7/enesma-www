/* Listing detail, gallery, map pin, attributed inquiry form. */
(function () {
  var IDX = window.ENESMA_IDX;
  if (!IDX) return;

  function $(id) { return document.getElementById(id); }

  function gallery(listing) {
    var photos = IDX.photosOf(listing);
    var main = photos[0] || "";
    var rest = photos.slice(1, 3);
    return (
      '<div class="idx-gallery">' +
        (main ? '<img class="main" src="' + IDX.esc(main) + '" alt="">' : '<div class="main"></div>') +
        '<div class="idx-thumbs">' +
          rest.map(function (src) { return '<img src="' + IDX.esc(src) + '" alt="">'; }).join("") +
        "</div>" +
      "</div>"
    );
  }

  function photoSrc(agent) {
    var src = String((agent && (agent.img || agent.photoUrl)) || "");
    if (!src) return "";
    if (/^(https?:|data:)/i.test(src) || src.charAt(0) === "/") return src;
    return IDX.root() + src;
  }

  function responderCopy(listing, agent) {
    var listingAgent = listing.listAgentFullName || "the listing agent";
    var name = agent && agent.name ? agent.name : "Enrique Esparza";
    return name + " (ENESMA Realty) will respond as your buyer's representative and is not the listing agent unless named in the listing credit below. Listing Agent: " +
      listingAgent + (listing.listAgentStateLicense ? ", DRE# " + listing.listAgentStateLicense : "") +
      ". Listing Office: " + (listing.listOfficeName || "") + ".";
  }

  function agentCard(agent) {
    if (!agent) return "";
    var src = photoSrc(agent);
    return (
      '<div class="idx-agent-card">' +
        (src ? '<img src="' + IDX.esc(src) + '" alt="">' : "") +
        "<div>" +
          "<b>" + IDX.esc(agent.name) + "</b>" +
          (agent.dre ? "<div>DRE# " + IDX.esc(agent.dre) + "</div>" : "") +
          (agent.phone ? '<div><a href="tel:' + IDX.esc(String(agent.phone).replace(/[^\d+]/g, "")) + '">' + IDX.esc(agent.phone) + "</a></div>" : "") +
          (agent.email ? '<div><a href="mailto:' + IDX.esc(agent.email) + '">' + IDX.esc(agent.email) + "</a></div>" : "") +
        "</div>" +
      "</div>"
    );
  }

  function render(pack, agent) {
    var host = $("idx-detail");
    var listing = pack.listing;
    if (!listing) {
      host.innerHTML = '<div class="idx-detail-wrap"><p class="idx-empty">That listing is not available for public display.</p></div>';
      return;
    }
    document.title = IDX.displayAddress(listing) + " · ENESMA Realty";
    var first = IDX.firstName(agent) || "ENESMA";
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
        IDX.attributionHtml(listing) +
        '<div class="idx-detail-grid">' +
          "<div>" +
            '<p class="idx-copy">' + IDX.esc(listing.publicRemarks || "") + "</p>" +
            '<div class="idx-keys">' +
              "<div><span>Beds</span>" + IDX.esc(listing.bedroomsTotal) + "</div>" +
              "<div><span>Baths</span>" + IDX.esc(listing.bathroomsTotalDecimal || listing.bathroomsTotalInteger) + "</div>" +
              "<div><span>Sq Ft</span>" + IDX.esc(listing.livingArea ? Number(listing.livingArea).toLocaleString("en-US") : "—") + "</div>" +
              "<div><span>Lot</span>" + IDX.esc(listing.lotSizeSquareFeet ? Number(listing.lotSizeSquareFeet).toLocaleString("en-US") + " sqft" : (listing.lotSizeAcres ? listing.lotSizeAcres + " acres" : "—")) + "</div>" +
              "<div><span>Year built</span>" + IDX.esc(listing.yearBuilt || "—") + "</div>" +
              "<div><span>Type</span>" + IDX.esc(listing.propertySubType || listing.propertyType || "—") + "</div>" +
              "<div><span>Days on market</span>" + IDX.esc(listing.daysOnMarket != null ? listing.daysOnMarket : "—") + "</div>" +
            "</div>" +
            '<div class="idx-mini-map" id="idx-detail-map"></div>' +
            IDX.disclaimerHtml(pack) +
          "</div>" +
          '<aside class="idx-side">' +
            "<h2>Schedule a Tour or Ask " + IDX.esc(agent && agent.name ? agent.name : "ENESMA Realty") + "</h2>" +
            agentCard(agent) +
            '<p class="idx-form-note" id="idx-responder">' + IDX.esc(responderCopy(listing, agent)) + "</p>" +
            '<form class="idx-form" id="idx-lead-form">' +
              '<label class="hp" aria-hidden="true">Website<input id="lead-website" name="website" tabindex="-1" autocomplete="off"></label>' +
              '<label for="lead-name">Full name</label><input id="lead-name" name="name" required autocomplete="name">' +
              '<label for="lead-phone">Phone</label><input id="lead-phone" name="phone" required autocomplete="tel">' +
              '<label for="lead-email">Email</label><input id="lead-email" name="email" type="email" required autocomplete="email">' +
              '<label for="lead-time">Preferred time</label><input id="lead-time" name="preferredTime">' +
              '<label for="lead-msg">Message</label><textarea id="lead-msg" name="message"></textarea>' +
              '<label><input id="lead-consent" type="checkbox" required> I agree to be contacted by ENESMA Realty about my inquiry.</label>' +
              '<button class="idx-go" type="submit">Send to ' + IDX.esc(first) + "</button>" +
              '<p class="idx-form-note" id="idx-lead-status" hidden></p>' +
            "</form>" +
            '<iframe name="idx-lead-sink" id="idx-lead-sink" title="" hidden></iframe>' +
          "</aside>" +
        "</div>" +
      "</div>";

    if (typeof L !== "undefined" && listing.latitude && listing.longitude) {
      var cfg = (IDX.cfg && IDX.cfg.map) || {};
      var map = L.map("idx-detail-map", { scrollWheelZoom: false }).setView([listing.latitude, listing.longitude], 14);
      L.tileLayer(cfg.tiles, { attribution: cfg.attribution, maxZoom: 19 }).addTo(map);
      L.marker([listing.latitude, listing.longitude]).addTo(map);
    }
    bindLead(listing, agent);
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
        inquiryType: "tour_request",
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
          listingUrl: window.location.href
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
      var agent = IDX.resolveAgent({ fallbackBroker: true });
      IDX.listingByMls(mls).then(function (pack) {
        render(pack, agent);
      }).catch(function () {
        $("idx-detail").innerHTML = '<div class="idx-detail-wrap"><p class="idx-empty">This listing could not be loaded.</p></div>';
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
