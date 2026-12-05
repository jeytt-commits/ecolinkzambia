/**
 * EcoLink Zambia: shared content and demo data.
 * Load BEFORE main.js on pages that need it (home, report, impact).
 *
 * The demo report counts and sample reports are placeholder figures for the
 * prototype. In a later version (PHP + MySQL) they will come from the database.
 */
window.EcoLinkData = {
  // Zambia's 10 provinces with demo figures:
  //   demoReports = environmental problem reports (fewer is better)
  //   recycling   = % of households separating / recycling waste
  //   cleanups    = community clean-up events this year
  //   trees       = trees planted this year (hundreds)
  provinces: [
    { name: 'Central',       capital: 'Kabwe',    demoReports: 0, recycling: 0, cleanups: 0, trees: 0 },
    { name: 'Copperbelt',    capital: 'Ndola',    demoReports: 0, recycling: 0, cleanups: 0, trees: 0 },
    { name: 'Eastern',       capital: 'Chipata',  demoReports: 0, recycling: 0, cleanups: 0, trees: 0 },
    { name: 'Luapula',       capital: 'Mansa',    demoReports: 0, recycling: 0, cleanups: 0, trees: 0 },
    { name: 'Lusaka',        capital: 'Lusaka',   demoReports: 0, recycling: 0, cleanups: 0, trees: 0 },
    { name: 'Muchinga',      capital: 'Chinsali', demoReports: 0, recycling: 0, cleanups: 0, trees: 0 },
    { name: 'Northern',      capital: 'Kasama',   demoReports: 0, recycling: 0, cleanups: 0, trees: 0 },
    { name: 'North-Western', capital: 'Solwezi',  demoReports: 0, recycling: 0, cleanups: 0, trees: 0 },
    { name: 'Southern',      capital: 'Choma',    demoReports: 0, recycling: 0, cleanups: 0, trees: 0 },
    { name: 'Western',       capital: 'Mongu',    demoReports: 0, recycling: 0, cleanups: 0, trees: 0 }
  ],

  // Eco tip of the day (one is picked per day). icon = Font Awesome solid icon name
  tips: [
    { icon: 'fa-bag-shopping', title: 'Carry a reusable bag', text: 'Keep a cloth bag in your backpack so you never need a plastic one at the shop.' },
    { icon: 'fa-faucet-drip', title: 'Fix that dripping tap', text: 'A tap dripping once a second wastes more than 10,000 litres of water a year.' },
    { icon: 'fa-lightbulb', title: 'Switch off at the wall', text: 'Devices on standby still use power. Switch off chargers and TVs when not in use.' },
    { icon: 'fa-apple-whole', title: 'Compost food scraps', text: 'Peels and leftovers make rich compost for gardens instead of rotting in dumps.' },
    { icon: 'fa-tree', title: 'Plant indigenous trees', text: 'Native trees like Mukwa and Msasa need less water and support local wildlife.' },
    { icon: 'fa-fire', title: 'Never burn plastic', text: 'Burning plastic releases toxic smoke that harms your lungs and the air around you.' },
    { icon: 'fa-bottle-water', title: 'Refill, don\'t rebuy', text: 'Reuse bottles and containers. Many shops can refill cooking oil and soap.' },
    { icon: 'fa-person-walking', title: 'Walk short distances', text: 'Walking or cycling short trips saves money and cuts air pollution.' },
    { icon: 'fa-mobile-screen', title: 'Recycle old phones', text: 'E-waste contains toxic metals. Take old phones and batteries to a proper collection point.' },
    { icon: 'fa-cloud-rain', title: 'Harvest rainwater', text: 'A simple tank or drum under your gutter can water a garden through the dry season.' }
  ],

  // Site-wide totals shown on the home page and the Impact page (set by the admin)
  totals: { people: 0, waste: 0, trees: 0, activities: 0 }
};

// Figures entered on the Admin page (pages/admin.html) replace the zeros above.
// Saved in this browser under 'ecolink-admin' until a real database exists.
(function () {
  var D = window.EcoLinkData;
  var saved;
  try { saved = JSON.parse(localStorage.getItem('ecolink-admin') || 'null'); } catch (e) { saved = null; }
  if (!saved) return;
  var num = function (v) { v = +v; return isFinite(v) && v > 0 ? v : 0; };
  if (saved.provinces) {
    D.provinces.forEach(function (p) {
      var o = saved.provinces[p.name];
      if (!o) return;
      ['demoReports', 'recycling', 'cleanups', 'trees'].forEach(function (k) { if (o[k] != null) p[k] = num(o[k]); });
    });
  }
  if (saved.totals) {
    Object.keys(D.totals).forEach(function (k) { if (saved.totals[k] != null) D.totals[k] = num(saved.totals[k]); });
  }
})();
