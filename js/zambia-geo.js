/**
 * EcoLink Zambia: simplified outline of Zambia's 10 provinces.
 * Hand-simplified shapes (longitude, latitude) for a clear, light-weight map:
 * borders are approximate, not survey-accurate.
 * Used by the Impact map (drawn as SVG) and the Report page (find the province of a pin).
 */
window.ZambiaGeo = (function () {
  // Shared corner points so neighbouring provinces fit together without gaps
  var P = {
    A: [24.0, -10.9], AD: [25.3, -11.2], AC: [26.0, -11.9], AB: [27.0, -12.3], AA: [27.6, -12.3],
    Z: [28.4, -12.9], Z2: [29.0, -13.15], Y: [29.8, -13.4], X: [28.9, -12.0], W: [28.5, -10.8],
    V: [28.7, -9.4], U: [28.9, -8.5], U2: [29.4, -8.4], T: [30.7, -8.3], S: [31.2, -8.6],
    R: [32.2, -9.2], Q: [33.1, -9.6], P: [33.5, -10.5], P2: [33.4, -11.3], EMM: [33.35, -11.9],
    O: [33.3, -12.5], N: [33.2, -14.0], M: [32.3, -14.4], L: [31.3, -14.7], K: [30.4, -15.6],
    J: [28.9, -16.0], I: [28.8, -16.5], H: [27.2, -17.7], G: [25.9, -17.95], F: [25.26, -17.8],
    E: [23.4, -17.6], D: [22.0, -16.2], NWW1: [22.0, -14.0], C: [22.0, -13.0], B: [24.0, -13.0],
    NWW2: [24.3, -14.2], NWWC: [25.8, -14.3], CB3: [27.0, -13.3], CB2: [27.8, -13.6], CB1: [28.8, -13.7],
    WSC: [25.7, -15.6], WS1: [25.3, -16.6], CS1: [27.0, -15.4], CLS: [27.8, -15.5], LS1: [28.3, -15.85],
    CL1: [28.6, -14.9], CLE: [30.0, -14.6], CEM: [31.0, -13.2], CLM: [30.3, -12.3], EM1: [32.0, -12.6],
    LMN: [30.4, -11.4], LN1: [29.8, -10.3], NM1: [31.5, -10.8], NM2: [32.3, -9.9]
  };

  function shape(keys) { return keys.split(' ').map(function (k) { return P[k]; }); }

  // label = where the province name is written on the map; city = provincial capital
  var provinces = [
    { name: 'Central', city: [28.45, -14.45], label: [28.5, -14.15],
      shape: shape('CB3 CB2 CB1 Z2 Y CLM CEM CLE CL1 CLS CS1 WSC NWWC') },
    { name: 'Copperbelt', city: [28.64, -12.97], label: [27.75, -12.85],
      shape: shape('AB AA Z Z2 CB1 CB2 CB3') },
    { name: 'Eastern', city: [32.65, -13.64], label: [32.1, -13.35],
      shape: shape('EMM O N M L K CLE CEM EM1') },
    { name: 'Luapula', city: [28.88, -11.2], label: [29.35, -10.4],
      shape: shape('Y X W V U U2 LN1 LMN CLM') },
    { name: 'Lusaka', city: [28.3, -15.4], label: [29.25, -15.25],
      shape: shape('CLE K J LS1 CLS CL1') },
    { name: 'Muchinga', city: [32.07, -10.55], label: [32.15, -11.35],
      shape: shape('R Q P P2 EMM EM1 CEM CLM LMN NM1 NM2') },
    { name: 'Northern', city: [31.18, -10.21], label: [30.75, -9.45],
      shape: shape('U2 T S R NM2 NM1 LMN LN1') },
    { name: 'North-Western', city: [26.4, -12.2], label: [24.6, -12.3],
      shape: shape('A AD AC AB CB3 NWWC NWW2 NWW1 C B') },
    { name: 'Southern', city: [26.98, -16.8], label: [26.9, -16.45],
      shape: shape('CLS LS1 J I H G F WS1 WSC CS1') },
    { name: 'Western', city: [23.13, -15.25], label: [23.75, -15.75],
      shape: shape('NWW2 NWWC WSC WS1 F E D NWW1') }
  ];

  // Simple flat projection into an SVG box (0..W, 0..H)
  var BOUNDS = { west: 21.7, east: 33.8, north: -8.1, south: -18.15 };
  var SCALE = 60;
  var W = Math.round((BOUNDS.east - BOUNDS.west) * SCALE);
  var H = Math.round((BOUNDS.south - BOUNDS.north) * -SCALE);
  function project(pt) { return [(pt[0] - BOUNDS.west) * SCALE, (BOUNDS.north - pt[1]) * SCALE]; }

  function pathOf(p) {
    return p.shape.map(function (pt, i) {
      var xy = project(pt);
      return (i ? 'L' : 'M') + xy[0].toFixed(1) + ' ' + xy[1].toFixed(1);
    }).join(' ') + ' Z';
  }

  // Which province is this point in? (ray casting). Returns the name or ''.
  function provinceAt(lng, lat) {
    for (var i = 0; i < provinces.length; i++) {
      var poly = provinces[i].shape, inside = false;
      for (var a = 0, b = poly.length - 1; a < poly.length; b = a++) {
        var xa = poly[a][0], ya = poly[a][1], xb = poly[b][0], yb = poly[b][1];
        if (((ya > lat) !== (yb > lat)) && (lng < (xb - xa) * (lat - ya) / (yb - ya) + xa)) inside = !inside;
      }
      if (inside) return provinces[i].name;
    }
    return '';
  }

  function find(name) { return provinces.filter(function (p) { return p.name === name; })[0] || null; }

  return { provinces: provinces, width: W, height: H, project: project, pathOf: pathOf, provinceAt: provinceAt, find: find,
    center: [-13.4, 27.8] /* [lat, lng] for Leaflet */ };
})();
