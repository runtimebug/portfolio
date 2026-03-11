/**
 * Bug Squash - an interactive mini-game easter egg.
 *
 * Bugs crawl randomly across the page. Click to squash them.
 * Features: combo system, score tracking, ranks, milestones, game over.
 *
 * Usage:
 *   <link rel="stylesheet" href="css/bug-game.css">
 *   <script src="js/bug-game.js"></script>
 *   <script>BugGame.init();</script>
 *
 * Options (all optional):
 *   BugGame.init({
 *     emoji: '🪲',            // bug emoji
 *     initialCount: 5,        // bugs on page load
 *     maxBugs: 10,            // max alive bugs on screen (game over trigger)
 *     idleMaxBugs: 5,         // max bugs before user starts playing
 *     spawnInterval: 10000,   // ms between spawns (idle)
 *     gameSpawnBase: 4000,    // ms between spawns (game mode base)
 *     gameSpawnMin: 1500,     // ms between spawns (game mode floor)
 *     gameSpawnDecay: 60,     // ms faster per point scored
 *     comboWindow: 1500,      // ms window to chain combos
 *     baseSpeed: 0.15,        // min bug speed (px/frame)
 *     speedRange: 0.25,       // random speed added on top
 *     speedScaling: 0.005,    // extra speed per point
 *     maxSpeedBoost: 0.15,    // cap on score-based speed boost
 *     scoreboard: true,       // show scoreboard UI
 *     milestones: null,       // custom milestone messages { score: 'message' }
 *     ranks: null,            // custom ranks [[kills, 'title'], ...]
 *   });
 *
 * Requires: css/bug-game.css (or equivalent styles)
 * Requires: CSS variables from a theme (--c-term-bg, --c-border, --c-primary, etc.)
 */
