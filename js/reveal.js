/**
 * Scroll reveal module.
 * Fades in elements with the class "rv" as they enter the viewport.
 * Falls back to showing all elements immediately if IntersectionObserver is unavailable.
 */
(function () {
  var els = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('show');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { obs.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add('show'); });
  }
})();
