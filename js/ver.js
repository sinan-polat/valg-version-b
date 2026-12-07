/* Version til A/B-test: ?v=a = nuværende struktur (valgtype først), ?v=b = opgavebaseret struktur (standard i testpanelet ?test=1), ?v=c = nyt design med valgaften, kredse og kandidater, ?v=d = helt nyt design («Sætningen», standard for alle andre besøg).
   Valget huskes i fanen (sessionStorage), så det følger deltageren gennem hele testen. */
(function () {
  var v = null;
  try {
    v = new URLSearchParams(location.search).get('v');
    if (v === 'a' || v === 'b' || v === 'c' || v === 'd') sessionStorage.setItem('valgVer', v); else v = sessionStorage.getItem('valgVer');
  } catch (e) {}
  var test = false; try { test = new URLSearchParams(location.search).has('test'); } catch (e) {}
  // standard = d («Sætningen» – det, rapporten kalder version B). Runde 14: også testpanelet (?test=1) uden version giver d,
  // så testen aldrig ved et uheld kører på det gamle, opgavebaserede design. Det gamle design kan stadig åbnes med ?v=b.
  window.VVER = v === 'a' ? 'a' : v === 'b' ? 'b' : v === 'c' ? 'c' : 'd';
})();
