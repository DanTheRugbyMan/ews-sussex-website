/* EWS Sussex site script: mobile menu, quick-quote hand-off, multi-step quote form. */
(function () {
  "use strict";

  // Mobile menu
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
    });
  }
  document.querySelectorAll(".nav-group > button").forEach(function (b) {
    b.addEventListener("click", function () {
      var g = b.parentElement;
      var open = g.classList.toggle("open");
      b.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  function store(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function recall(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }

  // Quick quote (homepage and service pages): remember answers, then continue to the full form
  document.querySelectorAll("form.qq").forEach(function (f) {
    f.addEventListener("submit", function () {
      var data = {};
      new FormData(f).forEach(function (v, k) { data[k] = v; });
      store("ews-qq", JSON.stringify(data));
    });
  });

  // Full quote form
  // Reviews page: filter by service (all reviews stay in the HTML for search engines)
  var rf = document.querySelector(".rev-filter");
  if (rf) {
    rf.hidden = false;
    rf.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var f = b.getAttribute("data-f");
      rf.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      document.querySelectorAll(".rev-list .review").forEach(function (r) {
        r.hidden = !!f && (" " + r.getAttribute("data-svc") + " ").indexOf(" " + f + " ") < 0;
      });
    });
  }

  var form = document.getElementById("quote-form");
  if (!form) return;

  // Prefill from quick quote (URL first, then saved answers)
  var pre = {};
  try { new URLSearchParams(location.search).forEach(function (v, k) { pre[k] = v; }); } catch (e) {}
  if (!pre.service) { try { pre = JSON.parse(recall("ews-qq") || "{}"); } catch (e) { pre = {}; } }
  Object.keys(pre).forEach(function (k) {
    var els = form.querySelectorAll('[name="' + k + '"]');
    els.forEach(function (el) {
      if (el.type === "radio") { if (el.value === pre[k]) el.checked = true; }
      else if (el.tagName === "SELECT" || el.tagName === "INPUT" || el.tagName === "TEXTAREA") { el.value = pre[k]; }
    });
  });

  var steps = Array.prototype.slice.call(form.querySelectorAll("fieldset[data-step]"));
  var bar = Array.prototype.slice.call(document.querySelectorAll(".progress li"));
  var back = form.querySelector("[data-back]");
  var next = form.querySelector("[data-next]");
  var send = form.querySelector("[data-send]");
  var err = form.querySelector(".err");
  var i = 0;

  function show(n) {
    i = n;
    steps.forEach(function (s, k) { s.hidden = k !== n; });
    bar.forEach(function (b, k) { b.classList.toggle("on", k <= n); });
    back.hidden = n === 0;
    next.hidden = n === steps.length - 1;
    send.hidden = n !== steps.length - 1;
    err.textContent = "";
  }

  function valid(n) {
    var s = steps[n];
    var bad = null;
    s.querySelectorAll("[required]").forEach(function (el) {
      if (bad) return;
      if (el.type === "radio") {
        if (!s.querySelector('[name="' + el.name + '"]:checked')) bad = el;
      } else if (!el.checkValidity()) bad = el;
    });
    if (bad) {
      var label = bad.getAttribute("data-msg") || "Please fill in the highlighted question.";
      err.textContent = label;
      bad.focus();
      return false;
    }
    return true;
  }

  next.addEventListener("click", function () { if (valid(i)) { show(i + 1); form.scrollIntoView({ block: "start" }); } });
  back.addEventListener("click", function () { show(i - 1); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!valid(i)) return;
    var fd = new FormData(form);
    var endpoint = form.getAttribute("data-endpoint");
    var done = document.getElementById("quote-done");
    var dl = done.querySelector("dl");
    var labels = { service: "Job", size: "Size", postcode: "Postcode", when: "When", access: "Access", details: "Details", name: "Name", phone: "Phone", email: "Email", contact_pref: "Best way to reply" };
    dl.innerHTML = "";
    Object.keys(labels).forEach(function (k) {
      var v = fd.get(k);
      if (!v) return;
      var dt = document.createElement("dt"); dt.textContent = labels[k];
      var dd = document.createElement("dd"); dd.textContent = v;
      dl.appendChild(dt); dl.appendChild(dd);
    });
    var lines = ["Quote request from the website"];
    Object.keys(labels).forEach(function (k) { var v = fd.get(k); if (v) lines.push(labels[k] + ": " + v); });
    var msg = lines.join("\n");
    var wa = document.querySelector('a[href^="https://wa.me/"]');
    var mail = document.querySelector('a[href^="mailto:"]');

    function finish(note) {
      form.hidden = true;
      done.hidden = false;
      done.querySelector("[data-note]").textContent = note;
      done.scrollIntoView({ block: "start" });
      store("ews-qq", "{}");
    }
    function buttons(waText, withMail) {
      var box = document.createElement("p"); box.className = "ctas";
      if (wa) { var a = document.createElement("a"); a.className = "btn btn-green"; a.textContent = waText;
        a.href = wa.getAttribute("href").split("?")[0] + "?text=" + encodeURIComponent(withMail ? msg : "Hi, here are the photos for my quote request (" + (fd.get("name") || "") + ", " + (fd.get("postcode") || "") + ")."); box.appendChild(a); }
      if (withMail && mail) { var m = document.createElement("a"); m.className = "btn btn-line"; m.textContent = "Send by email";
        m.href = mail.getAttribute("href").split("?")[0] + "?subject=" + encodeURIComponent("Quote request") + "&body=" + encodeURIComponent(msg); box.appendChild(m); }
      done.insertBefore(box, dl.nextSibling);
    }
    function handover() {
      // No form service, or it failed: hand the request over by WhatsApp or email instead.
      finish("One last step: tap a button below to send these details to us.");
      done.querySelector("h2").textContent = "Almost done, please send this to us";
      buttons("Send on WhatsApp", true);
    }

    if (!endpoint) { handover(); return; }
    if (fd.get("botcheck")) return;

    var data = {};
    fd.forEach(function (v, k) { if (typeof v === "string" && v !== "") data[k] = v; });
    data.subject = "Quote request: " + (fd.get("service") || "job") + ", " + (fd.get("postcode") || "") + " (" + (fd.get("name") || "") + ")";
    send.disabled = true; send.textContent = "Sending…";
    fetch(endpoint, { method: "POST", body: JSON.stringify(data), headers: { "Content-Type": "application/json", Accept: "application/json" } })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.success) throw new Error(j.message || r.status); }); })
      .then(function () {
        finish("We've got your request and will reply with a fixed price, usually the same day. Got photos? Send them on WhatsApp and we'll match them to your request.");
        buttons("Send photos on WhatsApp", false);
      })
      .catch(function () {
        send.disabled = false; send.textContent = "Send my quote request";
        handover();
      });
  });

  show(0);

})();
