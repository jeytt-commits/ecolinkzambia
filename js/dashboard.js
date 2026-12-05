/**
 * Impact Dashboard: sets the "Reports" counter (admin figures + this visitor's reports).
 * Counters and progress bars are animated by main.js.
 */
document.addEventListener('DOMContentLoaded', function () {
  var E = window.EcoLink;

  // "Reports" KPI = all province reports (demo + this visitor's), same figure as the home page.
  // Runs before the counter animates, because counters start when scrolled into view.
  var kpi = document.getElementById('kpiReports');
  var provinces = E.provinceStats();
  if (kpi && provinces.length) {
    var total = provinces.reduce(function (s, p) { return s + p.total; }, 0);
    kpi.dataset.target = total;
    if (E.reducedMotion) kpi.textContent = total.toLocaleString();
  }
});
