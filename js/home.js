/**
 * Home page: province board and eco tip of the day.
 * Needs data.js and main.js (window.EcoLinkData, window.EcoLink) loaded first.
 */
document.addEventListener('DOMContentLoaded', function () {
  var E = window.EcoLink;
  var D = window.EcoLinkData;
  if (!E || !D) return;

  // Font Awesome icon tag
  function icon(name) { return '<i class="fa-solid ' + name + '" aria-hidden="true"></i>'; }

  /* ======================================================
     PROVINCE BOARD (hero): top 3 by health score or fewest reports
     ====================================================== */
  var board = document.getElementById('boardList');
  var provinces = E.provinceHealth();
  if (board && provinces.length) {
    var boardView = 'score';
    var boardViews = {
      score: {
        sub: 'Top 3 provinces by health score (out of 100)',
        sort: function (a, b) { return b.score - a.score || a.reports - b.reports; },
        value: function (r) { return r.score; },
        max: function () { return 100; },
        meta: function (r) { return r.reports + ' reports'; },
        unit: ''
      },
      reports: {
        sub: 'Top 3 provinces with the fewest problem reports',
        sort: function (a, b) { return a.reports - b.reports || b.score - a.score; },
        value: function (r) { return r.reports; },
        max: function (top) { return Math.max(10, top[top.length - 1].reports * 1.25); },
        meta: function (r) { return 'score ' + r.score; },
        unit: ''
      }
    };

    var renderBoard = function () {
      var v = boardViews[boardView];
      var top = provinces.slice().sort(v.sort).slice(0, 3);
      var max = v.max(top);
      // no figures entered yet: no crown / highlight
      var hasData = provinces.some(function (r) { return r.score > 0 || r.reports > 0; });
      document.getElementById('boardSub').textContent = v.sub;
      board.innerHTML = top.map(function (r, i) {
        var pct = Math.max(4, (v.value(r) / max) * 100);
        var first = i === 0 && hasData;
        return '' +
          '<li class="board-row' + (first ? ' is-first' : '') + '" aria-label="Rank ' + (i + 1) + ': ' + E.escapeHTML(r.name) +
            ', health score ' + r.score + ', ' + r.reports + ' reports">' +
            '<span class="board-rank r' + (i + 1) + '">' + (first ? icon('fa-crown') : i + 1) + '</span>' +
            '<span class="board-name"><strong>' + E.escapeHTML(r.name) + '</strong><small>' + v.meta(r) + '</small></span>' +
            '<span class="board-track"><span class="board-bar" style="width:' + pct.toFixed(1) + '%;animation-delay:' + (150 + i * 90) + 'ms"></span></span>' +
            '<span class="board-val">' + v.value(r) + '</span>' +
          '</li>';
      }).join('');
      // bars have their final width immediately; CSS (.board-bar animation) grows them in
    };

    document.querySelectorAll('[data-board]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.dataset.board === boardView) return;
        boardView = btn.dataset.board;
        document.querySelectorAll('[data-board]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        renderBoard();
      });
    });
    renderBoard();
  }

  /* ======================================================
     ECO TIP OF THE DAY
     ====================================================== */
  var tipBox = document.getElementById('ecoTip');
  if (tipBox && D.tips.length) {
    var now = new Date();
    var dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    var tipIndex = dayOfYear % D.tips.length;
    var showEcoTip = function () {
      var t = D.tips[tipIndex];
      document.getElementById('tipIcon').innerHTML = icon(t.icon);
      document.getElementById('tipTitle').textContent = t.title;
      document.getElementById('tipText').textContent = t.text;
      document.getElementById('tipCount').textContent = 'Tip ' + (tipIndex + 1) + ' of ' + D.tips.length;
    };
    document.getElementById('nextTip').addEventListener('click', function () {
      tipIndex = (tipIndex + 1) % D.tips.length;
      showEcoTip();
    });
    showEcoTip();
  }
});
