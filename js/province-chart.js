/**
 * Environmental Health Index by Province (Impact Dashboard).
 * Ranks Zambia's 10 provinces by a health score or by fewest reports,
 * with a podium, animated bar chart, tooltips, insights and a data table.
 * Needs data.js and main.js (window.EcoLinkData, window.EcoLink).
 */
document.addEventListener('DOMContentLoaded', function () {
  var E = window.EcoLink;
  var D = window.EcoLinkData;
  var root = document.getElementById('provinceHealth');
  if (!root || !E || !D) return;

  /* ---------- Data + score ---------- */
  // scores come from the shared helper in main.js (includes the visitor's own reports)
  var rows = E.provinceHealth();
  if (!rows.length) return;
  var max = { reports: rows.maxReports };

  // fixed rank by score (used in the table)
  rows.slice().sort(function (a, b) { return b.score - a.score; }).forEach(function (r, i) { r.scoreRank = i + 1; });

  var VIEWS = {
    score: {
      title: 'All provinces ranked by health score',
      unit: 'Score out of 100',
      value: function (r) { return r.score; },
      sort: function (a, b) { return b.score - a.score || a.reports - b.reports; },
      axisMax: 100,
      fmt: function (v) { return v; },
      podiumLabel: 'Health score'
    },
    reports: {
      title: 'All provinces ranked by fewest problem reports',
      unit: 'Number of reports (fewer is better)',
      value: function (r) { return r.reports; },
      sort: function (a, b) { return a.reports - b.reports || b.score - a.score; },
      axisMax: Math.max(20, Math.ceil(max.reports / 20) * 20),
      fmt: function (v) { return v; },
      podiumLabel: 'Reports'
    }
  };

  var chart = document.getElementById('ehiChart');
  var axis = document.getElementById('ehiAxis');
  var tip = document.getElementById('ehiTip');
  var podium = document.getElementById('podium');
  var current = 'score';
  var visible = false;

  function esc(s) { return E.escapeHTML(s); }
  function icon(name, extra) { return '<i class="fa-solid ' + name + (extra ? ' ' + extra : '') + '" aria-hidden="true"></i>'; }

  /* ---------- Podium (top 3) ---------- */
  function renderPodium(sorted, view) {
    var medals = [
      { cls: 'gold', label: '1st', icon: 'fa-trophy' },
      { cls: 'silver', label: '2nd', icon: 'fa-medal' },
      { cls: 'bronze', label: '3rd', icon: 'fa-medal' }
    ];
    var order = [1, 0, 2]; // silver, gold, bronze (gold in the middle)
    podium.innerHTML = order.map(function (i) {
      var r = sorted[i], m = medals[i];
      var v = view.value(r);
      var ring = current === 'score'
        ? '<div class="pod-ring" style="--p:' + r.score + '"><span>' + r.score + '</span></div>'
        : '<div class="pod-ring pod-ring-reports"><span>' + r.reports + '</span></div>';
      return '' +
        '<article class="pod pod-' + m.cls + '" aria-label="' + m.label + ' place: ' + esc(r.name) + ', ' + view.podiumLabel.toLowerCase() + ' ' + v + '">' +
          '<span class="pod-medal">' + icon(m.icon) + ' ' + m.label + '</span>' +
          ring +
          '<h4>' + esc(r.name) + '</h4>' +
          '<p>' + view.podiumLabel + ': <strong>' + v + '</strong></p>' +
          '<span class="pod-step" aria-hidden="true">' + (i + 1) + '</span>' +
        '</article>';
    }).join('');
  }

  /* ---------- Axis ---------- */
  function renderAxis(view) {
    var ticks = [0, 0.25, 0.5, 0.75, 1].map(function (t) { return Math.round(view.axisMax * t); });
    axis.innerHTML = ticks.map(function (t) { return '<span>' + t + '</span>'; }).join('');
  }

  /* ---------- Bars ---------- */
  function renderChart() {
    var view = VIEWS[current];
    var sorted = rows.slice().sort(view.sort);
    document.getElementById('ehiChartTitle').textContent = view.title;
    document.getElementById('ehiUnit').textContent = view.unit;

    chart.innerHTML = sorted.map(function (r, i) {
      var v = view.value(r);
      var pct = Math.max(1.5, (v / view.axisMax) * 100);
      var badge = i === 0 ? ' <span class="ehi-badge">' + icon('fa-crown') + (current === 'score' ? ' Top' : ' Fewest') + '</span>' : '';
      return '' +
        '<li class="ehi-row' + (i < 3 ? ' is-top' : '') + '" tabindex="0" data-name="' + esc(r.name) + '"' +
          ' aria-label="Rank ' + (i + 1) + ', ' + esc(r.name) + ' Province: health score ' + r.score + ', ' + r.reports + ' reports">' +
          '<span class="ehi-rank">' + (i + 1) + '</span>' +
          '<span class="ehi-name"><strong>' + esc(r.name) + '</strong>' + badge + '<small>' + esc(r.capital) + ' · ' +
            (current === 'score' ? r.reports + ' reports' : 'score ' + r.score) + '</small></span>' +
          '<span class="ehi-track">' +
            '<span class="ehi-bar" data-w="' + pct.toFixed(1) + '"><span class="ehi-val">' + view.fmt(v) + '</span></span>' +
          '</span>' +
        '</li>';
    }).join('');

    renderAxis(view);
    renderPodium(sorted, view);
    if (visible) grow();
  }

  function grow() {
    var bars = chart.querySelectorAll('.ehi-bar');
    var go = function () { bars.forEach(function (b, i) { b.style.transitionDelay = (E.reducedMotion ? 0 : i * 60) + 'ms'; b.style.width = b.dataset.w + '%'; }); };
    if (E.reducedMotion) go(); else requestAnimationFrame(function () { requestAnimationFrame(go); });
  }

  /* ---------- Insights ---------- */
  function renderInsights() {
    // no figures entered yet: don't name a "top" province
    var hasData = rows.some(function (r) { return r.score > 0 || r.reports > 0; });
    if (!hasData) {
      document.getElementById('ehiInsights').innerHTML =
        '<div class="insight insight-neutral"><span class="insight-ico">' + icon('fa-circle-info') + '</span>' +
        '<div><span class="insight-label">No data yet</span><strong>0 / 100</strong><small>Province figures will appear once the admin adds them.</small></div></div>';
      return;
    }
    var byScore = rows.slice().sort(function (a, b) { return b.score - a.score; });
    var byReports = rows.slice().sort(function (a, b) { return a.reports - b.reports; });
    var top = byScore[0], low = byScore[byScore.length - 1], fewest = byReports[0], most = byReports[byReports.length - 1];
    var avg = Math.round(rows.reduce(function (s, r) { return s + r.score; }, 0) / rows.length);
    var cards = [
      { cls: 'good', ico: 'fa-trophy', label: 'Top performer', value: top.name, sub: 'Health score ' + top.score + '/100 · recycling ' + top.recycling + '%' },
      { cls: 'good', ico: 'fa-shield-heart', label: 'Fewest reports', value: fewest.name, sub: 'Only ' + fewest.reports + ' problem reports' },
      { cls: 'neutral', ico: 'fa-scale-balanced', label: 'National average', value: avg + '/100', sub: rows.filter(function (r) { return r.score >= avg; }).length + ' of 10 provinces at or above average' },
      { cls: 'warn', ico: 'fa-triangle-exclamation', label: 'Needs attention', value: low.name, sub: 'Lowest score (' + low.score + '). ' + most.name + ' has the most reports (' + most.reports + ')' }
    ];
    document.getElementById('ehiInsights').innerHTML = cards.map(function (c) {
      return '<div class="insight insight-' + c.cls + '">' +
        '<span class="insight-ico">' + icon(c.ico) + '</span>' +
        '<div><span class="insight-label">' + c.label + '</span><strong>' + esc(c.value) + '</strong><small>' + esc(c.sub) + '</small></div>' +
      '</div>';
    }).join('');
  }

  /* ---------- Table ---------- */
  function renderTable() {
    document.getElementById('ehiTableBody').innerHTML = rows.slice().sort(function (a, b) { return a.scoreRank - b.scoreRank; }).map(function (r) {
      return '<tr><td>' + r.scoreRank + '</td><th scope="row">' + esc(r.name) + '</th><td><strong>' + r.score + '</strong></td>' +
        '<td>' + r.recycling + '%</td><td>' + r.cleanups + '</td><td>' + (r.trees * 100).toLocaleString() + '</td><td>' + r.reports + '</td></tr>';
    }).join('');
  }

  /* ---------- Tooltip ---------- */
  var wrap = chart.parentElement;
  function meter(label, ico, value, part, maxPart) {
    return '<div class="tip-row"><span>' + icon(ico) + ' ' + label + '</span><b>' + value + '</b>' +
      '<span class="tip-meter"><span style="width:' + Math.round((part / maxPart) * 100) + '%"></span></span></div>';
  }
  function showTip(row) {
    var r = rows.filter(function (x) { return x.name === row.dataset.name; })[0];
    if (!r) return;
    tip.innerHTML =
      '<div class="tip-head"><strong>' + esc(r.name) + ' Province</strong><span class="tip-score">' + r.score + '<small>/100</small></span></div>' +
      meter('Recycling', 'fa-recycle', r.recycling + '%', r.parts.recycling, 35) +
      meter('Clean-ups', 'fa-broom', r.cleanups, r.parts.cleanups, 25) +
      meter('Trees planted', 'fa-tree', (r.trees * 100).toLocaleString(), r.parts.trees, 20) +
      meter('Problem reports', 'fa-flag', r.reports, r.parts.reports, 20);
    tip.hidden = false;
    var wr = wrap.getBoundingClientRect(), rr = row.getBoundingClientRect();
    var top = rr.bottom - wr.top + 6;
    if (top + tip.offsetHeight > wrap.offsetHeight + 40) top = rr.top - wr.top - tip.offsetHeight - 6;
    var left = Math.min(Math.max(0, rr.left - wr.left + 140), wr.width - tip.offsetWidth);
    tip.style.top = top + 'px';
    tip.style.left = Math.max(0, left) + 'px';
    chart.querySelectorAll('.ehi-row').forEach(function (x) { x.classList.toggle('is-dim', x !== row); });
  }
  function hideTip() {
    tip.hidden = true;
    chart.querySelectorAll('.ehi-row').forEach(function (x) { x.classList.remove('is-dim'); });
  }
  chart.addEventListener('mouseover', function (e) { var r = e.target.closest('.ehi-row'); if (r) showTip(r); });
  chart.addEventListener('focusin', function (e) { var r = e.target.closest('.ehi-row'); if (r) showTip(r); });
  chart.addEventListener('mouseleave', hideTip);
  chart.addEventListener('focusout', hideTip);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });

  /* ---------- View toggle ---------- */
  root.querySelectorAll('[data-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.dataset.view === current) return;
      current = btn.dataset.view;
      root.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      hideTip();
      renderChart();
    });
  });

  /* ---------- Start: animate when scrolled into view ---------- */
  renderChart();
  renderInsights();
  renderTable();
  if ('IntersectionObserver' in window && !E.reducedMotion) {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { visible = true; grow(); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(chart);
  } else {
    visible = true; grow();
  }
});
