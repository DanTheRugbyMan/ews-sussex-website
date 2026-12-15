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
    var photos = fd.getAll("photos").filter(function (p) { return p && p.name; });
    if (photos.length) {
      var dt = document.createElement("dt"); dt.textContent = "Photos";
      var dd = document.createElement("dd"); dd.textContent = photos.length + " attached";
      dl.appendChild(dt); dl.appendChild(dd);
    }

    function finish(note) {
      form.hidden = true;
      done.hidden = false;
      done.querySelector("[data-note]").textContent = note;
      done.scrollIntoView({ block: "start" });
      store("ews-qq", "{}");
    }

    if (!endpoint) {
      finish("Preview only: this form isn't connected yet, so nothing was sent. On the live site your request goes straight to the EWS team.");
      return;
    }
    send.disabled = true; send.textContent = "Sending…";
    fetch(endpoint, { method: "POST", body: fd, headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); finish("We've got your request and will reply with a fixed price, usually the same day."); })
      .catch(function () {
        send.disabled = false; send.textContent = "Send my quote request";
        err.textContent = "Your request didn't send. Please try again, or call or WhatsApp us instead.";
      });
  });

  show(0);
})();
