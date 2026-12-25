/* Kerja Senang: scroll reveal + header shadow. Does nothing when "reduce motion" is on. */
(function () {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var sel = 'main section h2, main section .lead, main section>.wrap>p, .zooms>div, .apps li, .custom ol li, .faq details, .join form, .join .chat,' +
            '#screens .shots, .howto li, .leaders ul li, .fgroup, table, .cta-band, .others a, section details, main section .note';
  var els = document.querySelectorAll(sel);
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  var groups = new Map();
  els.forEach(function (el) {
    if (el.closest('.hero,.ejhero,header,footer')) return;
    var r = el.getBoundingClientRect();
    if (r.top < innerHeight * 0.9) return; // already on screen: leave it alone
    var p = el.parentElement, n = groups.get(p) || 0;
    groups.set(p, n + 1);
    el.style.setProperty('--d', Math.min(n, 5) * 0.07 + 's');
    el.classList.add('rv');
    io.observe(el);
  });
  var root = document.documentElement, on = false;
  function sc() { var s = scrollY > 8; if (s !== on) { on = s; root.classList.toggle('ks-scrolled', s); } }
  addEventListener('scroll', sc, { passive: true }); sc();
})();
