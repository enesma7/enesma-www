/* Agent earnings calculator for /join/.
   Same math as enesma-calculators join-calculator.html
   at 6b390e57639c1900e746dcfda96665d6c68d6ac0.
   ENESMA Realty terms: split updated 2026-12-26 to up to 95/5 (negotiable);
   Your Split is editable, defaults to 95, and is limited to 0–100.
   $10,000 annual cap (resets on anniversary), $200 compliance fee per deal,
   $850 E&O fee once a year on the first transaction, and no monthly/franchise/desk/tech/post-cap fees.
   Default estimates use 95%. The E&O fee does not count toward the annual cap.
   Take-home = commission − broker split (until the cap) − $200 compliance fee − $850 E&O when there is at least 1 transaction. */
(function () {
  var root = document.getElementById("join-calculator");
  if (!root) return;

  var ENESMA = {
    split: 95,
    cap: 10000,
    monthly: 0,
    txnFee: 200,
    desk: 0, eoTxn: 0, eoYear: 850, tech: 0, review: 0,
    franPct: 0, franCap: 0, annual: 0, marketing: 0, postCap: 0,
    benefit: 0,
    capNote: "Cap resets on your anniversary date"
  };
  var GLOBAL = { price: 600000, comm: 2.5, txns: 10 };
  var CURRENT = { split: 80, cap: 21000, txnFee: 395, monthly: 50, plan: "split", flat: 700, eoYear: 0 };

  var MAIN = [["split", "Your Split (%)"], ["cap", "Annual Cap ($)"], ["monthly", "Monthly Fee ($/mo)"], ["txnFee", "Transaction Fee ($/deal)"]];
  var MAIN_FLAT = [["flat", "Flat Fee Per Transaction ($)"], ["monthly", "Monthly Fee ($/mo)"], ["txnFee", "Transaction Fee ($/deal)"]];
  var MORE = [
    ["desk", "Desk Fee ($/mo)"],
    ["tech", "Technology Fee ($/mo)"],
    ["review", "Broker Review / Compliance ($/deal)"],
    ["marketing", "Marketing Fee ($/mo)"],
    ["franPct", "Franchise / Royalty (%)"],
    ["franCap", "Royalty Cap ($/yr, 0 = None)"],
    ["annual", "Annual / Membership Fee ($/yr)"],
    ["eoYear", "E&O Fee ($/yr, first transaction)"],
    ["postCap", "Post-Cap Transaction Fee ($/deal)"],
    ["benefit", "Other Annual Benefit: Rev Share / Stock ($/yr)"]
  ];
  var B = [clone(CURRENT), clone(ENESMA)];
  var G = clone(GLOBAL);
  var NAMES = ["Your Current Brokerage", "ENESMA Realty"];
  var MORE_OPEN = false;
  var BREAK_OPEN = false;
  var RESET_BOUND = false;

  function clone(obj) {
    return Object.assign({}, obj);
  }
  function n(v) {
    v = parseFloat(v);
    return isFinite(v) ? v : 0;
  }
  function clampSplit(v) {
    v = n(v);
    if (v < 0) return 0;
    if (v > 100) return 100;
    return v;
  }
  function money(v) {
    return (v < 0 ? "\u2212$" : "$") + Math.abs(Math.round(v)).toLocaleString("en-US");
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }
  function byId(id) {
    return root.querySelector("#" + id);
  }
  function rawNumber(v) {
    if (v == null) return "";
    return String(v).replace(/[$,%\s]/g, "").replace(/,/g, "");
  }
  function formatMoneyValue(v) {
    if (v === "" || v == null) return "";
    var num = n(rawNumber(v));
    if (!isFinite(parseFloat(rawNumber(v))) && String(v).trim() !== "") return String(v);
    var raw = rawNumber(v);
    if (raw === "" || raw === "-" || raw === "." || raw === "-.") return raw;
    var neg = num < 0;
    var abs = Math.abs(num);
    var decimals = (raw.split(".")[1] || "").length;
    var shown = abs.toLocaleString("en-US", {
      minimumFractionDigits: raw.indexOf(".") >= 0 ? Math.min(decimals, 2) : 0,
      maximumFractionDigits: 2
    });
    return (neg ? "\u2212$" : "$") + shown;
  }
  function formatPlain(v) {
    if (v === "" || v == null) return "";
    return String(v);
  }

  function calc(b) {
    var g = n(G.price) * n(G.comm) / 100;
    var T = Math.max(0, Math.round(n(G.txns)));
    var flat = b.plan === "flat";
    var sp = (b.split === "" || b.split == null) ? 100 : clampSplit(b.split);
    var cap = flat ? 0 : n(b.cap);
    var fc = n(b.franCap);
    var split = 0, fran = 0, perDeal = 0, post = 0, capDeal = null, franDeal = null;
    for (var i = 1; i <= T; i++) {
      var capped = cap > 0 && split >= cap;
      var s = flat ? n(b.flat) : g * (100 - sp) / 100;
      if (cap > 0) s = Math.min(s, Math.max(0, cap - split));
      split += s;
      if (cap > 0 && capDeal === null && split >= cap) capDeal = i;
      var f = g * n(b.franPct) / 100;
      if (fc > 0) f = Math.min(f, Math.max(0, fc - fran));
      fran += f;
      if (fc > 0 && franDeal === null && n(b.franPct) > 0 && fran >= fc) franDeal = i;
      perDeal += n(b.txnFee) + n(b.eoTxn) + n(b.review);
      if (capped) post += n(b.postCap);
    }
    var rec = 12 * (n(b.monthly) + n(b.desk) + n(b.tech) + n(b.marketing)) + (T >= 1 ? n(b.eoYear) : 0) + n(b.annual);
    var cost = split + fran + perDeal + post + rec;
    var gci = g * T;
    return {
      flat: flat, gci: gci, split: split, fran: fran, perDeal: perDeal, post: post, rec: rec,
      cost: cost, benefit: n(b.benefit), net: gci - cost + n(b.benefit),
      eo: T >= 1 ? n(b.eoYear) : 0,
      capDeal: capDeal, franDeal: franDeal, cap: cap, fc: fc, T: T
    };
  }

  function fieldId(path, k) {
    return "jc-" + path + "-" + k;
  }
  function inp(path, k, label, v, kind) {
    var id = fieldId(path, k);
    var moneyField = kind === "money";
    var shown = moneyField ? formatMoneyValue(v) : formatPlain(v);
    var mode = kind === "text" ? "text" : "decimal";
    var extra = kind === "text" ? "" : ' inputmode="decimal" autocomplete="off"';
    var full = kind === "text" ? ' class="full"' : "";
    return "<label" + full + ' for="' + id + '">' + label +
      '<input id="' + id + '" type="' + (kind === "text" ? "text" : "text") + '"' + extra +
      ' value="' + esc(shown) + '" placeholder="' + (moneyField ? "$0" : "0") +
      '" data-p="' + path + '" data-k="' + k + '" data-kind="' + (kind || "plain") + '"></label>';
  }
  function fx(label, value, note) {
    return '<div class="fx">' + label + "<b>" + value + (note ? "<small>" + note + "</small>" : "") + "</b></div>";
  }
  function splitField(path, v, help) {
    var id = fieldId(path, "split");
    return '<label for="' + id + '">Your Split (%)<input id="' + id +
      '" type="text" inputmode="decimal" autocomplete="off" min="0" max="100"' +
      ' value="' + esc(v) + '" placeholder="95" data-p="' + path + '" data-k="split" data-kind="plain">' +
      (help ? "<small>" + help + "</small>" : "") + "</label>";
  }

  function question(key, label, min, max, step, kind) {
    var id = fieldId("g", key);
    var value = G[key];
    var shown = kind === "money" ? formatMoneyValue(value) : formatPlain(value);
    var sliderVal = n(value);
    if (sliderVal < min) sliderVal = min;
    if (sliderVal > max) sliderVal = max;
    return '<div class="q">' +
      '<label for="' + id + '">' + label + "</label>" +
      '<div class="stepper">' +
        '<button type="button" class="step" data-step="' + key + '" data-dir="-1" aria-label="Decrease ' + label + '">\u2212</button>' +
        '<input id="' + id + '" type="text" inputmode="decimal" autocomplete="off" value="' + esc(shown) +
          '" data-p="g" data-k="' + key + '" data-kind="' + kind + '">' +
        '<button type="button" class="step" data-step="' + key + '" data-dir="1" aria-label="Increase ' + label + '">+</button>' +
      "</div>" +
      '<input class="slider" type="range" min="' + min + '" max="' + max + '" step="' + step +
        '" value="' + sliderVal + '" data-slider="' + key + '" aria-labelledby="' + id + '-label" aria-label="' + label + '">' +
    "</div>";
  }

  function draw() {
    byId("jc-glob").innerHTML =
      question("price", "Average Sale Price", 0, 2000000, 10000, "money") +
      question("comm", "Commission Side (%)", 0, 10, 0.1, "plain") +
      question("txns", "Transactions Per Year", 0, 40, 1, "plain");

    var current = B[0];
    var fl = current.plan === "flat";
    var plan = current.plan || "split";
    var toggle = '<div class="seg" role="group" aria-label="Split or Flat Fee">Split or Flat Fee<span class="opts">' +
      [["split", "Split"], ["flat", "Flat Fee"]].map(function (o) {
        var on = plan === o[0];
        return '<button type="button" data-plan="' + o[0] + '" aria-pressed="' + on + '" class="' + (on ? "on" : "") + '">' + o[1] + "</button>";
      }).join("") +
      "</span></div>";
    var currentFields = '<div class="f">' + (fl ? MAIN_FLAT : MAIN).map(function (m) {
      var kind = m[0] === "split" ? "plain" : "money";
      return inp(0, m[0], m[1], current[m[0]], kind);
    }).join("") + "</div>" +
      '<details id="jc-more"' + (MORE_OPEN ? " open" : "") + '><summary>More Fees</summary><div class="f">' +
        MORE.map(function (m) {
          var kind = (m[0] === "franPct") ? "plain" : "money";
          return inp(0, m[0], m[1], current[m[0]], kind);
        }).join("") +
        inp(0, "capNote", "Cap Reset Note", current.capNote, "text") +
      "</div></details>";
    byId("jc-c0").innerHTML = '<div class="hrow"><h3>' + NAMES[0] + "</h3>" + toggle + "</div>" + currentFields;

    var enesma = B[1];
    byId("jc-c1").innerHTML = '<div class="hrow"><h3>' + NAMES[1] + "</h3></div>" +
      '<div class="f">' +
        splitField(1, enesma.split, "Up to 95/5, negotiable") +
        fx("Annual Cap", money(ENESMA.cap), "Resets on anniversary") +
        fx("Compliance Fee", money(ENESMA.txnFee), "Per transaction") +
        fx("Monthly Fee", "$0", "") +
        '<div class="fx full">E&amp;O Fee<b>' + money(ENESMA.eoYear) + "<small>Once a year, first transaction</small></b></div>" +
      "</div>";

    bind();
    update();
  }

  function bind() {
    root.querySelectorAll("[data-plan]").forEach(function (el) {
      el.addEventListener("click", function () {
        var more = byId("jc-more");
        MORE_OPEN = more ? more.open : MORE_OPEN;
        B[0].plan = el.getAttribute("data-plan");
        draw();
        var focus = root.querySelector('[data-plan="' + el.getAttribute("data-plan") + '"]');
        if (focus) focus.focus();
      });
    });
    root.querySelectorAll("input[data-k]").forEach(function (el) {
      el.addEventListener("input", function () {
        applyInput(el, false);
      });
      el.addEventListener("blur", function () {
        applyInput(el, true);
      });
    });
    root.querySelectorAll("[data-slider]").forEach(function (el) {
      el.addEventListener("input", function () {
        var key = el.getAttribute("data-slider");
        G[key] = el.value;
        syncQuestion(key);
        update();
      });
    });
    root.querySelectorAll("[data-step]").forEach(function (el) {
      el.addEventListener("click", function () {
        var key = el.getAttribute("data-step");
        var dir = Number(el.getAttribute("data-dir"));
        var step = key === "price" ? 10000 : key === "comm" ? 0.1 : 1;
        var next = n(G[key]) + dir * step;
        if (key === "txns") next = Math.round(next);
        if (key === "comm") next = Math.round(next * 10) / 10;
        if (next < 0) next = 0;
        G[key] = next;
        syncQuestion(key);
        update();
      });
    });
    var more = byId("jc-more");
    if (more) more.addEventListener("toggle", function () { MORE_OPEN = more.open; });
  }

  function applyInput(el, blurred) {
    var target = el.getAttribute("data-p") === "g" ? G : B[+el.getAttribute("data-p")];
    var key = el.getAttribute("data-k");
    var kind = el.getAttribute("data-kind");
    var raw = kind === "text" ? el.value : rawNumber(el.value);
    if (key === "split" && raw !== "") {
      var clamped = clampSplit(raw);
      if (String(clamped) !== String(raw) && n(raw) !== clamped) {
        raw = String(clamped);
        el.value = raw;
      }
      target[key] = clamped;
    } else {
      target[key] = raw;
    }
    if (el.getAttribute("data-p") === "g") syncSlider(key);
    if (blurred && kind === "money") el.value = formatMoneyValue(raw);
    update();
  }

  function syncSlider(key) {
    var slider = root.querySelector('[data-slider="' + key + '"]');
    if (!slider) return;
    var min = Number(slider.min);
    var max = Number(slider.max);
    var val = n(G[key]);
    if (val < min) val = min;
    if (val > max) val = max;
    slider.value = String(val);
  }

  function syncQuestion(key) {
    var input = byId(fieldId("g", key));
    if (!input) return;
    var kind = input.getAttribute("data-kind");
    input.value = kind === "money" ? formatMoneyValue(G[key]) : formatPlain(G[key]);
    syncSlider(key);
  }

  function capTxt(r, b) {
    var parts = [];
    if (r.cap > 0) {
      parts.push(r.capDeal
        ? "Cap hit on deal #" + r.capDeal + " of " + r.T
        : "Cap not reached (" + money(r.split) + " of " + money(r.cap) + ")");
    }
    if (r.fc > 0 && n(b.franPct) > 0) {
      parts.push(r.franDeal ? "Royalty cap hit on deal #" + r.franDeal : "Royalty cap not reached");
    }
    if (b.capNote) parts.push(esc(b.capNote));
    return parts.join(" \u00b7 ");
  }

  function resultHtml(r, i) {
    return "<div><span>Gross Commission (GCI)</span><span>" + money(r.gci) + "</span></div>" +
      "<div><span>" + (r.flat ? "Flat Broker Fee" : "Broker Split") + "</span><span>" + money(r.split) + "</span></div>" +
      "<div><span>Franchise / Royalty</span><span>" + money(r.fran) + "</span></div>" +
      "<div><span>Per-Deal Fees (Txn, Review)</span><span>" + money(r.perDeal) + "</span></div>" +
      "<div><span>Post-Cap Fees</span><span>" + money(r.post) + "</span></div>" +
      "<div><span>Monthly &amp; Annual Fees</span><span>" + money(r.rec - r.eo) + "</span></div>" +
      "<div><span>E&amp;O Fee</span><span>" + money(r.eo) + "</span></div>" +
      "<div><span>Total Costs</span><span>" + money(r.cost) + "</span></div>" +
      "<div><span>Other Annual Benefit</span><span>+" + money(r.benefit) + "</span></div>" +
      '<div class="tot"><span>' + (i === 1 ? "You Keep Up To" : "You Keep") + "</span><span>" + money(r.net) + "</span></div>" +
      '<div class="capinfo">' + capTxt(r, B[i]) + "</div>";
  }

  function update() {
    var R = B.map(calc);
    var r0 = byId("jc-r0");
    var r1 = byId("jc-r1");
    if (r0) r0.innerHTML = resultHtml(R[0], 0);
    if (r1) r1.innerHTML = resultHtml(R[1], 1);
    var delta = R[1].net - R[0].net;
    var head = byId("jc-head");
    if (delta > 0) {
      head.className = "head";
      head.textContent = "You Keep Up To " + money(delta) + " More Per Year With ENESMA Realty";
    } else if (delta === 0) {
      head.className = "head neutral";
      head.textContent = "Both Brokerages Come Out Even With These Numbers";
    } else {
      head.className = "head neutral";
      head.textContent = "Your Current Setup Keeps More With These Numbers. Talk To Us About Your Situation";
    }
    var maxNet = Math.max(1, R[0].net > 0 ? R[0].net : 0, R[1].net > 0 ? R[1].net : 0);
    byId("jc-bars").innerHTML = R.map(function (r, i) {
      var width = Math.max(0, r.net) / maxNet * 100;
      return '<div class="bar"><div class="lbl"><span>' + NAMES[i] + "</span><span>" + (i === 1 ? "Up to " : "") + money(r.net) +
        '</span></div><div class="track"><div class="fill' + (i ? " g" : "") + '" style="width:' + width + '%"></div></div></div>';
    }).join("");
  }

  var breakdown = byId("jc-breakdown");
  if (breakdown) {
    breakdown.addEventListener("toggle", function () { BREAK_OPEN = breakdown.open; });
  }
  var reset = byId("jc-reset");
  if (reset && !RESET_BOUND) {
    RESET_BOUND = true;
    reset.addEventListener("click", function () {
      G = clone(GLOBAL);
      B = [clone(CURRENT), clone(ENESMA)];
      MORE_OPEN = false;
      BREAK_OPEN = false;
      if (breakdown) breakdown.open = false;
      draw();
      reset.focus();
    });
  }
  draw();
})();