var BugGame = (function () {
  'use strict';

  // ---- defaults ----
  var defaults = {
    emoji: '🪲',
    initialCount: 5,
    maxBugs: 10,
    idleMaxBugs: 5,
    spawnInterval: 10000,
    gameSpawnBase: 4000,
    gameSpawnMin: 1500,
    gameSpawnDecay: 60,
    comboWindow: 1500,
    baseSpeed: 0.15,
    speedRange: 0.25,
    speedScaling: 0.005,
    maxSpeedBoost: 0.15,
    scoreboard: true,
    milestones: {
      1: 'first blood!',
      3: 'combo unlocked - chain kills for bonus points',
      5: 'on a roll!',
      10: 'double digits - you are a natural',
      15: 'the bugs fear you now',
      25: 'quarter century of squashed bugs',
      50: 'legendary exterminator',
      100: 'this is getting ridiculous'
    },
    ranks: [
      [0, 'rookie'], [5, 'intern'], [15, 'junior dev'], [30, 'debugger'],
      [50, 'senior dev'], [80, 'bug hunter'], [120, 'exterminator'], [200, 'pest control'],
      [350, 'bug whisperer'], [500, 'runtime hero']
    ]
  };

  // ---- state ----
  var cfg, activeBugs, score, highScore, combo, comboTimer, lastKillTime,
      totalKills, hasSquashed, gameOver, maxBugs, spawnInterval, board;

  // ---- helpers ----
  function merge(a, b) {
    var o = {};
    for (var k in a) o[k] = a[k];
    if (b) for (var k in b) if (b[k] !== undefined) o[k] = b[k];
    return o;
  }

  function getRank() {
    var r = 'rookie';
    for (var i = 0; i < cfg.ranks.length; i++) {
      if (totalKills >= cfg.ranks[i][0]) r = cfg.ranks[i][1];
    }
    return r;
  }

  // ---- UI ----
  function createBoard() {
    board = document.createElement('div');
    board.id = 'bug-score';
    board.innerHTML =
      '<div class="score-label">bugs squashed</div>' +
      '<div class="score-val" id="bs-val">0</div>' +
      '<div class="combo" id="bs-combo">combo x1</div>' +
      '<div class="hi" id="bs-hi">best: ' + highScore + '</div>' +
      '<div class="rank" id="bs-rank">&gt; ' + getRank() + '</div>';
    document.body.appendChild(board);
    if (highScore > 0) board.classList.add('visible');
  }

  function updateBoard() {
    var valEl = document.getElementById('bs-val');
    var hiEl = document.getElementById('bs-hi');
    var rankEl = document.getElementById('bs-rank');
    if (valEl) valEl.textContent = score;
    if (hiEl) hiEl.textContent = 'best: ' + highScore;
    if (rankEl) rankEl.textContent = '> ' + getRank();
  }

  function showCombo(n) {
    var el = document.getElementById('bs-combo');
    if (!el) return;
    el.textContent = 'combo x' + n + '!';
    el.classList.add('active');
    clearTimeout(comboTimer);
    comboTimer = setTimeout(function () {
      el.classList.remove('active');
      combo = 0;
    }, 2000);
  }

  function floatScore(x, y, pts, isCombo) {
    var pop = document.createElement('div');
    pop.className = 'score-pop';
    pop.style.left = x + 'px';
    pop.style.top = y + 'px';
    pop.style.fontSize = isCombo ? (14 + Math.min(combo, 8)) + 'px' : '13px';
    pop.style.color = isCombo ? 'var(--c-warn)' : 'var(--c-term-green)';
    pop.textContent = '+' + pts;
    document.body.appendChild(pop);
    setTimeout(function () { pop.remove(); }, 800);
  }

  var toastQueue = [];
  var toastActive = false;

  function showToast(msg) {
    toastQueue.push(msg);
    if (!toastActive) drainToasts();
  }

  function drainToasts() {
    if (!toastQueue.length) { toastActive = false; return; }
    toastActive = true;
    var msg = toastQueue.shift();
    var t = document.createElement('div');
    t.className = 'bug-toast';
    t.textContent = '> ' + msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); drainToasts(); }, 2600);
  }

  // ---- game over ----
  function checkGameOver() {
    var alive = activeBugs.filter(function (b) { return b.alive; }).length;
    if (alive >= maxBugs && hasSquashed && !gameOver) {
      gameOver = true;
      clearInterval(spawnInterval);
      var ov = document.createElement('div');
      ov.id = 'bug-gameover';
      var isNew = score > 0 && score >= highScore;
      ov.innerHTML =
        '<div class="go-box">' +
        '<div class="go-title">GAME OVER</div>' +
        '<div class="go-sub">the bugs have taken over</div>' +
        '<div class="go-label">final score</div>' +
        '<div class="go-score">' + score + '</div>' +
        (isNew ? '<div class="go-best">new high score!</div>' : '<div class="go-best">best: ' + highScore + '</div>') +
        '<div class="go-label" style="margin-top:8px">rank: ' + getRank() + '</div>' +
        '<button class="go-btn">try again</button>' +
        '</div>';
      document.body.appendChild(ov);
      requestAnimationFrame(function () { ov.classList.add('active'); });
      ov.querySelector('.go-btn').onclick = function () {
        restart();
        ov.classList.remove('active');
        setTimeout(function () { ov.remove(); }, 500);
      };
    }
  }

  function restart() {
    activeBugs.forEach(function (b) { if (b.el.parentNode) b.el.remove(); });
    activeBugs = [];
    score = 0;
    combo = 0;
    gameOver = false;
    hasSquashed = false;
    maxBugs = cfg.idleMaxBugs;
    updateBoard();
    for (var i = 0; i < cfg.initialCount; i++) spawnBug();
    spawnInterval = setInterval(spawnTick, cfg.spawnInterval);
  }

  // ---- scoring ----
  function onKill(bug) {
    if (gameOver) return;
    if (!hasSquashed) {
      hasSquashed = true;
      maxBugs = cfg.maxBugs;
      updateSpawnRate();
    }
    var now = Date.now();
    var timeSinceLast = now - lastKillTime;
    lastKillTime = now;

    if (timeSinceLast < cfg.comboWindow) {
      combo++;
    } else {
      combo = 1;
    }

    var pts = 1;
    if (combo > 1) {
      pts = combo;
      showCombo(combo);
    }

    score += pts;
    totalKills++;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem('bug-hi', highScore);
    }
    localStorage.setItem('bug-kills', totalKills);

    if (board) board.classList.add('visible');

    floatScore(bug.x, bug.y - 10, pts, combo > 1);
    updateBoard();
    updateSpawnRate();

    if (cfg.milestones[score]) {
      var msg = cfg.milestones[score];
      setTimeout(function () { showToast(msg); }, 300);
    }
  }

  // ---- spawning ----
  function getSpawnRate() {
    if (!hasSquashed) return cfg.spawnInterval;
    return Math.max(cfg.gameSpawnMin, cfg.gameSpawnBase - score * cfg.gameSpawnDecay);
  }

  function spawnTick() {
    if (gameOver) return;
    var alive = activeBugs.filter(function (b) { return b.alive; }).length;
    if (alive < maxBugs) spawnBug();
    checkGameOver();
  }

  function updateSpawnRate() {
    clearInterval(spawnInterval);
    spawnInterval = setInterval(spawnTick, getSpawnRate());
  }

  // ---- bug entity ----
  function spawnBug() {
    var el = document.createElement('div');
    el.className = 'bug';
    el.textContent = cfg.emoji;
    var x = Math.random() * (window.innerWidth - 40) + 20;
    var y = Math.random() * (window.innerHeight - 100) + 80;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    var startAngle = Math.random() * Math.PI * 2;
    var speedBoost = Math.min(score * cfg.speedScaling, cfg.maxSpeedBoost);
    var bug = {
      el: el, x: x, y: y, alive: true,
      angle: startAngle, displayAngle: startAngle,
      targetAngle: startAngle,
      speed: cfg.baseSpeed + Math.random() * cfg.speedRange + speedBoost,
      turnTimer: 0, turnInterval: 120 + Math.random() * 200,
      pauseTimer: 0, paused: false
    };

    el.onclick = function (e) {
      e.stopPropagation();
      if (!bug.alive) return;
      bug.alive = false;
      el.classList.add('squashed');
      onKill(bug);
      var splat = document.createElement('div');
      splat.style.cssText = 'position:fixed;z-index:49;pointer-events:none;font-size:10px;opacity:.6;top:' + bug.y + 'px;left:' + bug.x + 'px;';
      splat.textContent = '💥';
      document.body.appendChild(splat);
      setTimeout(function () { splat.remove(); }, 600);
      setTimeout(function () {
        el.remove();
        activeBugs = activeBugs.filter(function (b) { return b !== bug; });
      }, 500);
    };

    document.body.appendChild(el);
    activeBugs.push(bug);
  }

  // ---- physics loop ----
  function tick() {
    for (var i = 0; i < activeBugs.length; i++) {
      var b = activeBugs[i];
      if (!b.alive) continue;

      // random pause
      if (b.paused) {
        b.pauseTimer--;
        if (b.pauseTimer <= 0) b.paused = false;
        continue;
      }

      // random direction change
      b.turnTimer++;
      if (b.turnTimer > b.turnInterval) {
        b.turnTimer = 0;
        b.turnInterval = 80 + Math.random() * 250;
        b.targetAngle = b.angle + ((Math.random() - 0.5) * Math.PI * 1.2);
        b.speed = cfg.baseSpeed + Math.random() * cfg.speedRange + Math.min(score * cfg.speedScaling, cfg.maxSpeedBoost);
        if (Math.random() < 0.2) {
          b.paused = true;
          b.pauseTimer = 60 + Math.random() * 120;
        }
      }

      // smoothly lerp angle toward target
      var diff = b.targetAngle - b.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      b.angle += diff * 0.03;

      // smooth display angle
      var dd = b.angle - b.displayAngle;
      while (dd > Math.PI) dd -= Math.PI * 2;
      while (dd < -Math.PI) dd += Math.PI * 2;
      b.displayAngle += dd * 0.08;

      // move
      b.x += Math.cos(b.angle) * b.speed;
      b.y += Math.sin(b.angle) * b.speed;

      // bounce off edges
      var w = window.innerWidth, h = window.innerHeight;
      if (b.x < 10) { b.x = 10; b.targetAngle = Math.PI - b.angle + ((Math.random() - 0.5) * 0.5); b.angle = b.targetAngle; }
      if (b.x > w - 30) { b.x = w - 30; b.targetAngle = Math.PI - b.angle + ((Math.random() - 0.5) * 0.5); b.angle = b.targetAngle; }
      if (b.y < 60) { b.y = 60; b.targetAngle = -b.angle + ((Math.random() - 0.5) * 0.5); b.angle = b.targetAngle; }
      if (b.y > h - 30) { b.y = h - 30; b.targetAngle = -b.angle + ((Math.random() - 0.5) * 0.5); b.angle = b.targetAngle; }

      // avoid scoreboard area (bottom-right ~150x80)
      if (b.x > w - 160 && b.y > h - 90) { b.targetAngle = Math.PI + Math.random() * 0.5 - 0.25; b.angle += 0.1; }

      // face direction of movement
      var deg = b.displayAngle * (180 / Math.PI) + 90;
      b.el.style.left = b.x + 'px';
      b.el.style.top = b.y + 'px';
      b.el.style.transform = 'rotate(' + deg + 'deg)';
    }
    requestAnimationFrame(tick);
  }

  // ---- public API ----
  function init(options) {
    cfg = merge(defaults, options);
    activeBugs = [];
    score = 0;
    highScore = parseInt(localStorage.getItem('bug-hi')) || 0;
    combo = 0;
    comboTimer = null;
    lastKillTime = 0;
    totalKills = parseInt(localStorage.getItem('bug-kills')) || 0;
    hasSquashed = false;
    gameOver = false;
    maxBugs = cfg.idleMaxBugs;

    if (cfg.scoreboard) createBoard();

    for (var i = 0; i < cfg.initialCount; i++) spawnBug();
    tick();

    spawnInterval = setInterval(spawnTick, cfg.spawnInterval);
  }

  return { init: init };
})();
