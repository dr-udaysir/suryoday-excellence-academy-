(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  // Without the animation library every page falls back to its still layout.
  if (!window.gsap || !window.ScrollTrigger) root.classList.remove('motion');
  var motion = root.classList.contains('motion');
  if (motion) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    if (window.Flip) gsap.registerPlugin(Flip);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* ---------- Menu ---------- */
  var burger = $('.burger'), links = $('.links');
  if (burger) {
    var setMenu = function (open) {
      links.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      root.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); burger.focus(); }
    });
    matchMedia('(min-width:900px)').addEventListener('change', function () { setMenu(false); });
  }

  /* ---------- Home: the logo's sun, drawn live ---------- */
  function sunrise() {
    var scene = $('.scene'); if (!scene) return;
    var canvas = $('canvas', scene), ctx = canvas.getContext('2d');
    var group = $('.group', scene), copy = $('.hero-copy', scene), statement = $('.statement');
    var RAYS = 9, STEP = Math.PI / 8;
    var W, H, R0, cx0, dpr, dirty = true;
    var s = { rise: motion ? 0 : 1, p: 0, people: motion ? 0 : 1 };
    var grow = [], reach = [], aim = [];
    for (var i = 0; i < RAYS; i++) { grow.push({ v: motion ? 0 : 1 }); reach.push(1); aim.push(1); }

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = scene.clientWidth; H = scene.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      R0 = group.offsetWidth / 2.04;
      cx0 = group.offsetLeft + group.offsetWidth / 2;
      dirty = true;
    }

    function draw() {
      // First half of the scroll: the white disc grows until it is the page.
      var e = clamp(s.p / 0.5, 0, 1); e = e * e * (3 - 2 * e);
      var full = Math.hypot(W / 2, H) * 1.06;
      var R = R0 * Math.pow(full / R0, e);
      var cx = cx0 + (W / 2 - cx0) * e;
      var cy = H + (1 - s.rise) * R0 * 2.5;
      var pt = function (a, r) { return [cx + R * r * Math.cos(a), cy - R * r * Math.sin(a)]; };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (e < 1) {
        var g = ctx.createLinearGradient(0, cy - R * 2, 0, cy);
        g.addColorStop(0, '#FFD400'); g.addColorStop(1, '#F15A00');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, R * 1.24, 0, 7); ctx.fill();
        for (var i = 0; i < RAYS; i++) {
          var a = i * STEP, len = (i === 0 || i === RAYS - 1) ? 1.0 : 0.62;
          var tip = 1.24 + len * grow[i].v * reach[i];
          ctx.beginPath();
          ctx.moveTo.apply(ctx, pt(a - STEP / 2, 1.235));
          var c1 = pt(a - 0.078, 1.24 + 0.12 * grow[i].v), t = pt(a, tip), c2 = pt(a + 0.078, 1.24 + 0.12 * grow[i].v), b = pt(a + STEP / 2, 1.235);
          ctx.quadraticCurveTo(c1[0], c1[1], t[0], t[1]);
          ctx.quadraticCurveTo(c2[0], c2[1], b[0], b[1]);
          ctx.fill();
        }
        var g2 = ctx.createLinearGradient(0, cy - R * 1.8, 0, cy);
        g2.addColorStop(0, '#F15A00'); g2.addColorStop(1, '#FFD400');
        ctx.fillStyle = g2;
        for (i = 0; i < RAYS - 1; i++) {
          var m = (i + 0.5) * STEP, gv = Math.min(grow[i].v, grow[i + 1].v), k = (reach[i] + reach[i + 1]) / 2;
          if (gv < 0.02) continue;
          ctx.beginPath();
          [[m, 1.36], [m - 0.05 * gv, 1.5], [m, 1.36 + 0.4 * gv * k], [m + 0.05 * gv, 1.5]].forEach(function (q, n) {
            var v = pt(q[0], q[1]); if (n) ctx.lineTo(v[0], v[1]); else ctx.moveTo(v[0], v[1]);
          });
          ctx.fill();
        }
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();

      if (motion) {
        var z = R / R0;
        var sink = clamp((z - 1.25) / 1.1, 0, 1);
        group.style.transform = 'translate(' + (cx - cx0) + 'px,' + ((1 - s.people) * 104 + sink * sink * 190) + '%) scale(' + Math.min(z, 1.6) + ')';
        var out = clamp(s.p / 0.13, 0, 1);
        copy.style.opacity = 1 - out;
        copy.style.transform = 'translateX(' + (-out * 90) + 'px)';
        copy.style.visibility = out === 1 ? 'hidden' : '';
      }
    }

    size();
    if (!motion) {
      draw();
      window.addEventListener('resize', function () { size(); draw(); });
      return;
    }
    window.addEventListener('resize', size);

    gsap.ticker.add(function () {
      for (var i = 0; i < RAYS; i++) {
        var d = aim[i] - reach[i];
        if (Math.abs(d) > 0.002) { reach[i] += d * 0.12; dirty = true; }
      }
      if (dirty) { dirty = false; draw(); }
    });
    var touch = function () { dirty = true; };

    // Rays stretch towards the pointer.
    scene.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'touch') return;
      var b = scene.getBoundingClientRect();
      var a = Math.atan2(H - (ev.clientY - b.top), ev.clientX - b.left - cx0);
      for (var i = 0; i < RAYS; i++) aim[i] = 1 + 0.5 * Math.exp(-Math.pow((a - i * STEP) / 0.36, 2));
    });
    scene.addEventListener('pointerleave', function () { aim = aim.map(function () { return 1; }); });

    // Load: the sun comes up, its rays open from the top outwards, the students step in.
    var tl = gsap.timeline({ onUpdate: touch });
    tl.to(s, { rise: 1, duration: 1.5, ease: 'expo.out' }, 0)
      .to(grow, { v: 1, duration: 1.5, ease: 'elastic.out(1,0.55)', stagger: { each: 0.07, from: 'center' } }, 0.35)
      .to(s, { people: 1, duration: 1.1, ease: 'expo.out' }, 0.5);
    var intro = function () {
      if (window.SplitText) {
        var sp = new SplitText('.hero-copy h1', { type: 'lines', mask: 'lines', linesClass: 'ln' });
        gsap.from(sp.lines, { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.09, onComplete: function () { sp.revert(); } });
      }
      gsap.from('.hero-copy > :not(h1)', { y: 26, autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: 0.35, clearProps: 'all' });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(intro); else intro();

    // Scroll: the disc becomes the page, then the sentence lights up word by word.
    var words = [];
    if (window.SplitText) words = new SplitText('.statement p', { type: 'words' }).words;
    gsap.set(words, { opacity: 0.16 });
    ScrollTrigger.create({
      trigger: '.dawn', start: 'top top', end: 'bottom bottom', scrub: 0.4,
      animation: gsap.to(s, { p: 1, ease: 'none', onUpdate: function () {
        dirty = true;
        statement.style.visibility = s.p > 0.36 ? 'visible' : 'hidden';
        statement.style.opacity = clamp((s.p - 0.4) / 0.08, 0, 1);
        var n = clamp((s.p - 0.5) / 0.4, 0, 1) * words.length;
        for (var i = 0; i < words.length; i++) words[i].style.opacity = 0.16 + 0.84 * clamp(n - i, 0, 1);
      } })
    });
  }

  /* ---------- Home: rising bars ---------- */
  function bars() {
    if (!motion || !$('.bars')) return;
    gsap.matchMedia().add('(min-width:900px)', function () {
      gsap.from('.bar', {
        yPercent: function (i) { return [70, 85, 100][i]; }, ease: 'none', stagger: 0.12,
        scrollTrigger: { trigger: '.climb', start: 'top 85%', end: 'top 5%', scrub: 0.5 }
      });
    });
  }

  /* ---------- Home: placement wheel ---------- */
  function wheel() {
    var track = $('.wheel-track'); if (!motion || !track) return;
    var items = $$('.ring li'), ring = $('.ring'), N = items.length, cur = -1;
    var name = $('.hub .name'), firm = $('.hub .firm'), pay = $('.hub .pay');
    var show = function (i) {
      if (i === cur) return;
      if (items[cur]) items[cur].classList.remove('on');
      var dir = i > cur ? 1 : -1; cur = i;
      var d = items[i].dataset;
      items[i].classList.add('on');
      name.textContent = d.name; firm.textContent = d.firm; pay.textContent = d.pay + ' lakh package';
      gsap.fromTo([name, firm, pay], { x: 46 * dir, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: 'expo.out', stagger: 0.04, overwrite: true });
    };
    var st = ScrollTrigger.create({
      trigger: track, start: 'top top', end: 'bottom bottom', scrub: 0.5,
      snap: { snapTo: 1 / (N - 1), directional: false, duration: { min: 0.15, max: 0.4 }, delay: 0.1, ease: 'power2.out' },
      animation: gsap.fromTo(ring, { rotation: 0 }, {
        rotation: -22.5 * (N - 1), ease: 'none',
        onUpdate: function () { show(clamp(Math.round(this.progress() * (N - 1)), 0, N - 1)); }
      })
    });
    show(0);
    $$('.hub button').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = clamp(cur + Number(b.dataset.step), 0, N - 1);
        window.scrollTo({ top: st.start + (st.end - st.start) * i / (N - 1), behavior: 'smooth' });
      });
    });
  }

  /* ---------- Home: topper ---------- */
  function topper() {
    if (!motion || !$('.topper')) return;
    gsap.fromTo('.sunpic .rays', { rotation: -60, scale: 0.7 }, { rotation: 45, scale: 1, ease: 'none', scrollTrigger: { trigger: '.topper', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    var n = $('.score span'), o = { v: 0 }, end = Number(n.textContent);
    gsap.to(o, { v: end, duration: 1.6, ease: 'expo.out', onUpdate: function () { n.textContent = Math.round(o.v); }, scrollTrigger: { trigger: '.score', start: 'top 85%', once: true } });
  }

  /* ---------- Footer: letters rise to the pointer, like the logo's bars ---------- */
  function letters() {
    var row = $('.rise'); if (!row || !motion) return;
    var spans = $$('span', row);
    gsap.from(spans, { yPercent: 100, duration: 1.1, ease: 'expo.out', stagger: { each: 0.05, from: 'center' }, scrollTrigger: { trigger: row, start: 'top 98%', once: true } });
    var foot = $('.foot');
    var to = spans.map(function (s) { return gsap.quickTo(s, 'scaleY', { duration: 0.6, ease: 'power3.out' }); });
    foot.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var w = row.clientWidth / spans.length, left = row.getBoundingClientRect().left;
      to.forEach(function (f, i) { f(1 + 0.32 * Math.exp(-Math.pow((e.clientX - left - w * (i + 0.5)) / (w * 1.1), 2))); });
    });
    foot.addEventListener('pointerleave', function () { to.forEach(function (f) { f(1); }); });
  }

  /* ---------- About ---------- */
  function about() {
    var dial = $('.dial');
    if (dial) {
      var arts = $$('article', dial), labels = $$('.dial-sun li');
      var pick = function (i) { labels.forEach(function (l, n) { l.classList.toggle('on', n === i); }); };
      pick(0);
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) pick(arts.indexOf(e.target)); });
      }, { rootMargin: '-55% 0px -44% 0px' });
      arts.forEach(function (a) { io.observe(a); });
      if (motion) gsap.to('.dial-sun > img', { rotation: 180, ease: 'none', scrollTrigger: { trigger: dial, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    }
    if (!motion) return;
    if ($('.big-logo')) gsap.from('.big-logo', { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 18, duration: 1.5, ease: 'expo.out' });
    if ($('.tiles')) {
      gsap.from('.tiles img', {
        x: function () { return gsap.utils.random(-0.5, 0.5) * innerWidth; },
        y: function () { return gsap.utils.random(100, 620); },
        rotation: function () { return gsap.utils.random(-70, 70); },
        scale: 0.5, ease: 'power2.out', stagger: { amount: 0.4, from: 'random' },
        scrollTrigger: { trigger: '.tiles', start: 'top 100%', end: 'top 22%', scrub: 0.6 }
      });
    }
  }

  /* ---------- Courses: each panel settles back as the next one covers it ---------- */
  function courses() {
    var ch = $$('.chapter'); if (!ch.length || !motion) return;
    gsap.matchMedia().add('(min-width:900px) and (min-height:700px)', function () {
      ch.forEach(function (c, i) {
        if (i === ch.length - 1) return;
        gsap.to($('.wrap', c), { y: -110, ease: 'none', scrollTrigger: { trigger: ch[i + 1], start: 'top bottom', end: 'top top', scrub: true } });
      });
      ch.slice(1).forEach(function (c) {
        gsap.from($('h2', c), { yPercent: 60, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 15%', scrub: 0.5 } });
      });
    });
  }

  /* ---------- Gallery ---------- */
  function gallery() {
    var grid = $('.grid'); if (!grid) return;
    var items = $$('li', grid), btns = $$('.filters button'), count = $('.count');
    function apply(f, animate) {
      if (!btns.some(function (b) { return b.dataset.show === f; })) f = 'all';
      var state = animate && motion && window.Flip ? Flip.getState(items) : null;
      var n = 0;
      items.forEach(function (li) { li.hidden = f !== 'all' && li.dataset.set !== f; if (!li.hidden) n++; });
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.show === f); });
      count.textContent = n + ' items shown';
      if (state) {
        Flip.from(state, {
          duration: 0.8, ease: 'expo.inOut', stagger: { amount: 0.18 }, absolute: true,
          onEnter: function (els) { return gsap.fromTo(els, { opacity: 0, scale: 0.4, rotation: 12 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.7, ease: 'expo.out', stagger: { amount: 0.25 }, clearProps: 'all' }); },
          onLeave: function (els) { return gsap.to(els, { opacity: 0, scale: 0.6, duration: 0.3 }); },
          onComplete: function () { gsap.set(items, { clearProps: 'all' }); ScrollTrigger.refresh(); }
        });
      }
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        apply(b.dataset.show, true);
        try { history.replaceState(null, '', '#' + b.dataset.show); } catch (e) { /* opened as a local file */ }
      });
    });
    apply(location.hash.slice(1), false);
    window.addEventListener('hashchange', function () { apply(location.hash.slice(1), true); });
    if (motion) gsap.from(items.filter(function (l) { return !l.hidden; }).slice(0, 40), { y: 90, rotation: function (i) { return i % 2 ? 9 : -9; }, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.022, clearProps: 'all' });

    // Full-size posters
    var box = $('dialog.box'), big = $('img', box), posters = $$('.poster a', grid), at = 0;
    var put = function (i) {
      at = (i + posters.length) % posters.length;
      var t = $('img', posters[at]);
      big.src = posters[at].href; big.alt = t.alt; big.width = t.getAttribute('width'); big.height = t.getAttribute('height');
    };
    var swap = function (fn) { if (motion && document.startViewTransition) document.startViewTransition(fn); else fn(); };
    posters.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); swap(function () { put(i); box.showModal(); });
      });
    });
    $('[data-go="-1"]', box).addEventListener('click', function () { put(at - 1); });
    $('[data-go="1"]', box).addEventListener('click', function () { put(at + 1); });
    $('[data-close]', box).addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') put(at - 1);
      if (e.key === 'ArrowRight') put(at + 1);
    });
  }

  /* ---------- Contact: the form opens WhatsApp with the message written ---------- */
  function contact() {
    var form = $('.form form'); if (!form) return;
    var want = new URLSearchParams(location.search).get('course');
    if (want) $$('option', form.course).forEach(function (o) { if (o.dataset.id === want) o.selected = true; });
    form.noValidate = true;
    var rules = {
      name: function (v) { return v.trim() ? '' : 'Enter the student’s name.'; },
      phone: function (v) { return /^(\+?91|0)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, '')) ? '' : 'Enter a 10-digit mobile number.'; },
      course: function (v) { return v ? '' : 'Choose a course.'; }
    };
    var check = function (k) {
      var f = form.elements[k], m = rules[k](f.value);
      f.setAttribute('aria-invalid', !!m); $('#' + k + '-err').textContent = m; return !m;
    };
    Object.keys(rules).forEach(function (k) {
      form.elements[k].addEventListener('input', function () { if (this.getAttribute('aria-invalid') === 'true') check(k); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = Object.keys(rules).filter(function (k) { return !check(k); });
      if (bad.length) { form.elements[bad[0]].focus(); return; }
      var v = function (k) { return form.elements[k].value.trim(); };
      var text = 'Admission enquiry\nName: ' + v('name') + '\nMobile: ' + v('phone') + '\nCourse: ' + v('course') + (v('text') ? '\n' + v('text') : '');
      window.open(form.action + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  }

  [sunrise, bars, wheel, topper, about, courses, gallery, contact, letters].forEach(function (f) { f(); });
  if (motion) window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
