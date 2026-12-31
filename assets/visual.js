// LeadForge visual layer: scroll reveal, count-up metrics, rotating system feed.
// No dependencies. Respects prefers-reduced-motion.
(function () {
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scroll reveal
  var els = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    els.forEach(function (e) { e.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    els.forEach(function (e) { io.observe(e); });
  }

  // Count-up numbers: <span data-count="36" data-suffix="/36">
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var prefix = el.getAttribute("data-prefix") || "";
    if (reduced || isNaN(target)) { el.textContent = prefix + target + suffix; return; }
    var start = null, dur = 1400;
    function frame(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && !reduced) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (e) { cio.observe(e); });
  } else { counters.forEach(countUp); }

  // Rotating live-system feed (labelled sample events)
  var feed = document.getElementById("systemFeed");
  if (feed) {
    var lines = [
      "<b>quote</b> flooring 600 sq ft → range issued from price book v1",
      "<b>chat</b> “painting ka rate?” → answered with citation, 0 invented prices",
      "<b>score</b> lead scored 100/hot — 6 reasons stored, code decided",
      "<b>crm</b> lead written to D1 + Sheets mirror, owner alert drafted",
      "<b>monitor</b> competitor promo −8% detected by Python diff",
      "<b>seo</b> technical audit 92/100 on builder's live site"
    ];
    var i = 0;
    feed.innerHTML = lines[0];
    if (!reduced) setInterval(function () {
      i = (i + 1) % lines.length;
      feed.style.opacity = "0";
      setTimeout(function () { feed.innerHTML = lines[i]; feed.style.opacity = "1"; }, 250);
    }, 3200);
    feed.style.transition = "opacity .25s";
  }
})();
