/* ============================================================
 * admin-dashboard.js - ADMIN: seller verification
 * ------------------------------------------------------------
 * LOADED BY : admin/dashboard.html
 * NEEDS     : BS.auth.require, BS.admin, BSUI
 * DATA      : reads BS.admin.sellers(); writes BS.admin.review(sellerId, decision, note). Only a logged-in admin can call these (store.js re-checks)
 * FLOW
 *   1. Guard: admin only, otherwise redirect to admin/login.html.
 *   2. render() shows KPI counts, status tabs (Pending is the default), a search box and the sellers table.
 *   3. 'Review' opens a detail card: owner, email, mobile, city, GSTIN, applied date, products listed.
 *   4. Approve / Reject / Suspend / Reinstate call BS.admin.review(). Reject and Suspend REQUIRE a note, which the seller sees.
 *   5. Approved sellers' products become visible on the storefront immediately; suspended sellers' products disappear.
 * ============================================================ */
(function () {
  'use strict';
  var U = BS.util, esc = U.esc, I = BSUI.icon, root = document.getElementById('adRoot');
  var me = BS.auth.require('admin', '../'); if (!me) return;
  /* State: current status tab, search text, selected seller id, last error message. */
  var filter = 'pending', q = '', sel = null, err = '';
  /* LABEL: status key -> text. The badge colours are the .st-<status> classes in css/style.css. */
  var LABEL = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected', suspended: 'Suspended' };

  function badge(s) { return '<span class="st-badge st-' + s + '">' + LABEL[s] + '</span>'; }
  /* detail(): the card for one seller, including the action buttons that make sense for the current status. */
  function detail(s) {
    var row = function (k, v) { return '<div class="ad-row"><span>' + k + '</span><b>' + (v ? esc(v) : '<em class="text-muted fw-normal">Not provided</em>') + '</b></div>'; };
    var acts = '';
    if (s.status === 'pending' || s.status === 'rejected') acts += '<button type="button" class="btn btn-brand" data-act="approved">Approve seller</button>';
    if (s.status === 'pending') acts += '<button type="button" class="btn btn-outline-danger" data-act="rejected">Reject</button>';
    if (s.status === 'approved') acts += '<button type="button" class="btn btn-outline-danger" data-act="suspended">Suspend</button>';
    if (s.status === 'suspended') acts += '<button type="button" class="btn btn-brand" data-act="approved">Reinstate</button>';
    return '<div class="card-b mt-3"><div class="cb-h"><span>' + esc(s.store || s.name) + ' ' + badge(s.status) + '</span><button type="button" class="btn btn-sm btn-link" data-close>Close</button></div><div class="cb-p">' +
      '<div class="ad-grid">' + row('Owner', s.name) + row('Email', s.email) + row('Mobile', s.phone) + row('City', s.city) + row('GSTIN', s.gstin) + row('Applied on', U.fmtDate(s.appliedAt)) + row('Products listed', String(s.products)) +
      (s.reviewedAt ? row('Last reviewed', U.fmtDate(s.reviewedAt) + (s.reviewedBy ? ' by ' + s.reviewedBy : '')) : '') + (s.reviewNote ? row('Note', s.reviewNote) : '') + '</div>' +
      '<label class="form-label mt-3" for="adNote">Note to seller <span class="text-muted fw-normal">(required to reject or suspend)</span></label><textarea class="form-control" id="adNote" rows="2" maxlength="300"></textarea>' +
      '<div class="text-danger small mt-2" role="alert">' + esc(err) + '</div><div class="d-flex flex-wrap gap-2 mt-2">' + acts + '</div></div></div>';
  }
  /* render(): draws KPIs, tabs, table and (if a row is selected) the detail card. */
  function render() {
    var all = BS.admin.sellers(), n = function (st) { return all.filter(function (x) { return x.status === st; }).length; };
    var list = all.filter(function (x) { return (filter === 'all' || x.status === filter) && (!q || (x.store + ' ' + x.name + ' ' + x.email + ' ' + x.city).toLowerCase().indexOf(q) > -1); });
    var k = function (ic, v, l) { return '<div class="kpi"><div class="ic">' + I(ic) + '</div><div><b>' + v + '</b><span>' + l + '</span></div></div>'; };
    var tabs = ['pending', 'approved', 'rejected', 'suspended', 'all'].map(function (t) { return '<button type="button" role="tab" data-f="' + t + '" class="' + (filter === t ? 'on' : '') + '">' + (t === 'all' ? 'All' : LABEL[t]) + (t === 'all' ? ' (' + all.length + ')' : ' (' + n(t) + ')') + '</button>'; }).join('');
    var s = sel && all.filter(function (x) { return x.id === sel; })[0];
    root.innerHTML = '<h1 class="page-h">Seller verification</h1>' +
      '<div class="kpis">' + k('clock', n('pending'), 'Awaiting review') + k('check', n('approved'), 'Approved sellers') + k('x', n('rejected') + n('suspended'), 'Rejected / suspended') + k('users', all.length, 'Total sellers') + '</div>' +
      '<div class="tab-nav" role="tablist">' + tabs + '</div>' +
      '<div class="mb-3"><input id="adq" type="search" class="form-control" style="max-width:320px" placeholder="Search store, owner, email, city" value="' + esc(q) + '" aria-label="Search sellers"></div>' +
      (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Store</th><th>Owner</th><th>City</th><th>Applied</th><th>Products</th><th>Status</th><th class="text-end"></th></tr></thead><tbody>' + list.map(function (x) {
        return '<tr' + (x.id === sel ? ' class="sel"' : '') + '><td><b>' + esc(x.store || '-') + '</b></td><td>' + esc(x.name) + '<br><span class="text-muted">' + esc(x.email) + '</span></td><td>' + esc(x.city || '-') + '</td><td>' + U.fmtDate(x.appliedAt) + '</td><td>' + x.products + '</td><td>' + badge(x.status) + '</td><td class="text-end"><button type="button" class="btn btn-sm btn-outline-dark" data-open="' + esc(x.id) + '">Review</button></td></tr>';
      }).join('') + '</tbody></table></div>' : BSUI.empty('shield', filter === 'pending' ? 'No sellers waiting' : 'No sellers found', filter === 'pending' ? 'New seller applications will appear here for verification.' : 'Try a different filter or search.')) +
      (s ? detail(s) : '');
    var sq = document.getElementById('adq'); if (sq) sq.addEventListener('input', function () { q = sq.value.trim().toLowerCase(); var pos = sq.selectionStart; render(); var n2 = document.getElementById('adq'); n2.focus(); n2.setSelectionRange(pos, pos); });
  }
  /* One delegated click handler: tab (data-f), open row (data-open), close, and decision buttons (data-act). */
  root.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-f]'))) { filter = t.dataset.f; sel = null; err = ''; render(); return; }
    if ((t = e.target.closest('[data-open]'))) { sel = t.dataset.open; err = ''; render(); var d = document.querySelector('.cb-h'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (e.target.closest('[data-close]')) { sel = null; err = ''; render(); return; }
    if ((t = e.target.closest('[data-act]'))) {
      try { BS.admin.review(sel, t.dataset.act, document.getElementById('adNote').value); BSUI.toast('Seller ' + t.dataset.act); sel = null; err = ''; }
      catch (x) { err = x.message; }
      render();
    }
  });
  render();
})();
