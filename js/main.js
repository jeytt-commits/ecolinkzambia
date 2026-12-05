/**
 * EcoLink Zambia — shared script, loaded (with defer) on every page.
 * Contains: shared helpers (window.EcoLink), theme toggle, mobile menu,
 * footer year, scroll reveal, number counters and progress bars.
 */

// Root folder of the site, worked out from this script's own address
// (works at localhost/ecolinkzabia/ and at a domain root alike).
var ECOLINK_ROOT = (function () {
  var s = document.currentScript;
  return s ? s.src.replace(/js\/main\.js(\?.*)?$/, '') : '';
})();

// ============ OFFLINE SUPPORT (service worker) ============
// Lets the site open without internet after the first visit. Needs http(s), so skipped for file://
if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && ECOLINK_ROOT) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register(ECOLINK_ROOT + 'sw.js', { scope: ECOLINK_ROOT }).catch(function () { /* optional feature */ });
  });
}

// ============ SHARED HELPERS ============
window.EcoLink = (function () {
  // All localStorage keys used by the site, in one place
  var KEYS = {
    reports: 'ecolink-reports',
    admin: 'ecolink-admin',
    points: 'ecolink-points',
    greenScore: 'ecolink-greenscore'
  };

  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full or blocked */ }
  }

  // Escape text before putting it into HTML (prevents XSS)
  function escapeHTML(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Points earned for actions (reports, games, calculators)
  function addPoints(source, pts) {
    var points = load(KEYS.points, {});
    points[source] = (points[source] || 0) + pts;
    save(KEYS.points, points);
  }

  function totalPoints() {
    var points = load(KEYS.points, {});
    return Object.keys(points).reduce(function (sum, k) { return sum + (+points[k] || 0); }, 0);
  }

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reports per province = demo baseline (js/data.js) + this visitor's own reports.
  // Returns [{ name, capital, demo, mine, total }] in data.js order.
  function provinceStats() {
    var data = window.EcoLinkData;
    if (!data) return [];
    var mine = {};
    load(KEYS.reports, []).forEach(function (r) {
      if (r.province) mine[r.province] = (mine[r.province] || 0) + 1;
    });
    return data.provinces.map(function (p) {
      var m = mine[p.name] || 0;
      return { name: p.name, capital: p.capital, demo: p.demoReports, mine: m, total: p.demoReports + m };
    });
  }

  // Environmental Health Index per province (used by the home board and the Impact chart).
  // Score = recycling 35% + clean-ups 25% + trees 20% + few reports 20%, each vs the best province.
  function provinceHealth() {
    var data = window.EcoLinkData;
    if (!data) return [];
    var stats = provinceStats();
    var rows = data.provinces.map(function (p, i) {
      return {
        name: p.name, capital: p.capital,
        recycling: p.recycling, cleanups: p.cleanups, trees: p.trees,
        reports: stats[i] ? stats[i].total : p.demoReports
      };
    });
    var maxOf = function (k) { return Math.max.apply(null, rows.map(function (r) { return r[k]; })); };
    var max = { recycling: maxOf('recycling'), cleanups: maxOf('cleanups'), trees: maxOf('trees'), reports: maxOf('reports') };
    // share of the best province; 0 when no province has data yet (avoids dividing by 0)
    var share = function (v, m) { return m > 0 ? v / m : 0; };
    rows.forEach(function (r) {
      r.parts = {
        recycling: share(r.recycling, max.recycling) * 35,
        cleanups: share(r.cleanups, max.cleanups) * 25,
        trees: share(r.trees, max.trees) * 20,
        reports: max.reports > 0 ? (1 - r.reports / max.reports) * 20 : 0
      };
      r.score = Math.round(r.parts.recycling + r.parts.cleanups + r.parts.trees + r.parts.reports);
    });
    rows.maxReports = max.reports;
    return rows;
  }

  function formatDate(iso) {
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // Small pop-up message at the bottom of the screen. type: 'success' | 'error' | 'info'
  function toast(message, type) {
    var stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('role', 'status');
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'success');
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(function () {
      el.classList.add('hide');
      setTimeout(function () { el.remove(); }, 350);
    }, 3800);
  }

  // Award points for an activity only the first time it happens
  function addPointsOnce(source, pts) {
    var points = load(KEYS.points, {});
    if (points[source]) return false;
    addPoints(source, pts);
    return true;
  }

  return {
    KEYS: KEYS, load: load, save: save, escapeHTML: escapeHTML,
    addPoints: addPoints, addPointsOnce: addPointsOnce, totalPoints: totalPoints,
    reducedMotion: reducedMotion, provinceStats: provinceStats, provinceHealth: provinceHealth, formatDate: formatDate,
    toast: toast
  };
})();

