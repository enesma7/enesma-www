/* Listing detail, gallery, map pin, inquiry form. */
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

  function responderCopy(listing, scoped) {
    var listingAgent = listing.listAgentFullName || "the listing agent";
    if (scoped) {
      return "Request a Tour / Ask About This Home. " + scoped.name + " at ENESMA Realty will respond. " +
        scoped.name + " is not the listing agent unless named below. Listing Agent: " + listingAgent +
        (listing.listAgentStateLicense ? ", DRE# " + listing.listAgentStateLicense : "") +
        ". Listing Office: " + (listing.listOfficeName || "") + ".";
    }
    return "Request a Tour / Ask About This Home. An ENESMA Realty agent will respond. The responding ENESMA agent is not the listing agent unless named below. Listing Agent: " +
      listingAgent + (listing.listAgentStateLicense ? ", DRE# " + listing.listAgentStateLicense : "") +
      ". Listing Office: " + (listing.listOfficeName || "") + ".";
  }

  function render(pack, scoped) {
    var host = $("idx-detail");
    var listing = pack.listing;
    if (!listing) {
      host.innerHTML = '<div class="idx-detail-wrap"><p class="idx-empty">That listing is not available for public display.</p></div>';
      return;
    }
    document.title = IDX.displayAddress(listing) + " · ENESMA Realty";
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
            "<h2>Request a Tour / Ask About This Home</h2>" +
            '<p class="idx-form-note" id="idx-responder">' + IDX.esc(responderCopy(listing, scoped)) + "</p>" +
            '<form class="idx-form" id="idx-lead-form">' +
              '<label for="lead-name">Full name</label><input id="lead-name" name="name" required autocomplete="name">' +
              '<label for="lead-phone">Phone</label><input id="lead-phone" name="phone" required autocomplete="tel">' +
              '<label for="lead-email">Email</label><input id="lead-email" name="email" type="email" required autocomplete="email">' +
              '<label for="lead-msg">Message</label><textarea id="lead-msg" name="message"></textarea>' +
              '<label><input id="lead-consent" type="checkbox" required> I agree to be contacted by ENESMA Realty about my inquiry.</label>' +
              '<button class="idx-go" type="submit">Send to ' + IDX.esc(scoped ? IDX.firstName(scoped) : "ENESMA Realty") + "</button>" +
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
    bindLead(listing, scoped);
  }

  function bindLead(listing, scoped) {
    var form = $("idx-lead-form");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var cfg = IDX.cfg.leadForm || {};
      var fields = cfg.fields || {};
      var status = $("idx-lead-status");
      var name = $("lead-name").value.trim();
      var phone = $("lead-phone").value.trim();
      var email = $("lead-email").value.trim();
      var extra = $("lead-msg").value.trim();
      if (!name || phone.replace(/\D/g, "").length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !$("lead-consent").checked) {
        status.hidden = false;
        status.textContent = "Please complete name, phone, email, and consent.";
        return;
      }
      var responder = scoped ? scoped.name + " (" + scoped.slug + ")" : "ENESMA Realty office";
      var message = [
        "IDX listing inquiry",
        "MLS#: " + listing.listingId,
        "Address: " + IDX.displayAddress(listing),
        "Responding agent: " + responder,
        "Listing Agent: " + (listing.listAgentFullName || "") + (listing.listAgentStateLicense ? " DRE# " + listing.listAgentStateLicense : ""),
        "Listing Office: " + (listing.listOfficeName || ""),
        extra ? "Message: " + extra : ""
      ].filter(Boolean).join("\n");

      var post = document.createElement("form");
      post.method = "POST";
      post.action = cfg.action;
      post.target = "idx-lead-sink";
      post.acceptCharset = "UTF-8";
      function add(n, v) {
        var i = document.createElement("input");
        i.type = "hidden";
        i.name = n;
        i.value = v;
        post.appendChild(i);
      }
      add(fields.name, name);
      add(fields.phone, phone);
      add(fields.email, email);
      add(fields.interest, cfg.interestValue || "Buying");
      add(fields.message, message);
      add(fields.consent, cfg.consentValue || "I agree to be contacted by ENESMA Realty about my inquiry.");
      add("fvv", "1");
      add("pageHistory", "0");
      document.body.appendChild(post);
      post.submit();
      document.body.removeChild(post);
      status.hidden = false;
      status.className = "idx-form-note idx-form-ok";
      status.textContent = "Thank you. Your inquiry was sent.";
      form.querySelector("button").disabled = true;
    });
  }

  function start() {
    var mls = IDX.params().get("mls") || "";
    IDX.whenRoster(function () {
      var slug = IDX.agentScope();
      var scoped = slug ? IDX.findAgent(slug) : null;
      IDX.listingByMls(mls).then(function (pack) {
        render(pack, scoped);
      }).catch(function () {
        $("idx-detail").innerHTML = '<div class="idx-detail-wrap"><p class="idx-empty">This listing could not be loaded.</p></div>';
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
