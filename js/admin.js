/**
 * Admin Panel (demo).
 * - Simple sign in (demo password, remembered until the browser tab is closed)
 * - Enter province figures and site totals: saved under 'ecolink-admin' and read by data.js on every page
 * - Review submitted reports on a map, set their status, delete them
 * A real version would check the password and save everything on a server (PHP + MySQL).
 * Needs data.js, main.js, Leaflet and eco-leaflet.js.
 */
document.addEventListener('DOMContentLoaded', function () {
  var E = window.EcoLink, D = window.EcoLinkData;
  var $ = function (id) { return document.getElementById(id); };
  var DEMO_PASSWORD = 'admin123';
  var AUTH_KEY = 'ecolink-admin-auth';
  var STATUSES = ['New', 'In progress', 'Resolved'];
  var SEVERITIES = ['Low', 'Medium', 'High'];
  var CAT_ICONS = {
    'Illegal Dumping': 'fa-dumpster', 'Plastic Pollution': 'fa-bottle-water', 'Blocked Drainage': 'fa-water',
    'Water Pollution': 'fa-droplet', 'Deforestation': 'fa-tree', 'Air Pollution': 'fa-smog',
    'Land Degradation': 'fa-mountain', 'Other': 'fa-ellipsis'
  };

  // Realistic example figures for the presentation (trees = number of trees)
  var DEMO = {
    provinces: {
      'Central':       { demoReports: 18, recycling: 22, cleanups: 9,  trees: 3200 },
      'Copperbelt':    { demoReports: 31, recycling: 35, cleanups: 14, trees: 4100 },
      'Eastern':       { demoReports: 12, recycling: 18, cleanups: 7,  trees: 5500 },
      'Luapula':       { demoReports: 9,  recycling: 12, cleanups: 5,  trees: 3800 },
      'Lusaka':        { demoReports: 46, recycling: 41, cleanups: 21, trees: 2900 },
      'Muchinga':      { demoReports: 6,  recycling: 10, cleanups: 4,  trees: 4700 },
      'Northern':      { demoReports: 10, recycling: 14, cleanups: 6,  trees: 4400 },
      'North-Western': { demoReports: 11, recycling: 16, cleanups: 8,  trees: 5100 },
      'Southern':      { demoReports: 20, recycling: 27, cleanups: 11, trees: 3600 },
      'Western':       { demoReports: 8,  recycling: 9,  cleanups: 3,  trees: 2500 }
    },
    totals: { people: 1250, waste: 8400, trees: 40000, activities: 88 }
  };

  function fa(n) { return '<i class="fa-solid ' + n + '" aria-hidden="true"></i>'; }
  function esc(s) { return E.escapeHTML(s); }

  /* =========================================================
     SIGN IN
     ========================================================= */
  var loginBox = $('admLogin'), panel = $('admPanel');
  var signedIn = false;
  try { signedIn = sessionStorage.getItem(AUTH_KEY) === '1'; } catch (e) { /* storage blocked */ }

  function showPanel() {
    loginBox.hidden = true;
    panel.hidden = false;
    startDashboard();
  }

  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('loginError');
    if ($('admPass').value === DEMO_PASSWORD) {
      try { sessionStorage.setItem(AUTH_KEY, '1'); } catch (x) { /* ignore */ }
      err.hidden = true;
      showPanel();
      E.toast('Signed in as admin.');
    } else {
      err.hidden = false;
      err.textContent = 'Wrong password. Please try again.';
      $('admPass').select();
    }
  });

  $('logout').addEventListener('click', function () {
    try { sessionStorage.removeItem(AUTH_KEY); } catch (x) { /* ignore */ }
    panel.hidden = true;
    loginBox.hidden = false;
    $('admPass').value = '';
    $('admPass').focus();
  });

  /* =========================================================
     DASHBOARD
     ========================================================= */
  var started = false;
  function startDashboard() {
    if (started) { if (map) map.invalidateSize(); return; }
    started = true;
    buildFigures();
    fillFigures(currentFigures());
    showUpdated();
    setupMap();
    renderReports();
  }

  /* ---------- Province figures ---------- */
  var FIELDS = [
    { key: 'demoReports', label: 'Problem reports', max: 100000 },
    { key: 'recycling', label: 'Recycling (%)', max: 100 },
    { key: 'cleanups', label: 'Clean-ups', max: 100000 },
    { key: 'trees', label: 'Trees planted', max: 10000000 }
  ];
  var form = $('figuresForm');

  function buildFigures() {
    $('figuresBody').innerHTML = D.provinces.map(function (p) {
      return '<tr><th scope="row">' + esc(p.name) + '<small>' + esc(p.capital) + '</small></th>' +
        FIELDS.map(function (f) {
          // data-label is shown above the box on phones, where the table turns into cards
          return '<td data-label="' + f.label + '"><input type="number" min="0" max="' + f.max + '" step="1" inputmode="numeric" ' +
            'data-prov="' + esc(p.name) + '" data-key="' + f.key + '" aria-label="' + esc(p.name) + ': ' + f.label + '"></td>';
        }).join('') + '</tr>';
    }).join('');
  }

  // Figures as the admin sees them (trees as a real number, not hundreds)
  function currentFigures() {
    var out = { provinces: {}, totals: {} };
    D.provinces.forEach(function (p) {
      out.provinces[p.name] = { demoReports: p.demoReports, recycling: p.recycling, cleanups: p.cleanups, trees: Math.round(p.trees * 100) };
    });
    Object.keys(D.totals).forEach(function (k) { out.totals[k] = D.totals[k]; });
    return out;
  }

  function fillFigures(fig) {
    form.querySelectorAll('input[data-prov]').forEach(function (inp) {
      var o = fig.provinces[inp.dataset.prov];
      inp.value = o ? o[inp.dataset.key] : 0;
    });
    Object.keys(fig.totals).forEach(function (k) {
      var inp = form.elements['t-' + k];
      if (inp) inp.value = fig.totals[k];
    });
  }

  function readFigures() {
    var out = { provinces: {}, totals: {} }, bad = null;
    form.querySelectorAll('input[data-prov]').forEach(function (inp) {
      var v = inp.value.trim() === '' ? 0 : Math.round(+inp.value);
      if (!isFinite(v) || v < 0 || v > +inp.max) { bad = bad || inp; v = 0; }
      var p = out.provinces[inp.dataset.prov] = out.provinces[inp.dataset.prov] || {};
      p[inp.dataset.key] = v;
    });
    Object.keys(D.totals).forEach(function (k) {
      var inp = form.elements['t-' + k];
      var v = inp.value.trim() === '' ? 0 : Math.round(+inp.value);
      if (!isFinite(v) || v < 0) { bad = bad || inp; v = 0; }
      out.totals[k] = v;
    });
    return { figures: out, bad: bad };
  }

  // Save in the format data.js reads (trees stored in hundreds, like the rest of the site)
  function publish(fig) {
    var store = { provinces: {}, totals: fig.totals, updated: new Date().toISOString() };
    Object.keys(fig.provinces).forEach(function (name) {
      var o = fig.provinces[name];
      store.provinces[name] = { demoReports: o.demoReports, recycling: o.recycling, cleanups: o.cleanups, trees: o.trees / 100 };
    });
    E.save(E.KEYS.admin, store);
    showUpdated();
  }

  function showUpdated() {
    var s = E.load(E.KEYS.admin, null);
    $('admUpdated').innerHTML = s && s.updated
      ? fa('fa-clock') + ' Figures last published ' + esc(new Date(s.updated).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))
      : fa('fa-circle-info') + ' Figures have not been entered yet, so the site shows 0 everywhere.';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var r = readFigures();
    if (r.bad) {
      E.toast('Please check the highlighted number' + (r.bad.dataset.key === 'recycling' ? ' (recycling is a % from 0 to 100).' : '.'), 'error');
      r.bad.focus();
      r.bad.classList.add('is-bad');
      setTimeout(function () { r.bad.classList.remove('is-bad'); }, 2500);
      return;
    }
    publish(r.figures);
    E.toast('Saved. The home page and Impact page now show these figures.');
  });

  $('loadDemo').addEventListener('click', function () {
    fillFigures(DEMO);
    publish(DEMO);
    E.toast('Demo figures loaded and published.');
  });

  $('resetZero').addEventListener('click', function () {
    if (!window.confirm('Set every figure back to 0?')) return;
    try { localStorage.removeItem(E.KEYS.admin); } catch (x) { /* ignore */ }
    var zero = { provinces: {}, totals: { people: 0, waste: 0, trees: 0, activities: 0 } };
    D.provinces.forEach(function (p) { zero.provinces[p.name] = { demoReports: 0, recycling: 0, cleanups: 0, trees: 0 }; });
    fillFigures(zero);
    showUpdated();
    E.toast('All figures reset to 0.', 'info');
  });

  /* ---------- Reports ---------- */
  var map = null, layer = null, markers = {};
  var list = $('admList'), filter = $('statusFilter');

  function getReports() { return E.load(E.KEYS.reports, []); }
  function idOf(r, i) { return r.id || r.submitted || String(i); }
  function statusOf(r) { return STATUSES.indexOf(r.status) !== -1 ? r.status : 'New'; }
  function sevOf(r) { return SEVERITIES.indexOf(r.severity) !== -1 ? r.severity : 'Low'; }
  function coords(r) {
    var lat = parseFloat(r.lat), lng = parseFloat(r.lng);
    return isFinite(lat) && isFinite(lng) ? [lat, lng] : null;
  }
  function photoOf(r) { return r.photo && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(r.photo) ? r.photo : ''; }

  function setupMap() {
    map = window.EcoMap ? window.EcoMap.create($('admMap'), $('admMapOffline')) : null;
    if (map) layer = L.layerGroup().addTo(map);
  }

  function popupHTML(r) {
    var ph = photoOf(r);
    return '<div class="adm-pop">' + (ph ? '<img src="' + ph + '" alt="Report photo">' : '') +
      '<strong>' + fa(CAT_ICONS[r.category] || 'fa-flag') + ' ' + esc(r.category) + '</strong>' +
      '<span class="sev-tag sev-' + sevOf(r) + '">' + sevOf(r) + '</span>' +
      '<p>' + esc(r.location) + (r.province ? ', ' + esc(r.province) : '') + '<br>' + esc(E.formatDate(r.date)) + '</p></div>';
  }

  function renderReports() {
    var reports = getReports();
    var rows = reports.map(function (r, i) { return { r: r, id: idOf(r, i) }; }).reverse();

    // summary cards
    $('sumReports').textContent = reports.length;
    $('sumNew').textContent = reports.filter(function (r) { return statusOf(r) === 'New'; }).length;
    $('sumPinned').textContent = reports.filter(coords).length;
    $('sumResolved').textContent = reports.filter(function (r) { return statusOf(r) === 'Resolved'; }).length;

    var want = filter.value;
    var shown = rows.filter(function (x) { return !want || statusOf(x.r) === want; });

    // map pins
    markers = {};
    if (layer) {
      layer.clearLayers();
      var pts = [];
      shown.forEach(function (x) {
        var c = coords(x.r);
        if (!c) return;
        markers[x.id] = L.marker(c, { icon: window.EcoMap.pin(sevOf(x.r)), title: x.r.category }).bindPopup(popupHTML(x.r)).addTo(layer);
        pts.push(c);
      });
      if (pts.length === 1) map.setView(pts[0], 11);
      else if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 12 });
      else map.fitBounds(window.EcoMap.bounds);
    }

    if (!reports.length) {
      list.innerHTML = '<div class="empty-state"><span aria-hidden="true">' + fa('fa-inbox') + '</span><strong>No reports yet</strong>' +
        '<p>Reports sent from the <a href="report.html">Report page</a> appear here.</p></div>';
      return;
    }
    if (!shown.length) {
      list.innerHTML = '<div class="empty-state"><span aria-hidden="true">' + fa('fa-filter') + '</span><strong>No ' + esc(want.toLowerCase()) + ' reports</strong></div>';
      return;
    }
    list.innerHTML = shown.map(function (x) {
      var r = x.r, st = statusOf(r), sev = sevOf(r), ph = photoOf(r), c = coords(r);
      return '<article class="adm-rep st-' + st.replace(' ', '-') + '" data-id="' + esc(x.id) + '">' +
        (ph ? '<img class="adm-rep-img" src="' + ph + '" alt="" loading="lazy">' : '<span class="adm-rep-ico">' + fa(CAT_ICONS[r.category] || 'fa-flag') + '</span>') +
        '<div class="adm-rep-body">' +
          '<div class="adm-rep-top"><h3>' + esc(r.category) + '</h3><span class="sev-tag sev-' + sev + '">' + sev + '</span></div>' +
          '<p class="adm-rep-meta">' + fa('fa-location-dot') + ' ' + esc(r.location) + (r.province ? ', ' + esc(r.province) : '') +
            ' &middot; ' + fa('fa-calendar-day') + ' ' + esc(E.formatDate(r.date)) + '</p>' +
          '<p class="adm-rep-desc">' + esc(r.description) + '</p>' +
          '<div class="adm-rep-actions">' +
            '<label><span class="visually-hidden">Status</span><select class="adm-status" data-id="' + esc(x.id) + '">' +
              STATUSES.map(function (s) { return '<option' + (s === st ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
            '</select></label>' +
            (c ? '<button type="button" class="btn-link adm-locate" data-id="' + esc(x.id) + '">' + fa('fa-map-pin') + ' Show on map</button>'
               : '<span class="adm-nopin">' + fa('fa-map-pin') + ' No map pin</span>') +
            '<button type="button" class="adm-del" data-id="' + esc(x.id) + '" aria-label="Delete this report">' + fa('fa-trash-can') + '</button>' +
          '</div>' +
        '</div></article>';
    }).join('');
  }

  function updateReport(id, fn) {
    var reports = getReports();
    reports = fn(reports.map(function (r, i) { return { r: r, id: idOf(r, i) }; }), id);
    E.save(E.KEYS.reports, reports);
    renderReports();
  }

  list.addEventListener('change', function (e) {
    var sel = e.target.closest('.adm-status');
    if (!sel) return;
    updateReport(sel.dataset.id, function (rows, id) {
      return rows.map(function (x) { if (x.id === id) x.r.status = sel.value; return x.r; });
    });
    E.toast('Status changed to "' + sel.value + '".');
  });

  list.addEventListener('click', function (e) {
    var loc = e.target.closest('.adm-locate');
    if (loc && map && markers[loc.dataset.id]) {
      var m = markers[loc.dataset.id];
      map.setView(m.getLatLng(), 14);
      m.openPopup();
      $('admMap').scrollIntoView({ behavior: E.reducedMotion ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    var del = e.target.closest('.adm-del');
    if (del && window.confirm('Delete this report? This cannot be undone.')) {
      updateReport(del.dataset.id, function (rows, id) {
        return rows.filter(function (x) { return x.id !== id; }).map(function (x) { return x.r; });
      });
      E.toast('Report deleted.', 'info');
    }
  });

  filter.addEventListener('change', renderReports);

  // a report sent in another tab appears straight away
  window.addEventListener('storage', function (e) {
    if (started && e.key === E.KEYS.reports) renderReports();
  });

  if (signedIn) showPanel(); else $('admPass').focus({ preventScroll: true });
});