document.addEventListener('DOMContentLoaded', function () {
  var E = window.EcoLink;

  // ============ MOBILE MENU ============
  var hamburger = document.getElementById('hamburger');
  var navLinks = document.getElementById('navLinks');
  if (hamburger && navLinks) {
    var setMenu = function (open) {
      navLinks.classList.toggle('open', open);
      hamburger.setAttribute('aria-expanded', String(open));
      hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    hamburger.addEventListener('click', function () {
      setMenu(!navLinks.classList.contains('open'));
    });
    // Close with Escape, and after choosing a link
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        setMenu(false);
        hamburger.focus();
      }
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
  }

  // ============ SCROLL EFFECTS: progress bar, navbar shadow, back-to-top ============
  var progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);

  var toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'to-top';
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.innerHTML = '<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
  document.body.appendChild(toTop);
  toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: E.reducedMotion ? 'auto' : 'smooth' });
    var skip = document.querySelector('.skip-link');
    if (skip) skip.focus({ preventScroll: true });
  });

  var navbar = document.querySelector('.navbar');
  var ticking = false;
  var onScroll = function () {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    if (navbar) navbar.classList.toggle('scrolled', y > 8);
    toTop.classList.toggle('show', y > 600);
    ticking = false;
  };
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  // ============ ONLINE / OFFLINE NOTICE ============
  window.addEventListener('offline', function () { E.toast('You are offline. Saved pages still work.', 'info'); });
  window.addEventListener('online', function () { E.toast('Back online.', 'success'); });

  // ============ FOOTER YEAR ============
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  var canObserve = 'IntersectionObserver' in window;

  // ============ SCROLL REVEAL ============
  var reveals = document.querySelectorAll('.reveal');
  if (!canObserve || E.reducedMotion) {
    reveals.forEach(function (el) { el.classList.add('visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  // ============ ADMIN TOTALS ============
  // <p class="counter" data-total="people"> takes its number from the admin's figures (data.js)
  var totals = window.EcoLinkData && window.EcoLinkData.totals;
  if (totals) {
    document.querySelectorAll('[data-total]').forEach(function (el) {
      var v = totals[el.dataset.total];
      if (v == null) return;
      el.dataset.target = Math.round(v);
      el.textContent = Math.round(v).toLocaleString();
    });
  }

  // ============ LIVE UPDATES ============
  // When the admin saves figures (or a report is sent) in another tab, pages showing data refresh themselves
  if (window.EcoLinkData && !document.body.hasAttribute('data-no-live')) {
    window.addEventListener('storage', function (e) {
      if (e.key === E.KEYS.admin || e.key === E.KEYS.reports) location.reload();
    });
  }

  // ============ COUNTERS ============
  var counters = document.querySelectorAll('.counter[data-target]');
  var animateCounter = function (el) {
    var target = +el.dataset.target;
    if (E.reducedMotion) { el.textContent = target.toLocaleString(); return; }
    var duration = 1600;
    var start = performance.now();
    var step = function (now) {
      // the first frame's time can be slightly before `start`, so never go below 0
      var progress = Math.max(0, Math.min((now - start) / duration, 1));
      el.textContent = Math.floor(progress * target).toLocaleString();
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // ============ PROGRESS BARS ============
  // Any element with data-fill="NN" grows to NN% when it scrolls into view
  var bars = document.querySelectorAll('.progress-fill[data-fill]');
  var fillBar = function (bar) { bar.style.width = Math.min(100, +bar.dataset.fill) + '%'; };

  if (!canObserve) {
    counters.forEach(animateCounter);
    bars.forEach(fillBar);
  } else {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (e.target.classList.contains('counter')) animateCounter(e.target);
        else fillBar(e.target);
        io2.unobserve(e.target);
      });
    }, { threshold: 0.5 });
    // The HTML holds the real number (for no-JS visitors and search engines);
    // reset to 0 so it can count up when it scrolls into view.
    counters.forEach(function (c) {
      if (!E.reducedMotion) c.textContent = '0';
      io2.observe(c);
    });
    bars.forEach(function (b) { io2.observe(b); });
  }
});
