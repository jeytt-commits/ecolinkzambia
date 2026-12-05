/**
 * Shared Leaflet map setup (Report page and Admin page).
 * Leaflet itself is stored locally in vendor/leaflet; the street map tiles come
 * from OpenStreetMap, so the map background needs an internet connection.
 */
window.EcoMap = (function () {
  // Rough box around Zambia, so the map opens on the whole country
  var ZAMBIA = [[-18.2, 21.8], [-8.1, 33.8]];

  // Creates a map in `el`. offlineEl is shown when the tiles cannot load. Returns null if Leaflet is missing.
  function create(el, offlineEl) {
    if (!el || !window.L) { if (offlineEl) offlineEl.hidden = false; return null; }
    var map = L.map(el, { scrollWheelZoom: false, maxBounds: [[-22, 17], [-4, 38]], minZoom: 5 });
    map.fitBounds(ZAMBIA);
    var tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    var warned = false;
    var showOffline = function () { if (!warned && offlineEl) { warned = true; offlineEl.hidden = false; } };
    tiles.on('tileerror', showOffline);
    if (!navigator.onLine) showOffline();
    // allow mouse-wheel zoom only after the user clicks the map (so the page still scrolls normally)
    map.once('focus', function () { map.scrollWheelZoom.enable(); });
    return map;
  }

  // Map pin made from a Font Awesome icon (no image files needed). sev: 'High' | 'Medium' | 'Low' | ''
  function pin(sev) {
    return L.divIcon({
      className: 'eco-pin' + (sev ? ' sev-' + sev : ''),
      html: '<i class="fa-solid fa-location-dot" aria-hidden="true"></i>',
      iconSize: [30, 38], iconAnchor: [15, 36], popupAnchor: [0, -32]
    });
  }

  return { create: create, pin: pin, bounds: ZAMBIA };
})();
