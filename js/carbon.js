/**
 * Carbon Footprint Calculator (simple version: 5 questions).
 * Shared household items (electricity, cooking, rubbish) are divided by the
 * number of people in the home; travel is personal; food uses an average diet.
 * Simple average factors for learning. Needs main.js (window.EcoLink).
 */
document.addEventListener('DOMContentLoaded', function () {
  var E = window.EcoLink;
  var form = document.getElementById('carbonForm');
  if (!form) return;

  var STORE_KEY = 'ecolink-carbon';
  var KG_PER_TREE = 21;

  // kg CO2 per year for each answer
  var COOKING = { charcoal: 1800, firewood: 1660, gas: 320, electric: 0 }; // whole home (about 2 bags of charcoal / 4 bundles of wood a week / one 9 kg gas cylinder a month)
  var TRAVEL = { walk: 0, minibus: 310, car: 2390 };                      // you (about 10 minibus trips / 20 litres of fuel a week)
  var WASTE = { collected: 210, burned: 310, recycled: 110 };              // whole home (about 2 bags a week)
  var KG_PER_UNIT = 0.1;   // ZESCO power is mostly hydro
  var FOOD = 560;          // average Zambian diet: nshima, vegetables, chicken, fish and some beef

  var COMPARE = [
    { label: 'Zambia average', tonnes: 0.4 },
    { label: 'Climate-safe target', tonnes: 2.0 },
    { label: 'World average', tonnes: 4.7 }
  ];

  var SOURCES = {
    power:   { label: 'electricity', icon: 'fa-plug',      tip: 'Use LED bulbs and switch off lights, TVs and chargers at the wall.' },
    cooking: { label: 'cooking',     icon: 'fa-fire',      tip: 'Use an energy-saving stove or switch to gas: it can halve the fuel you burn.' },
    travel:  { label: 'travel',      icon: 'fa-car-side',  tip: 'Share lifts, combine trips, and walk or take the minibus for short journeys.' },
    waste:   { label: 'rubbish',     icon: 'fa-trash-can', tip: 'Never burn rubbish. Separate plastics for recycling and compost food scraps.' }
  };

  function fa(name) { return '<i class="fa-solid ' + name + '" aria-hidden="true"></i>'; }
  function fmt(n, d) { return n.toLocaleString(undefined, { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function picked(name) { var el = form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ''; }

  function calculate() {
    var people = Math.max(1, +form.people.value);
    var kg = {
      power: (unitsValue() * KG_PER_UNIT * 12) / people,
      cooking: (COOKING[picked('cooking')] || 0) / people,
      travel: TRAVEL[picked('travel')] || 0,
      food: FOOD,
      waste: (WASTE[picked('waste')] || 0) / people
    };
    var total = Object.keys(kg).reduce(function (s, k) { return s + kg[k]; }, 0);
    return { kg: kg, total: total };
  }

  function rating(t) {
    if (t <= 0.6) return { text: 'Low: close to the Zambian average', cls: 'good' };
    if (t <= 2) return { text: 'Moderate: within the climate-safe target', cls: 'ok' };
    if (t <= 4) return { text: 'High: above the climate-safe target', cls: 'warn' };
    return { text: 'Very high: above the world average', cls: 'bad' };
  }

  /* ---------- Every question must be answered ---------- */
  // units typed in the box: a whole number from 0 to 5000, otherwise not answered (-1)
  function unitsValue() {
    var raw = form.electricity.value.trim();
    if (raw === '' || !form.electricity.validity.valid) return -1;
    var n = Math.round(+raw);
    return n >= 0 && n <= 5000 ? n : -1;
  }

  var QUESTIONS = [
    { name: 'people', label: 'family members', check: function () { return form.people.value !== ''; } },
    { name: 'electricity', label: 'ZESCO units', check: function () { return unitsValue() >= 0; } },
    { name: 'cooking', label: 'cooking fuel' },
    { name: 'travel', label: 'how you get around' },
    { name: 'waste', label: 'rubbish' }
  ];

  function isAnswered(q) { return q.check ? q.check() : !!picked(q.name); }
  function blockOf(q) { var el = form.querySelector('[name="' + q.name + '"]'); return el ? el.closest('.q') : null; }

  function updateProgress() {
    var missing = [];
    QUESTIONS.forEach(function (q, i) {
      var ok = isAnswered(q);
      var block = blockOf(q);
      if (block) block.classList.toggle('is-done', ok);
      if (!ok) missing.push((i + 1) + '. ' + q.label);
    });
    var done = QUESTIONS.length - missing.length;
    document.getElementById('cfAnswered').textContent = done;
    document.getElementById('cfProgressFill').style.width = (done / QUESTIONS.length) * 100 + '%';
    document.getElementById('cfMissing').textContent = missing.length ? 'Still to answer: ' + missing.join(', ') : '';
    var complete = !missing.length;
    document.getElementById('cfWaiting').hidden = complete;
    document.getElementById('cfResult').hidden = !complete;
    return complete;
  }

  function render() {
    if (!updateProgress()) return null;
    var r = calculate();
    var tonnes = r.total / 1000;

    document.getElementById('totalTonnes').textContent = fmt(tonnes, 1);
    document.getElementById('treesNeeded').textContent = fmt(Math.ceil(r.total / KG_PER_TREE));
    var rt = rating(tonnes);
    var chip = document.getElementById('ratingChip');
    chip.textContent = rt.text;
    chip.className = 'chip rating-' + rt.cls;

    // you vs averages
    var rows = [{ label: 'You', tonnes: tonnes, you: true }].concat(COMPARE);
    var maxT = Math.max.apply(null, rows.map(function (x) { return x.tonnes; }));
    document.getElementById('compare').innerHTML = rows.map(function (x) {
      return '<li class="' + (x.you ? 'is-you' : '') + '">' +
        '<span class="bl-label">' + x.label + '</span>' +
        '<span class="bl-track"><span class="bl-bar" style="width:' + Math.max(1, (x.tonnes / maxT) * 100) + '%"></span></span>' +
        '<span class="bl-val">' + fmt(x.tonnes, 1) + ' t</span></li>';
    }).join('');

    // biggest source + tips for the top 3 sources the user answered about (food is a fixed average)
    var order = Object.keys(r.kg).filter(function (k) { return k !== 'food' && r.kg[k] > 20; }).sort(function (a, b) { return r.kg[b] - r.kg[a]; });
    var top = order[0];
    document.getElementById('biggest').innerHTML = top
      ? 'Your biggest source is <strong>' + SOURCES[top].label + '</strong> (' + Math.round((r.kg[top] / r.total) * 100) + '% of your footprint).'
      : '';
    document.getElementById('carbonTips').innerHTML = order.slice(0, 3).map(function (k) {
      return '<li><span class="tip-ico">' + fa(SOURCES[k].icon) + '</span><span>' + SOURCES[k].tip + '</span></li>';
    }).join('');

    return tonnes;
  }

  function values() {
    return { people: form.people.value, electricity: form.electricity.value,
      cooking: picked('cooking'), travel: picked('travel'), waste: picked('waste') };
  }

  form.addEventListener('input', render);
  form.addEventListener('change', render);

  document.getElementById('saveCalc').addEventListener('click', function () {
    var tonnes = render();
    if (tonnes === null) return;
    E.save(STORE_KEY, { tonnes: +tonnes.toFixed(2), values: values(), date: new Date().toISOString() });
    var first = E.addPointsOnce('carbon', 5);
    E.toast('Result saved: ' + fmt(tonnes, 1) + ' tonnes CO₂ a year.' + (first ? ' +5 points!' : ''));
  });

  document.getElementById('shareCalc').addEventListener('click', function () {
    var tonnes = render();
    if (tonnes === null) return;
    var text = 'My carbon footprint is about ' + fmt(tonnes, 1) + ' tonnes of CO₂ a year. Work out yours on EcoLink Zambia!';
    if (navigator.share) {
      navigator.share({ title: 'EcoLink Zambia', text: text, url: location.href }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text + ' ' + location.href).then(function () {
        E.toast('Copied to clipboard. Paste it anywhere to share.', 'info');
      }, function () { E.toast(text, 'info'); });
    } else {
      E.toast(text, 'info');
    }
  });

  // Restore a saved result (ignores older saves from previous versions)
  var saved = E.load(STORE_KEY, null);
  if (saved && saved.values && saved.values.cooking) {
    var v = saved.values;
    ['people', 'electricity'].forEach(function (k) { if (v[k] != null) form[k].value = v[k]; });
    ['cooking', 'travel', 'waste'].forEach(function (k) {
      var el = form.querySelector('input[name="' + k + '"][value="' + v[k] + '"]');
      if (el) el.checked = true;
    });
  }

  // Start again: clear every answer
  document.getElementById('resetCalc').addEventListener('click', function () {
    form.reset();
    render();
    form.people.focus();
    form.scrollIntoView({ behavior: E.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  });

  render();
});
