/* Front page: case cards drift with the scroll.
   They line up in a straight row when the cases section is in the middle
   of the screen. Before that, cards 2 & 4 hang lower; after it, cards 1 & 3
   do. Cards only ever move down, so they never cover the "Client cases"
   heading. The movement eases towards its target for a soft, gliding feel. */
(function () {
  var grid = document.querySelector('.cases__grid');
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.case'));
  var oneColumn = window.matchMedia('(max-width: 520px)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var current = cards.map(function () { return 0; });
  var running = false;

  function targets() {
    var rect = grid.getBoundingClientRect();
    var vh = window.innerHeight;
    // 0 when the cards' centre is at the screen's centre, ±1 about one screen away
    var p = (rect.top + rect.height / 2 - vh / 2) / (vh * 0.85);
    p = Math.max(-1, Math.min(1, p));
    p = Math.sin(p * Math.PI / 2);            // soft start and end
    var amount = window.innerWidth <= 900 ? 70 : 160;
    return cards.map(function (c, i) {
      var dir = i % 2 === 0 ? -1 : 1;         // 1 & 3 vs 2 & 4
      return Math.max(0, dir * p * amount);   // down only
    });
  }

  function frame() {
    var off = oneColumn.matches || reduceMotion.matches;
    grid.classList.toggle('cases__grid--parallax', !off);
    if (off) {
      cards.forEach(function (c, i) { current[i] = 0; c.style.removeProperty('--shift'); });
      running = false;
      return;
    }
    var t = targets(), moving = false;
    cards.forEach(function (c, i) {
      current[i] += (t[i] - current[i]) * 0.1;
      if (Math.abs(t[i] - current[i]) > 0.1) moving = true; else current[i] = t[i];
      c.style.setProperty('--shift', current[i].toFixed(2) + 'px');
    });
    if (moving) requestAnimationFrame(frame); else running = false;
  }

  function request() {
    if (!running) { running = true; requestAnimationFrame(frame); }
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  // start in place, without gliding in from 0
  if (!oneColumn.matches && !reduceMotion.matches) current = targets();
  request();
})();

/* Front page tagline: "We help with …" cycles through the services like a
   cryptex. Every letter sits on its own wheel; on a change each wheel clicks
   once (old letter rolls down, new letter comes in from the top), one after
   another from left to right. Each wheel also eases to the width of its new
   letter, so the whole sentence glides and always stays centred. */
(function () {
  var el = document.querySelector('.hero__word');
  if (!el) return;
  var words = el.getAttribute('data-words').split(',').map(function (w) { return w.trim(); });
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var HOLD = 1600;      // how long each word stays still (ms)
  var STAGGER = 35;     // delay between wheels (ms)
  var DURATION = 450;   // one wheel's click (ms), matches the CSS
  var index = 0;
  var widths = {};

  el.parentNode.setAttribute('aria-label', 'We help with ' + words.join(', '));
  el.setAttribute('aria-hidden', 'true');

  function chars(word) { return word.split('').map(function (c) { return c === ' ' ? ' ' : c; }); }

  function width(ch) {
    if (!ch) return 0;
    if (widths[ch] == null) {
      var m = document.createElement('span');
      m.className = 'hero__measure';
      m.textContent = ch;
      el.appendChild(m);
      widths[ch] = m.getBoundingClientRect().width;
      m.remove();
    }
    return widths[ch];
  }

  function slot(top, bottom) {
    var s = document.createElement('span');
    s.className = 'hero__slot';
    var reel = document.createElement('span');
    reel.className = 'hero__reel';
    [top, bottom].forEach(function (ch) {
      if (ch === undefined) return;
      var c = document.createElement('span');
      c.className = 'hero__char';
      c.textContent = ch || ' ';
      reel.appendChild(c);
    });
    s.appendChild(reel);
    return s;
  }

  function render(word) {
    el.textContent = '';
    chars(word).forEach(function (ch) {
      var s = slot(ch);
      s.style.width = width(ch) + 'px';
      el.appendChild(s);
    });
  }

  function roll(fromWord, toWord) {
    var a = chars(fromWord), b = chars(toWord), n = Math.max(a.length, b.length);
    el.textContent = '';
    var slots = [];
    for (var i = 0; i < n; i++) {
      var s = slot(b[i] || '', a[i] || '');
      s.style.width = width(a[i]) + 'px';
      s.style.setProperty('--delay', (i * STAGGER) + 'ms');
      el.appendChild(s);
      slots.push([s, width(b[i])]);
    }
    el.getBoundingClientRect();            // start from the old widths
    slots.forEach(function (p) {
      p[0].classList.add('is-rolling');
      p[0].style.width = p[1] + 'px';
    });
    setTimeout(function () { render(toWord); }, DURATION + n * STAGGER + 40);
  }

  function start() {
    widths = {};
    render(words[index]);
  }
  start();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
  window.addEventListener('resize', function () { widths = {}; render(words[index]); });

  setInterval(function () {
    var from = words[index];
    index = (index + 1) % words.length;
    if (reduceMotion.matches) render(words[index]); else roll(from, words[index]);
  }, HOLD + DURATION + 300);
})();
