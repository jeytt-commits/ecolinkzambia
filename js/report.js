/**
 * Report an Environmental Problem page.
 * - Validates and saves reports in this browser (localStorage) until a backend exists
 * - Photo preview (a small copy is stored), drag & drop, character counter
 * - "Use my location" (browser geolocation)
 * - Search, filter, delete and export your reports as CSV
 * Needs main.js (window.EcoLink) to be loaded first.
 */
document.addEventListener('DOMContentLoaded', function () {
  var E = window.EcoLink;
  var form = document.getElementById('reportForm');
  if (!form) return;

  var alertBox = document.getElementById('reportAlert');
  var list = document.getElementById('reportList');
  var search = document.getElementById('reportSearch');
  var filter = document.getElementById('reportFilter');
  var hideTimer;
  var photoData = null; // small JPEG data URL of the chosen photo

  /* ---------- Form helpers ---------- */
  var today = new Date();
  var isoToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  form.date.max = isoToday;
  if (!form.date.value) form.date.value = isoToday;

  // Pre-select a province from the link, e.g. report.html?province=Muchinga
  var wanted = new URLSearchParams(window.location.search).get('province');
  if (wanted && Array.prototype.some.call(form.province.options, function (o) { return o.value === wanted; })) {
    form.province.value = wanted;
  }

  function showAlert(type, text) {
    clearTimeout(hideTimer);
    alertBox.className = 'alert alert-' + type + ' show';
    alertBox.textContent = text;
    if (type === 'success') hideTimer = setTimeout(function () { alertBox.classList.remove('show'); }, 4000);
  }

  // Character counter
  var counter = document.getElementById('descCount');
  function updateCount() {
    var n = form.description.value.length;
    counter.textContent = n + ' / ' + form.description.maxLength;
    counter.classList.toggle('near-limit', n > form.description.maxLength * 0.9);
  }
  form.description.addEventListener('input', updateCount);

  function fa(name) { return '<i class="fa-solid ' + name + '" aria-hidden="true"></i>'; }
  var CAT_ICONS = {
    'Illegal Dumping': 'fa-dumpster', 'Plastic Pollution': 'fa-bottle-water', 'Blocked Drainage': 'fa-water',
    'Water Pollution': 'fa-droplet', 'Deforestation': 'fa-tree', 'Air Pollution': 'fa-smog',
    'Land Degradation': 'fa-mountain', 'Other': 'fa-ellipsis'
  };

  /* ---------- Use my location ---------- */
  var locBtn = document.getElementById('useLocation');
  var LOC_LABEL = fa('fa-location-crosshairs') + ' Use my location';
  if (locBtn) {
    if (!('geolocation' in navigator)) locBtn.hidden = true;
    locBtn.addEventListener('click', function () {
      locBtn.disabled = true;
      locBtn.innerHTML = fa('fa-spinner fa-spin') + ' Finding you...';
      navigator.geolocation.getCurrentPosition(function (pos) {
        var lat = pos.coords.latitude.toFixed(5), lng = pos.coords.longitude.toFixed(5);
        var current = form.location.value.trim();
        if (!current) form.location.value = 'GPS ' + lat + ', ' + lng;
        setPin(+lat, +lng, true);
        locBtn.disabled = false; locBtn.innerHTML = fa('fa-circle-check') + ' Location added';
        E.toast('Your GPS location was added to the map.');
        refreshLive();
      }, function (err) {
        locBtn.disabled = false; locBtn.innerHTML = LOC_LABEL;
        E.toast(err.code === 1 ? 'Location permission was denied.' : 'Could not get your location. Type it instead.', 'error');
      }, { enableHighAccuracy: true, timeout: 10000 });
    });
  }

  /* ---------- Pin on the map (Leaflet + OpenStreetMap) ---------- */
  var mapStatus = document.getElementById('rfMapStatus');
  var clearPinBtn = document.getElementById('clearPin');
  var map = window.EcoMap ? window.EcoMap.create(document.getElementById('rfMap'), document.getElementById('rfMapOffline')) : null;
  var marker = null;
  var MAP_HINT = fa('fa-hand-pointer') + ' Tap the map where the problem is. You can drag the pin to move it.';

  function setMapStatus(html, warn) {
    mapStatus.innerHTML = html;
    mapStatus.classList.toggle('is-warn', !!warn);
  }

  // Put the pin at lat/lng, remember it, and fill in the province when we can tell which one it is
  function setPin(lat, lng, zoomIn) {
    form.location.dataset.lat = lat.toFixed(5);
    form.location.dataset.lng = lng.toFixed(5);
    clearPinBtn.hidden = false;
    if (map) {
      if (!marker) {
        marker = L.marker([lat, lng], { icon: window.EcoMap.pin(''), draggable: true, title: 'Problem location', keyboard: true }).addTo(map);
        marker.on('dragend', function () { var p = marker.getLatLng(); setPin(p.lat, p.lng, false); });
      } else {
        marker.setLatLng([lat, lng]);
      }
      if (zoomIn) map.setView([lat, lng], Math.max(map.getZoom(), 13));
    }
    var prov = window.ZambiaGeo ? window.ZambiaGeo.provinceAt(lng, lat) : '';
    var where = lat.toFixed(4) + ', ' + lng.toFixed(4);
    if (!prov) {
      setMapStatus(fa('fa-triangle-exclamation') + ' Pin placed at ' + where + ', which looks outside Zambia. Please check it.', true);
    } else if (form.province.value && form.province.value !== prov) {
      setMapStatus(fa('fa-circle-info') + ' Pin placed at ' + where + '. It looks like <strong>' + E.escapeHTML(prov) +
        '</strong> Province; you chose ' + E.escapeHTML(form.province.value) + '. Change it if needed.', true);
    } else {
      if (!form.province.value) form.province.value = prov;
      setMapStatus(fa('fa-circle-check') + ' Pin placed in <strong>' + E.escapeHTML(prov) + '</strong> Province (' + where + ').');
    }
    refreshLive();
  }

  function clearPin() {
    if (marker && map) { map.removeLayer(marker); }
    marker = null;
    delete form.location.dataset.lat; delete form.location.dataset.lng;
    clearPinBtn.hidden = true;
    setMapStatus(MAP_HINT);
  }

  if (map) {
    map.on('click', function (e) { setPin(e.latlng.lat, e.latlng.lng, map.getZoom() < 9); });
    // choosing a province moves the map there (until a pin is placed)
    form.province.addEventListener('change', function () {
      var p = window.ZambiaGeo && window.ZambiaGeo.find(form.province.value);
      if (p && !marker) map.setView([p.city[1], p.city[0]], 8);
    });
  }
  clearPinBtn.addEventListener('click', clearPin);

  /* ---------- Photo: preview, drag & drop, shrink before saving ---------- */
  var dropzone = document.getElementById('dropzone');
  var dzEmpty = dropzone.querySelector('.dz-empty');
  var dzPreview = dropzone.querySelector('.dz-preview');
  var previewImg = document.getElementById('photoPreview');

  function clearPhoto() {
    photoData = null;
    form.image.value = '';
    dzPreview.hidden = true; dzEmpty.hidden = false;
    dropzone.classList.remove('has-photo');
    refreshLive();
  }

  function handleFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { E.toast('Please choose an image file.', 'error'); return; }
    if (file.size > 10 * 1024 * 1024) { E.toast('That image is over 10 MB. Please choose a smaller one.', 'error'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        // shrink to max 480px so it fits in browser storage
        var scale = Math.min(1, 480 / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        photoData = c.toDataURL('image/jpeg', 0.72);
        previewImg.src = photoData;
        dzPreview.hidden = false; dzEmpty.hidden = true;
        dropzone.classList.add('has-photo');
        refreshLive();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  form.image.addEventListener('change', function () { handleFile(form.image.files[0]); });
  ['dragenter', 'dragover'].forEach(function (ev) {
    dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.add('dragging'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropzone.addEventListener(ev, function () { dropzone.classList.remove('dragging'); });
  });
  dropzone.addEventListener('drop', function (e) {
    e.preventDefault();
    handleFile(e.dataTransfer.files && e.dataTransfer.files[0]);
  });
  document.getElementById('removePhoto').addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation(); clearPhoto();
  });

  /* ---------- Progress tracker + live preview ---------- */
  var $ = function (id) { return document.getElementById(id); };
  function checked(name) { var el = form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ''; }

  function updateProgress() {
    var steps = {
      1: !!(checked('category') && checked('severity')),
      2: !!(form.province.value && form.date.value && form.location.value.trim()),
      3: form.description.value.trim().length > 0,
      4: !!photoData
    };
    var done = 0;
    Object.keys(steps).forEach(function (k) {
      if (steps[k]) done++;
      var li = document.querySelector('.rf-progress-steps [data-step="' + k + '"]');
      if (li) li.classList.toggle('is-done', steps[k]);
    });
    var pct = Math.round((done / 4) * 100);
    $('rfProgressFill').style.width = pct + '%';
    $('rfProgressPct').textContent = pct + '%';
    $('rfProgressText').textContent = done + ' of 4 steps complete';
  }

  function updatePreview() {
    var cat = checked('category'), sev = checked('severity');
    var loc = form.location.value.trim(), prov = form.province.value;
    var desc = form.description.value.trim();
    $('pvCat').textContent = cat || 'Choose a category';
    $('pvIco').innerHTML = fa(CAT_ICONS[cat] || 'fa-flag');
    var sevEl = $('pvSev');
    sevEl.hidden = !sev;
    sevEl.textContent = sev;
    sevEl.className = 'pv-sev sev-tag sev-' + sev;
    $('pvCard').dataset.sev = sev;
    $('pvDesc').textContent = desc ? (desc.length > 140 ? desc.slice(0, 140) + '…' : desc) : 'Your description will appear here as you type.';
    $('pvLoc').textContent = loc ? loc + (prov ? ', ' + prov : '') : (prov ? prov + ' Province' : 'Location');
    $('pvDate').textContent = form.date.value ? E.formatDate(form.date.value) : 'Date';
    var pvPhoto = $('pvPhoto');
    pvPhoto.classList.toggle('has-photo', !!photoData);
    pvPhoto.style.backgroundImage = photoData ? 'url("' + photoData + '")' : '';
  }

  function refreshLive() { updateProgress(); updatePreview(); }
  form.addEventListener('input', refreshLive);
  form.addEventListener('change', refreshLive);

  /* ---------- Success dialog ---------- */
  var modal = $('rfModal');
  var lastFocus = null;
  function openModal(data) {
    $('rfRef').textContent = 'ECO-' + String(data.id).slice(-6).toUpperCase();
    $('rfRefCat').textContent = data.category;
    $('rfRefProv').textContent = data.province;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    $('rfModalNew').focus();
  }
  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $('rfModalNew').addEventListener('click', function () {
    closeModal();
    form.scrollIntoView({ behavior: E.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  });
  $('rfModalView').addEventListener('click', function () {
    closeModal();
    $('myReportsTitle').scrollIntoView({ behavior: E.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  });
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab') { // keep focus inside the dialog
      var f = modal.querySelectorAll('button');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Reports list ---------- */
  var allowed = ['Low', 'Medium', 'High'];
  // status set by the admin on the Admin page
  var STATUS_ICONS = { 'In progress': 'fa-person-digging', 'Resolved': 'fa-circle-check' };

  function getReports() { return E.load(E.KEYS.reports, []); }
  function idOf(r, i) { return r.id || r.submitted || String(i); }

  function renderStats(reports) {
    var set = function (k, v) { var el = document.querySelector('[data-stat="' + k + '"]'); if (el) el.textContent = v; };
    set('total', reports.length);
    set('high', reports.filter(function (r) { return r.severity === 'High'; }).length);
    set('points', (E.load(E.KEYS.points, {}).report || 0));
    var count = document.getElementById('reportCount');
    if (count) count.textContent = reports.length + ' report' + (reports.length === 1 ? '' : 's');
  }

  function renderReports() {
    var reports = getReports();
    renderStats(reports);
    if (!reports.length) {
      list.innerHTML = '<div class="empty-state"><span aria-hidden="true">' + fa('fa-clipboard-list') + '</span>' +
        '<strong>No reports yet</strong><p>Reports you submit will appear here.</p></div>';
      return;
    }
    var q = (search.value || '').trim().toLowerCase();
    var sev = filter.value;
    var rows = reports.map(function (r, i) { return { r: r, id: idOf(r, i) }; }).reverse().filter(function (x) {
      var r = x.r;
      if (sev && r.severity !== sev) return false;
      if (!q) return true;
      return [r.category, r.location, r.province, r.description].join(' ').toLowerCase().indexOf(q) !== -1;
    });
    if (!rows.length) {
      list.innerHTML = '<div class="empty-state"><span aria-hidden="true">' + fa('fa-magnifying-glass') + '</span>' +
        '<strong>No matches</strong><p>No reports match your search or filter.</p></div>';
      return;
    }
    list.innerHTML = rows.map(function (x) {
      var r = x.r;
      var severity = allowed.indexOf(r.severity) !== -1 ? r.severity : 'Low';
      var photo = r.photo && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(r.photo)
        ? '<img class="report-thumb" src="' + r.photo + '" alt="Photo for this report" loading="lazy">'
        : '<span class="report-ico" aria-hidden="true">' + fa(CAT_ICONS[r.category] || 'fa-flag') + '</span>';
      return '' +
        '<article class="report-item severity-' + severity + '">' +
          photo +
          '<div class="report-body">' +
            '<div class="report-top">' +
              '<h3 class="report-cat">' + E.escapeHTML(r.category) + '</h3>' +
              '<span class="sev-tag sev-' + severity + '">' + severity + '</span>' +
              (STATUS_ICONS[r.status] ? '<span class="status-chip st-' + r.status.replace(' ', '-') + '">' + fa(STATUS_ICONS[r.status]) + ' ' + r.status + '</span>' : '') +
            '</div>' +
            '<p>' + E.escapeHTML(r.description) + '</p>' +
            '<p class="report-meta">' +
              '<span>' + fa('fa-location-dot') + ' ' + E.escapeHTML(r.location) +
                (r.province ? ', ' + E.escapeHTML(r.province) + ' Province' : '') + '</span>' +
              '<span>' + fa('fa-calendar-day') + ' ' + E.escapeHTML(E.formatDate(r.date)) + '</span>' +
            '</p>' +
          '</div>' +
          '<button type="button" class="report-delete" data-id="' + E.escapeHTML(x.id) + '" aria-label="Delete this report">' + fa('fa-trash-can') + '</button>' +
        '</article>';
    }).join('');
  }

  list.addEventListener('click', function (e) {
    var btn = e.target.closest('.report-delete');
    if (!btn) return;
    if (!window.confirm('Delete this report?')) return;
    var reports = getReports().filter(function (r, i) { return idOf(r, i) !== btn.dataset.id; });
    E.save(E.KEYS.reports, reports);
    renderReports();
    E.toast('Report deleted.', 'info');
  });
  search.addEventListener('input', renderReports);
  filter.addEventListener('change', renderReports);

  // Export as CSV (opens in Excel / Google Sheets)
  document.getElementById('exportCsv').addEventListener('click', function () {
    var reports = getReports();
    if (!reports.length) { E.toast('There are no reports to export yet.', 'info'); return; }
    var cols = ['date', 'category', 'province', 'location', 'severity', 'description', 'submitted'];
    var esc = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var csv = [cols.join(',')].concat(reports.map(function (r) {
      return cols.map(function (c) { return esc(r[c]); }).join(',');
    })).join('\r\n');
    var blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ecolink-reports-' + isoToday + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    E.toast('Exported ' + reports.length + ' report' + (reports.length === 1 ? '' : 's') + ' as CSV.');
  });

  document.getElementById('clearReports').addEventListener('click', function () {
    if (!getReports().length) { E.toast('There are no reports to clear.', 'info'); return; }
    if (!window.confirm('Delete ALL your saved reports? This cannot be undone.')) return;
    E.save(E.KEYS.reports, []);
    renderReports();
    E.toast('All reports cleared.', 'info');
  });

  /* ---------- Submit ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = {
      id: 'r' + Date.now(),
      category: form.category.value,
      province: form.province.value,
      location: form.location.value.trim(),
      date: form.date.value,
      severity: form.severity.value,
      description: form.description.value.trim(),
      photo: photoData,
      submitted: new Date().toISOString()
    };
    if (form.location.dataset.lat) { data.lat = form.location.dataset.lat; data.lng = form.location.dataset.lng; }

    var missing = [];
    if (!data.category) missing.push('category');
    if (!data.province) missing.push('province');
    if (!data.location) missing.push('location');
    if (!data.date) missing.push('date');
    if (!data.severity) missing.push('severity');
    if (!data.description) missing.push('description');
    if (missing.length) {
      showAlert('error', 'Please fill in: ' + missing.join(', ') + '.');
      var first = form.querySelector('[name="' + missing[0] + '"]');
      if (first) first.focus();
      return;
    }
    if (data.date > isoToday) { showAlert('error', 'The date cannot be in the future.'); return; }

    var reports = getReports();
    reports.push(data);
    try {
      localStorage.setItem(E.KEYS.reports, JSON.stringify(reports));
    } catch (err) {
      // storage full (usually because of photos): save without the photo
      data.photo = null;
      reports[reports.length - 1] = data;
      E.save(E.KEYS.reports, reports);
      E.toast('Storage is full, so the photo was not saved.', 'error');
    }
    E.addPoints('report', 10);

    alertBox.classList.remove('show');
    openModal(data);
    form.reset();
    form.date.value = isoToday;
    clearPin();
    if (map) map.fitBounds(window.EcoMap.bounds);
    if (locBtn) locBtn.innerHTML = LOC_LABEL;
    clearPhoto();
    updateCount();
    renderReports();
    refreshLive();
  });

  updateCount();
  renderReports();
  refreshLive();
});
