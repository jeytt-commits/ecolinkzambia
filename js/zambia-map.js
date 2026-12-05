/**
 * Interactive map of Zambia's provinces (Impact page).
 * Colours each province by the chosen figure, and shows its details on hover, tap or keyboard focus.
 * Needs data.js, main.js and zambia-geo.js (window.EcoLinkData, window.EcoLink, window.ZambiaGeo).
 */
document.addEventListener('DOMContentLoaded', function () {
  var E = window.EcoLink, G = window.ZambiaGeo;
  var svg = document.getElementById('zmapSvg');
  if (!svg || !E || !G) return;

  var NS = 'http://www.w3.org/2000/svg';
  var panel = document.getElementById('zmapPanel');
  var legend = document.getElementById('zmapLegend');
  var rows = E.provinceHealth();
  var byName = {};
  rows.forEach(function (r) { byName[r.name] = r; });

  var GREEN = ['#d8f3dc', '#95d5b2', '#52b788', '#2d6a4f', '#1b4332'];
  var AMBER = ['#ffeccc', '#fdd38a', '#f4a340', '#d9771e', '#a14d0c'];
  var NONE = '#dfe9e3';

  var METRICS = {
    score:    { label: 'Health score',    icon: 'fa-leaf',  scale: GREEN, value: function (r) { return r.score; }, fmt: function (v) { return v + '/100'; } },
    reports:  { label: 'Problem reports', icon: 'fa-flag',  scale: AMBER, value: function (r) { return r.reports; }, fmt: function (v) { return v.toLocaleString(); } },
    cleanups: { label: 'Clean-ups',       icon: 'fa-broom', scale: GREEN, value: function (r) { return r.cleanups; }, fmt: function (v) { return v.toLocaleString(); } },
    trees:    { label: 'Trees planted',   icon: 'fa-tree',  scale: GREEN, value: function (r) { return Math.round(r.trees * 100); }, fmt: function (v) { return v.toLocaleString(); } }
  };
  var metric = 'score';
  var selected = null;

  function fa(n) { return '<i class="fa-solid ' + n + '" aria-hidden="true"></i>'; }
  function el(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  /* ---------- Draw the provinces once ---------- */
  svg.setAttribute('viewBox', '0 0 ' + G.width + ' ' + G.height);
  var groups = {};
  G.provinces.forEach(function (p) {
    var g = el('g', { 'class': 'zp', tabindex: '0', role: 'button', 'data-name': p.name });
    g.appendChild(el('path', { d: G.pathOf(p) }));
    var c = G.project(p.city);
    g.appendChild(el('circle', { 'class': 'zp-city', cx: c[0].toFixed(1), cy: c[1].toFixed(1), r: 4 }));
    var l = G.project(p.label);
    var name = el('text', { x: l[0].toFixed(1), y: l[1].toFixed(1), 'text-anchor': 'middle' });
    name.textContent = p.name;
    var val = el('text', { 'class': 'zp-val', x: l[0].toFixed(1), y: (l[1] + 15).toFixed(1), 'text-anchor': 'middle' });
    g.appendChild(name);
    g.appendChild(val);
    svg.appendChild(g);
    groups[p.name] = { g: g, path: g.querySelector('path'), name: name, val: val };
  });

  /* ---------- Colours + legend ---------- */
  function paint() {
    var m = METRICS[metric];
    var vals = rows.map(m.value);
    var max = Math.max.apply(null, vals);
    var min = Math.min.apply(null, vals.filter(function (v) { return v > 0; }).concat([max]));
    Object.keys(groups).forEach(function (n) {
      var r = byName[n], v = r ? m.value(r) : 0, gr = groups[n];
      // spread the colours from the lowest to the highest province, so differences are easy to see
      var t = max > min ? (v - min) / (max - min) : 1;
      var step = max > 0 && v > 0 ? Math.min(4, Math.floor(t * 5)) : -1;
      var fill = step < 0 ? NONE : m.scale[step];
      var dark = step >= 3;
      gr.path.setAttribute('fill', fill);
      [gr.name, gr.val].forEach(function (t) {
        t.setAttribute('fill', dark ? '#fff' : '#1b4332');
        t.setAttribute('stroke', dark ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.85)');
      });
      gr.val.textContent = m.fmt(v);
      gr.g.setAttribute('aria-label', n + ' Province: ' + m.label.toLowerCase() + ' ' + m.fmt(v) + '. Press Enter for details.');
    });
    legend.innerHTML =
      '<span class="zl-scale">' + fa(m.icon) + ' ' + m.label + ': low <i>' +
        m.scale.map(function (c) { return '<span style="background:' + c + '"></span>'; }).join('') +
      '</i> high' + (max > 0 ? ' (' + m.fmt(min) + ' to ' + m.fmt(max) + ')' : '') + '</span>' +
      '<span class="zl-none">No data yet</span>';
  }

  /* ---------- Details panel ---------- */
  function emptyPanel() {
    var hasData = rows.some(function (r) { return r.score > 0 || r.reports > 0 || r.cleanups > 0 || r.trees > 0; });
    panel.innerHTML =
      '<div class="zm-empty"><span class="zm-empty-ico">' + fa('fa-hand-pointer') + '</span>' +
      '<strong>Choose a province</strong>' +
      (hasData ? 'Hover over or tap any province on the map to see its figures.'
               : 'All figures are 0 for now. They appear here once the admin adds them.') + '</div>';
  }

  function showPanel(name) {
    var r = byName[name], p = G.find(name);
    if (!r || !p) { emptyPanel(); return; }
    var item = function (key, icon, label, value, warn) {
      return '<li class="' + (warn ? 'zm-warn ' : '') + (key === metric ? 'is-metric' : '') + '">' + fa(icon) +
        '<span>' + label + '</span><b>' + value + '</b></li>';
    };
    panel.innerHTML =
      '<div class="zm-title"><div><h3>' + E.escapeHTML(name) + '</h3><small>' + fa('fa-location-dot') + ' Capital: ' + E.escapeHTML(r.capital) + '</small></div>' +
        '<div class="zm-ring" style="--p:' + r.score + '" aria-label="Health score ' + r.score + ' out of 100"><span>' + r.score + '<small>/100</small></span></div></div>' +
      '<ul class="zm-stats">' +
        item('reports', 'fa-flag', 'Problem reports', r.reports.toLocaleString(), true) +
        item('cleanups', 'fa-broom', 'Clean-up events', r.cleanups.toLocaleString()) +
        item('trees', 'fa-tree', 'Trees planted', Math.round(r.trees * 100).toLocaleString()) +
        item('recycling', 'fa-recycle', 'Households recycling', r.recycling + '%') +
      '</ul>' +
      '<p class="zm-note">Health score = recycling, clean-ups, trees and few reports, compared with the best province.</p>' +
      '<div class="zm-actions"><a class="btn btn-green" href="report.html?province=' + encodeURIComponent(name) + '">' +
        fa('fa-bullhorn') + ' Report a problem in ' + E.escapeHTML(name) + '</a></div>';
  }

  // dropdown under the map: easier than tapping small provinces on a phone
  var pick = document.getElementById('zmapPick');
  if (pick) {
    G.provinces.forEach(function (p) {
      var o = document.createElement('option');
      o.value = o.textContent = p.name;
      pick.appendChild(o);
    });
    pick.addEventListener('change', function () {
      if (pick.value !== (selected || '')) select(pick.value || selected);
    });
  }

  function select(name) {
    selected = selected === name ? null : name;
    if (pick) pick.value = selected || '';
    Object.keys(groups).forEach(function (n) { groups[n].g.classList.toggle('is-selected', n === selected); });
    if (selected) {
      groups[selected].g.parentNode.appendChild(groups[selected].g); // bring to front so the border shows fully
      showPanel(selected);
    } else {
      emptyPanel();
    }
  }

  /* ---------- Events ---------- */
  svg.addEventListener('mouseover', function (e) {
    var g = e.target.closest('.zp');
    if (g) showPanel(g.dataset.name);
  });
  svg.addEventListener('mouseleave', function () { if (selected) showPanel(selected); else emptyPanel(); });
  svg.addEventListener('click', function (e) {
    var g = e.target.closest('.zp');
    if (g) select(g.dataset.name);
  });
  svg.addEventListener('focusin', function (e) {
    var g = e.target.closest('.zp');
    if (g) showPanel(g.dataset.name);
  });
  svg.addEventListener('keydown', function (e) {
    var g = e.target.closest('.zp');
    if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(g.dataset.name); g.focus(); }
  });

  document.querySelectorAll('#zambiaMap [data-metric]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      metric = btn.dataset.metric;
      document.querySelectorAll('#zambiaMap [data-metric]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      paint();
      if (selected) showPanel(selected);
    });
  });

  paint();
  emptyPanel();
});
