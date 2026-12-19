(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;

  /* toast */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* theme */
  var themeIco = $('#theme-ico');
  function syncThemeIcon() { themeIco.textContent = root.getAttribute('data-theme') === 'light' ? '☀' : '☾'; }
  syncThemeIcon();
  $('#theme-btn').addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncThemeIcon();
  });

  /* mobile menu */
  var menuBtn = $('#menu-btn'), links = $('#links');
  function setMenu(open) {
    links.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? '✕' : '☰';
  }
  menuBtn.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  $$('a', links).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* typed role rotator */
  var typed = $('#typed');
  var roles = ['Software Engineer', 'Full-Stack Developer', 'Testing & Docs', 'Applied AI'];
  if (!reduce) {
    var ri = 0, ci = roles[0].length, del = true, hold = 0;
    (function tick() {
      var word = roles[ri], delay = del ? 45 : 85;
      if (hold > 0) { hold--; return setTimeout(tick, 60); }
      if (del) {
        ci--; typed.textContent = word.slice(0, ci);
        if (ci <= 0) { del = false; ri = (ri + 1) % roles.length; }
      } else {
        var w = roles[ri]; ci++; typed.textContent = w.slice(0, ci);
        if (ci >= w.length) { del = true; hold = 30; }
      }
      setTimeout(tick, delay);
    })();
  }

  /* scroll progress + scroll-spy */
  var bar = $('#progress');
  var navLinks = $$('a', links);
  var sections = navLinks.map(function (a) { return $(a.getAttribute('href')); });
  var ticking = false;
  function onScroll() {
    var h = root.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
    var y = window.scrollY + 120, cur = -1;
    sections.forEach(function (s, i) { if (s && s.offsetTop <= y) cur = i; });
    navLinks.forEach(function (a, i) {
      var on = i === cur;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* reveal on scroll */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add('in'); }); }

  /* cursor glow (desktop only) */
  var glow = $('#glow');
  if (finePointer && !reduce) {
    root.classList.add('has-glow');
    window.addEventListener('pointermove', function (e) {
      glow.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
    }, { passive: true });
  }

  /* magnetic buttons */
  if (finePointer && !reduce) {
    $$('.magnet').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.25, y = (e.clientY - r.top - r.height / 2) * 0.35;
        b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* card tilt + spotlight */
  var cards = $$('.card');
  cards.forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      c.style.setProperty('--mx', (px * 100) + '%');
      c.style.setProperty('--my', (py * 100) + '%');
      if (finePointer && !reduce) {
        c.style.transform = 'rotateX(' + ((0.5 - py) * 9) + 'deg) rotateY(' + ((px - 0.5) * 11) + 'deg) translateZ(0)';
      }
    });
    c.addEventListener('pointerleave', function () { c.style.transform = ''; });
  });

  /* filter chips */
  var chips = $$('.chip');
  chips.forEach(function (ch) {
    ch.addEventListener('click', function () {
      var f = ch.getAttribute('data-filter');
      chips.forEach(function (o) { o.setAttribute('aria-pressed', String(o === ch)); });
      cards.forEach(function (c) {
        var show = f === 'all' || c.getAttribute('data-tags').split(' ').indexOf(f) > -1;
        c.classList.toggle('is-hidden', !show);
        if (show) c.classList.add('in');
      });
    });
  });

  /* modal helpers with focus trap */
  var lastFocus = null;
  function focusables(m) {
    return $$('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])', m).filter(function (e) { return e.offsetParent !== null; });
  }
  function openModal(m, focusEl) {
    lastFocus = document.activeElement;
    m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    (focusEl || focusables(m)[0]).focus();
  }
  function closeModal(m) {
    if (!m.classList.contains('open')) return;
    m.classList.remove('open'); m.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function trap(e, m) {
    if (e.key !== 'Tab') return;
    var f = focusables(m); if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* project modal */
  var modal = $('#modal');
  cards.forEach(function (c) {
    c.addEventListener('click', function () {
      $('#modal-title').textContent = c.getAttribute('data-title');
      $('#modal-body').innerHTML = $('.detail', c).innerHTML;
      openModal(modal, $('#modal-close'));
    });
  });
  $('#modal-close').addEventListener('click', function () { closeModal(modal); });
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(modal); });

  /* command palette */
  var pal = $('#palette'), palIn = $('#pal-input'), palList = $('#pal-list');
  var cmds = [
    { t: 'Go to About', h: '#about' }, { t: 'Go to Projects', h: '#projects' }, { t: 'Go to Skills', h: '#skills' },
    { t: 'Go to Experience', h: '#experience' }, { t: 'Go to Contact', h: '#contact' },
    { t: 'Toggle theme', f: function () { $('#theme-btn').click(); } },
    { t: 'Copy email address', f: function () { $('#copy-mail').click(); } }
  ];
  var shown = [], sel = 0;
  function renderPal() {
    var q = palIn.value.trim().toLowerCase();
    shown = cmds.filter(function (c) { return c.t.toLowerCase().indexOf(q) > -1; });
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    palList.innerHTML = '';
    if (!shown.length) { palList.innerHTML = '<li class="empty">No matches</li>'; return; }
    shown.forEach(function (c, i) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(i === sel));
      b.innerHTML = '<span></span><span class="kbd">' + (c.h ? 'section' : 'action') + '</span>';
      b.firstChild.textContent = c.t;
      b.addEventListener('click', function () { run(c); });
      li.appendChild(b); palList.appendChild(li);
    });
  }
  function run(c) {
    closeModal(pal);
    if (c.h) { var el = $(c.h); if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
    else if (c.f) c.f();
  }
  function openPal() { palIn.value = ''; sel = 0; renderPal(); openModal(pal, palIn); }
  $('#palette-btn').addEventListener('click', openPal);
  palIn.addEventListener('input', function () { sel = 0; renderPal(); });
  palIn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); renderPal(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); renderPal(); }
    else if (e.key === 'Enter' && shown[sel]) { e.preventDefault(); run(shown[sel]); }
  });
  pal.addEventListener('click', function (e) { if (e.target === pal) closeModal(pal); });

  /* global keys */
  var konami = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'], kpos = 0;
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); pal.classList.contains('open') ? closeModal(pal) : openPal(); return;
    }
    if (e.key === 'Escape') { closeModal(modal); closeModal(pal); setMenu(false); return; }
    if (modal.classList.contains('open')) trap(e, modal);
    if (pal.classList.contains('open')) trap(e, pal);
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = (k === konami[kpos]) ? kpos + 1 : (k === konami[0] ? 1 : 0);
    if (kpos === konami.length) {
      kpos = 0; toast('🎮 Cheat code accepted. Hire me for +30 lives.');
      if (!reduce) { root.style.setProperty('--accent', '#f472b6'); setTimeout(function () { root.style.removeProperty('--accent'); }, 4000); }
    }
  });

  /* copy email */
  $('#copy-mail').addEventListener('click', function () {
    var mail = 'faranashiqmehmood@gmail.com';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(mail).then(function () { toast('Email copied'); }, function () { toast(mail); });
    } else { toast(mail); }
  });
})();
