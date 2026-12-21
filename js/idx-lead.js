/* Shared IDX / agent-site lead post. Primary path is Worker POST /lead.
   Google Form is used only if that request fails. */
(function () {
  function googleFallback(payload) {
    var IDX = window.ENESMA_IDX;
    var cfg = (IDX && IDX.cfg && IDX.cfg.leadForm) || {};
    var fields = cfg.fields || {};
    var post = document.createElement("form");
    post.method = "POST";
    post.action = cfg.action;
    post.target = "idx-lead-sink";
    post.acceptCharset = "UTF-8";
    function add(n, v) {
      var i = document.createElement("input");
      i.type = "hidden";
      i.name = n;
      i.value = v == null ? "" : v;
      post.appendChild(i);
    }
    add(fields.name, payload.leadName);
    add(fields.phone, payload.leadPhone);
    add(fields.email, payload.leadEmail);
    add(fields.interest, cfg.interestValue || "Buying");
    add(fields.message, [
      payload.inquiryType || "inquiry",
      "Agent: " + (payload.agentName || "") + " (" + (payload.agentSlug || "") + ")",
      payload.property && payload.property.mlsId ? "MLS#: " + payload.property.mlsId : "",
      payload.property && payload.property.address ? "Address: " + payload.property.address : "",
      payload.message || ""
    ].filter(Boolean).join("\n"));
    add(fields.consent, cfg.consentValue || "I agree to be contacted by ENESMA Realty about my inquiry.");
    add("fvv", "1");
    add("pageHistory", "0");
    document.body.appendChild(post);
    post.submit();
    document.body.removeChild(post);
    return Promise.resolve({ ok: true, fallback: true });
  }

  function postLead(payload) {
    var IDX = window.ENESMA_IDX || {};
    var base = String((IDX.cfg && IDX.cfg.idxApiBase) || "").replace(/\/+$/, "");
    if (!base) return googleFallback(payload);
    return fetch(base + "/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.json().catch(function () { return { ok: true }; });
    }).catch(function () {
      return googleFallback(payload);
    });
  }

  window.ENESMA_IDX_LEAD = { postLead: postLead };
})();
