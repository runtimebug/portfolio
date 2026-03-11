# runtimebug.com

Minimalist developer portfolio with a terminal aesthetic, built for speed and simplicity.

## Features

- Light/dark theme with system preference detection
- Responsive layout using Tailwind CSS
- Scroll reveal animations
- Interactive bug squash mini-game (easter egg)
- Zero dependencies beyond Tailwind CDN and Google Fonts

## Tech

- HTML, CSS, vanilla JavaScript
- [Tailwind CSS](https://tailwindcss.com/) (CDN)
- [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) + [Inter](https://fonts.google.com/specimen/Inter)

## Structure

```
portfolio/
  index.html          # Main page
  css/
    theme.css         # CSS variables for light/dark themes
    style.css         # Base styles, animations, layout
    bug-game.css      # Bug squash game styles
  js/
    theme.js          # Theme toggle + persistence
    nav.js            # Mobile navigation
    reveal.js         # Scroll reveal (IntersectionObserver)
    bug-game.js       # Bug squash mini-game module
```

## Bug Squash Game

A standalone, configurable mini-game module. Bugs crawl across the page; click to squash them.

```js
BugGame.init({
  emoji: '🪲',
  initialCount: 5,
  maxBugs: 10,
  spawnInterval: 10000,
  scoreboard: true,
});
```

Features: combo system, score tracking, rank progression, milestone toasts, game over screen. See `js/bug-game.js` for all options.

## License

MIT
