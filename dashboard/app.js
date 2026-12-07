// Token Launch Radar dashboard. Reads window.RADAR (written beside
// dashboard/ by main.ts as data.js). No network: every byte shown is local.
var ROWS = (window.RADAR && window.RADAR.rows) || [];
var cats = [];
ROWS.forEach(function (r) { if (cats.indexOf(r.category) === -1) cats.push(r.category); });
cats.sort();
var sel = document.getElementById('cat');
cats.forEach(function (c) {
  var o = document.createElement('option');
  o.value = c; o.textContent = c; sel.appendChild(o);
});
function fmt(n) { return '$' + n.toLocaleString('en-US'); }
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function render() {
  var q = document.getElementById('q').value.toLowerCase();
  var c = sel.value;
  var html = '';
  ROWS.forEach(function (r, i) {
    if (q && r.name.toLowerCase().indexOf(q) === -1) return;
    if (c && r.category !== c) return;
    html += '<tr onclick="show(' + i + ')"><td>' + (i + 1) + '</td><td>' + esc(r.name) +
      '</td><td><span class="tag">' + esc(r.category) + '</span></td><td class="num">' + fmt(r.tvl) +
      '</td><td class="num">' + fmt(r.impliedValue) + '</td><td class="num">' +
      (r.change7d == null ? '—' : r.change7d.toFixed(1) + '%') + '</td></tr>';
  });
  document.getElementById('tb').innerHTML = html;
}
function show(i) {
  var r = ROWS[i];
  var d = document.getElementById('detail');
  d.style.display = 'block';
  var html = '<h2>' + esc(r.name) + '</h2><p>' + esc(r.description || '') + '</p>' +
    '<p>TVL ' + fmt(r.tvl) + ' &middot; implied ' + fmt(r.impliedValue) +
    ' (x' + r.multipleUsed + ' peer multiple) &middot; chains: ' + esc(r.chains.join(', ')) + '</p>' +
    '<h3>Farm plan</h3><ol>' + r.farmPlan.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
  if (r.url) html += '<p class="muted">' + esc(r.url) + '</p>';
  d.innerHTML = html;
}
document.getElementById('q').addEventListener('input', render);
sel.addEventListener('change', render);
render();
