/* Agent website: persist attribution, embedded IDX search, direct contact. */
(function () {
  var IDX = window.ENESMA_IDX;
  if (!IDX) return;

  function $(id) { return document.getElementById(id); }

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
    });
  }

  window.addEventListener("enesma-agent-site", start);
  window.addEventListener("enesma-roster", start);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
