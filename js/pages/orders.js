/* ============================================================
 * orders.js - "My orders" list with filter tabs, search box and quick cancel
 * ------------------------------------------------------------
 * LOADED BY : orders.html
 * NEEDS     : BS.auth.require, BS.orders (list/status/label/canCancel/cancel), BS.catalog, BSUI, BSArt
 * DATA      : reads this user's orders from localStorage key bs:orders (newest first).
 *             Cancel writes bs:orders via BS.orders.cancel().
 * FLOW      : 1. require a logged-in shopper (else redirect to login.html)
 *             2. render() filters the list by the active tab (all / active / delivered / cancelled) and by search text
 *             3. each order is drawn by card(); "View details" links to order.html?id=...
 *             4. tab click changes `filter`; typing in the search box changes `q`; both call render() again
 *             5. Cancel -> confirm dialog -> BS.orders.cancel() -> render()
 * ============================================================ */
(function () {
  'use strict';
  var U = BS.util, esc = U.esc, money = U.money, I = BSUI.icon, root = document.getElementById('ordRoot');
  var user = BS.auth.require('user'); if (!user) return;
  // Page state: which tab is active and the lower-case search text. render() reads both.
  var filter = 'all', q = '';

  // Picture of an ordered item. If the product was deleted since, fall back to a grey drawn T-shirt.
  function itemImg(it) { var p = BS.catalog.byId(it.pid); return p ? BS.catalog.thumb(p) : BSArt.uri('tshirt', { color: '#c8ccd2', seed: 1 }); }
  // Builds the HTML of ONE order card. esc() protects against HTML injection from stored text.
  function card(o) {
    var st = BS.orders.status(o), label = BS.orders.label(st);
    return '<article class="ord"><div class="ord-h"><div>ORDER PLACED<b>' + U.fmtDate(o.createdAt) + '</b></div><div>TOTAL<b>' + money(o.summary.total) + '</b></div><div>SHIP TO<b>' + esc(o.address.name) + '</b></div><div>ORDER # <b>' + esc(o.id) + '</b></div>' +
      '<div class="ms-auto"><a class="btn btn-sm btn-outline-dark" href="order.html?id=' + encodeURIComponent(o.id) + '">View details</a>' + (BS.orders.canCancel(o) ? '<button class="btn btn-sm btn-outline-brand" type="button" data-cancel="' + esc(o.id) + '">Cancel</button>' : '') + '</div></div>' +
      '<div class="px-3 pt-2"><span class="st ' + st + '">' + esc(label) + '</span>' + (st !== 'cancelled' && st !== 'delivered' ? ' <span class="text-muted small ms-2">Arriving by ' + U.fmtDate(o.eta, true) + '</span>' : '') + '</div>' +
      o.items.map(function (it) { return '<div class="ord-i"><a href="product.html?id=' + encodeURIComponent(it.pid) + '"><img src="' + itemImg(it) + '" alt="" loading="lazy" width="72" height="90"></a><div><b>' + esc(it.brand) + '</b><div class="text-muted">' + esc(it.name) + '</div><div class="small text-muted">Size: ' + esc(it.size) + ' &middot; Qty: ' + it.qty + '</div></div><div class="fw-bold">' + money(it.price * it.qty) + '</div></div>'; }).join('') + '</article>';
  }
  // Redraws the list. Search box is rebuilt each time, so focus + cursor are restored after typing.
  function render() {
    var all = BS.orders.list(user.id);
    if (!all.length) { root.innerHTML = BSUI.empty('box', 'No orders yet', 'When you place an order it will show up here.', '<a class="btn btn-brand" href="products.html">Start shopping</a>'); return; }
    var list = all.filter(function (o) {
      var s = BS.orders.status(o);
      if (filter === 'active' && (s === 'delivered' || s === 'cancelled')) return false;
      if (filter === 'delivered' && s !== 'delivered') return false;
      if (filter === 'cancelled' && s !== 'cancelled') return false;
      if (q) { var h = (o.id + ' ' + o.items.map(function (i) { return i.name + ' ' + i.brand; }).join(' ')).toLowerCase(); if (h.indexOf(q) < 0) return false; }
      return true;
    });
    root.innerHTML = '<div class="d-flex flex-wrap gap-2 justify-content-between mb-3"><div class="tab-nav mb-0 border-0">' + [['all', 'All'], ['active', 'In progress'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']].map(function (t) { return '<button type="button" data-f="' + t[0] + '" class="' + (filter === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><input class="form-control" style="max-width:280px" id="oq" type="search" placeholder="Search orders" value="' + esc(q) + '" aria-label="Search orders"></div>' +
      (list.length ? list.map(card).join('') : '<p class="text-center text-muted py-5">No orders match your filter.</p>');
    var oq = document.getElementById('oq'); oq.addEventListener('input', function () { q = oq.value.trim().toLowerCase(); var pos = oq.selectionStart; render(); var n = document.getElementById('oq'); n.focus(); n.setSelectionRange(pos, pos); });
  }
  // Delegated click handler for the filter tabs and the Cancel buttons.
  root.addEventListener('click', function (e) {
    var f = e.target.closest('[data-f]'); if (f) { filter = f.dataset.f; render(); return; }
    var c = e.target.closest('[data-cancel]'); if (c) {
      BSUI.confirm('Cancel this order?', 'Your refund (if paid online) will be processed in 5-7 working days.', 'Yes, cancel').then(function (ok) {
        if (!ok) return; try { BS.orders.cancel(c.dataset.cancel, user.id); BSUI.toast('Order cancelled'); } catch (er) { BSUI.toast(er.message, 'error'); } render();
      });
    }
  });
  render();
})();
