/**
 * Mobile navigation module.
 * Toggles the mobile menu and auto-closes it when a link is clicked.
 * Expects elements with ids "menu-btn" and "mobile-menu" in the DOM.
 */
(function () {
  var btn = document.getElementById('menu-btn');
  var menu = document.getElementById('mobile-menu');
  if (!btn || !menu) return;

  btn.onclick = function () { menu.classList.toggle('hidden'); };
  menu.querySelectorAll('a').forEach(function (a) {
    a.onclick = function () { menu.classList.add('hidden'); };
  });
})();
