(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var raf = window.requestAnimationFrame.bind(window);
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- text splitting ---------- */
  function splitChars(el) {
    var n = 0, total = (el.textContent.match(/\S/g) || []).length;
    function walk(node, out) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          c.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { out.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            part.split('').forEach(function (ch) {
              var s = document.createElement('span'); s.className = 'ch'; s.textContent = ch;
              s.style.setProperty('--i', n); s.style.setProperty('--t', total > 1 ? (n / (total - 1)).toFixed(3) : 0);
              n++; w.appendChild(s);
            });
            out.appendChild(w);
          });
        } else if (c.nodeType === 1) {
          var clone = c.cloneNode(false); out.appendChild(clone); walk(c, clone);
        }
      });
    }
    var label = el.textContent.replace(/\s+/g, ' ').trim();
    var holder = document.createDocumentFragment();
    walk(el, holder);
    el.textContent = ''; el.appendChild(holder);
    el.setAttribute('aria-label', label);
    $$('.w,.ch', el).forEach(function (x) { x.setAttribute('aria-hidden', 'true'); });
    el.classList.add('is-split');
  }
  function splitWords(el) {
    var words = el.textContent.trim().split(/\s+/), label = words.join(' ');
    el.textContent = '';
    words.forEach(function (w, i) {
      var o = document.createElement('span'), s = document.createElement('span');
      o.className = 'hw'; o.setAttribute('aria-hidden', 'true');
      s.textContent = w; s.style.setProperty('--i', i);
      o.appendChild(s); el.appendChild(o);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.setAttribute('aria-label', label);
  }

  var h1 = $('.hero h1');
  if (h1) splitChars(h1);

  /* ---------- preloader ---------- */
  var loader = $('#loader');
  var seen = false;
  try { seen = sessionStorage.getItem('seen') === '1'; } catch (e) {}
  function ready() {
    if (root.classList.contains('ready')) return;
    root.classList.remove('is-loading'); root.classList.add('ready');
    if (loader) {
      loader.classList.add('done');
      setTimeout(function () { loader.classList.add('gone'); }, 1000);
    }
  }
  if (loader && !reduce && !seen) {
    loader.classList.add('run'); root.classList.add('is-loading');
    var num = $('.ld-num', loader), bar = $('.ld-bar', loader), t0 = performance.now(), dur = 1500;
    (function count(now) {
      var p = clamp(((now || performance.now()) - t0) / dur, 0, 1);
      var e = p < 1 ? 1 - Math.pow(1 - p, 3) : 1;
      num.textContent = String(Math.round(e * 100)).padStart(3, '0');
      bar.style.transform = 'scaleX(' + e + ')';
      if (p < 1) raf(count); else setTimeout(ready, 180);
    })();
    try { sessionStorage.setItem('seen', '1'); } catch (e) {}
  } else {
    if (loader) loader.classList.add('gone');
    ready();
  }

  /* ---------- hero: constellation canvas ---------- */
  var hero = $('.hero'), cv = $('#net');
  var mouse = { x: -9999, y: -9999 };
  function hexToRgb(c) {
    c = c.trim();
    if (c.charAt(0) === '#') {
      if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
      return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)];
    }
    var m = c.match(/\d+/g); return m ? m.slice(0, 3).map(Number) : [94, 234, 212];
  }
  if (hero && cv && !reduce) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, pts = [], col = [94, 234, 212], frame = 0, running = false, visible = true;
    var size = function () {
      var r = hero.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(clamp(W * H / 15000, 24, 95)); pts = [];
      for (var i = 0; i < n; i++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4, r: Math.random() * 1.4 + .8 });
    };
    var step = function () {
      if (!running) return;
      if (frame++ % 60 === 0) col = hexToRgb(getComputedStyle(root).getPropertyValue('--accent'));
      ctx.clearRect(0, 0, W, H);
      var c = col.join(',');
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 22500 && d2 > 1) { var d = Math.sqrt(d2), f = (150 - d) / 150 * .9; p.vx += dx / d * f * .06; p.vy += dy / d * f * .06; }
        p.vx *= .985; p.vy *= .985;
        if (Math.abs(p.vx) < .08) p.vx += (Math.random() - .5) * .02;
        if (Math.abs(p.vy) < .08) p.vy += (Math.random() - .5) * .02;
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
        ctx.beginPath(); ctx.fillStyle = 'rgba(' + c + ',.75)'; ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], ax = p.x - q.x, ay = p.y - q.y, dd = ax * ax + ay * ay;
          if (dd < 14400) { ctx.strokeStyle = 'rgba(' + c + ',' + ((1 - Math.sqrt(dd) / 120) * .28).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
        if (d2 < 32400) { ctx.strokeStyle = 'rgba(' + c + ',' + ((1 - Math.sqrt(d2) / 180) * .55).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
      }
      raf(step);
    };
    var toggle = function () {
      var should = visible && !document.hidden;
      if (should && !running) { running = true; raf(step); } else if (!should) running = false;
    };
    size(); toggle();
    window.addEventListener('resize', function () { size(); });
    document.addEventListener('visibilitychange', toggle);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; toggle(); }).observe(hero);
  }

  /* ---------- hero: pointer interactions ---------- */
  var chars = h1 ? $$('.ch', h1) : [];
  var meshEl = $('.mesh'), gridEl = $('.grid-bg');
  var hx = 0, hy = 0, thx = 0, thy = 0, heroActive = false;
  if (hero && fine && !reduce) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      thx = (e.clientX / window.innerWidth - .5); thy = (e.clientY / window.innerHeight - .5);
      heroActive = true;
      for (var i = 0; i < chars.length; i++) {
        var b = chars[i].getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        var d = Math.hypot(e.clientX - cx, e.clientY - cy), p = clamp(1 - d / 170, 0, 1);
        chars[i].style.translate = p ? '0 ' + (-p * 16).toFixed(1) + 'px' : '';
        chars[i].style.scale = p ? (1 + p * .16).toFixed(3) : '';
      }
    }, { passive: true });
    hero.addEventListener('pointerleave', function () {
      mouse.x = mouse.y = -9999; thx = thy = 0;
      chars.forEach(function (c) { c.style.translate = ''; c.style.scale = ''; });
    });
    (function park() {
      hx = lerp(hx, thx, .06); hy = lerp(hy, thy, .06);
      if (meshEl) meshEl.style.translate = (hx * -50).toFixed(1) + 'px ' + (hy * -36).toFixed(1) + 'px';
      if (gridEl) gridEl.style.translate = (hx * 22).toFixed(1) + 'px ' + (hy * 16).toFixed(1) + 'px';
      raf(park);
    })();
  }

  /* ---------- scroll: hero parallax, timeline draw, velocity ---------- */
  var heroWrap = $('.hero .wrap'), tl = $('.timeline');
  var lastY = window.scrollY, vel = 0;
  function onScrollFx() {
    var y = window.scrollY;
    vel = y - lastY; lastY = y;
    if (!reduce && heroWrap && y < window.innerHeight * 1.3) {
      heroWrap.style.transform = 'translate3d(0,' + (y * .22).toFixed(1) + 'px,0)';
      heroWrap.style.opacity = clamp(1 - y / (window.innerHeight * .85), 0, 1).toFixed(3);
    }
    if (tl) {
      var r = tl.getBoundingClientRect(), p = clamp((window.innerHeight * .75 - r.top) / (r.height + 40), 0, 1);
      tl.style.setProperty('--tp', p.toFixed(3));
    }
  }
  if (!reduce) {
    window.addEventListener('scroll', onScrollFx, { passive: true });
    window.addEventListener('resize', onScrollFx);
    onScrollFx();
  }

  /* ---------- marquee ---------- */
  var tracks = $$('.mq-track');
  if (tracks.length) {
    var widths = [], off = [], mqVisible = false, smooth = 0, mq = $('.marquee');
    var measure = function () { tracks.forEach(function (t, i) { widths[i] = t.scrollWidth / 2; off[i] = off[i] || 0; }); };
    measure(); window.addEventListener('resize', measure); window.addEventListener('load', measure);
    if (!reduce) {
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { mqVisible = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(mq); else mqVisible = true;
      (function loop() {
        if (mqVisible) {
          smooth = lerp(smooth, vel, .08);
          var skew = clamp(smooth * -.28, -9, 9);
          tracks.forEach(function (t, i) {
            var base = (i % 2 ? .7 : 1.1) + Math.abs(smooth) * .5;
            off[i] = (off[i] + base) % (widths[i] || 1);
            var x = i % 2 ? -(widths[i] || 0) + off[i] : -off[i];
            t.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0) skewX(' + skew.toFixed(2) + 'deg)';
          });
        }
        raf(loop);
      })();
    }
  }

  /* ---------- reveal helpers ---------- */
  function observe(els, cls, cb, opts) {
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add(cls); if (cb) cb(e); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add(cls); if (cb) cb(e.target); io.unobserve(e.target); } });
    }, opts || { threshold: .2, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* section top lines */
  observe($$('section'), 'sec-in', null, { threshold: 0, rootMargin: '0px 0px -12% 0px' });

  /* headings (not the hero h1) */
  var heads = $$('h2');
  heads.forEach(splitWords);
  observe(heads, 'h-in', null, { threshold: .4 });

  /* skill chips stagger */
  $$('.skill-group').forEach(function (g) { $$('li', g).forEach(function (li, i) { li.style.setProperty('--k', i); }); });

  /* timeline items fade-in classes come from main.js (.reveal -> .in) */

  /* text scramble on section labels */
  var glyphs = '!<>-_\\/[]{}=+*^?#';
  function scramble(el) {
    if (reduce) return;
    var final = el.textContent, len = final.length, start = performance.now(), dur = 650;
    el.setAttribute('aria-label', final);
    (function tick(now) {
      var p = clamp((now - start) / dur, 0, 1), out = '';
      for (var i = 0; i < len; i++) {
        var ch = final.charAt(i);
        out += (ch === ' ' || i < p * len) ? ch : glyphs.charAt((Math.random() * glyphs.length) | 0);
      }
      el.textContent = out;
      if (p < 1) raf(tick); else el.textContent = final;
    })(start);
  }
  observe($$('.sec-label'), 'sl-in', scramble, { threshold: 1 });

  /* count-up numbers */
  function countUp(box) {
    var el = $('[data-count]', box);
    if (!el) return;
    var to = parseFloat(el.getAttribute('data-count')), dec = +el.getAttribute('data-dec') || 0, plain = el.hasAttribute('data-plain');
    if (reduce) return;
    var t0 = performance.now(), dur = 1600;
    (function tick(now) {
      var p = clamp((now - t0) / dur, 0, 1), e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      var v = to * e;
      el.textContent = plain ? String(Math.round(v)) : v.toFixed(dec);
      if (p < 1) raf(tick);
    })(t0);
  }
  observe($$('.stat'), 'in', countUp, { threshold: .5 });

  /* ---------- custom cursor ---------- */
  var cur = $('#cur');
  if (cur && fine && !reduce) {
    root.classList.add('has-cursor');
    var cx = -100, cy = -100, tx = -100, ty = -100, label = $('span', cur);
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY; cur.classList.add('show');
      var t = e.target.closest ? e.target : null;
      var isCard = t && t.closest('.card'), isLink = t && t.closest('a,button,.chip,.skill-chips li,input');
      cur.classList.toggle('is-view', !!isCard);
      cur.classList.toggle('is-link', !isCard && !!isLink);
      cur.classList.toggle('is-text', !!(t && t.closest('input')));
      label.textContent = isCard ? 'VIEW' : '';
    }, { passive: true });
    document.addEventListener('pointerleave', function () { cur.classList.remove('show'); });
    window.addEventListener('pointerdown', function () { cur.classList.add('is-down'); });
    window.addEventListener('pointerup', function () { cur.classList.remove('is-down'); });
    (function follow() {
      cx = lerp(cx, tx, .2); cy = lerp(cy, ty, .2);
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      raf(follow);
    })();
  }
})();
