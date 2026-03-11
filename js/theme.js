/**
 * Theme toggle module.
 * Toggles between light and dark themes, persisting choice in localStorage.
 * Expects buttons with ids "theme" and "theme-m" in the DOM.
 */
(function () {
  function toggleTheme() {
    var h = document.documentElement;
    var isDark = getComputedStyle(h).getPropertyValue('--c-bg').trim() === '#0a0a0f';
    var next = isDark ? 'light' : 'dark';
    h.className = next + ' scroll-smooth';
    localStorage.setItem('theme', next);
  }

  var btn = document.getElementById('theme');
  var btnM = document.getElementById('theme-m');
  if (btn) btn.onclick = toggleTheme;
  if (btnM) btnM.onclick = toggleTheme;
})();
