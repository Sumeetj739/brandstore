/* ============================================================
 * seller-dashboard.js - SELLER HOME: products and orders
 * ------------------------------------------------------------
 * LOADED BY : seller/dashboard.html
 * NEEDS     : BS.auth.require, BS.seller, BS.orders, BSUI
 * DATA      : products: BS.seller.mine(sellerId); orders: BS.orders.forSeller(sellerId); status changes: BS.orders.setStatus()
 * FLOW
 *   1. Guard: BS.auth.require('seller','../') - not logged in as seller -> seller/login.html.
 *   2. If the seller is not approved yet, a yellow (pending) or red (rejected/suspended) banner is shown with the admin's reason.
 *   3. Four KPI boxes, then two tabs. Products tab: search, edit, view, delete. Orders tab: a status dropdown per order.
 *   4. Changing an order's status calls BS.orders.setStatus(); the shopper sees it on their order page.
 * ============================================================ */
(function () {
  'use strict';
  var U = BS.util, esc = U.esc, money = U.money, I = BSUI.icon, root = document.getElementById('sdRoot');
  var me = BS.auth.require('seller', '../'); if (!me) return;
  /* State of the page: which tab is open and the search text. */
  var tab = 'products', q = '';

  /* render(): the one function that draws the page; every action ends by calling it again. */
  function render() {
    var prods = BS.seller.mine(me.id), ords = BS.orders.forSeller(me.id);
    var revenue = 0, units = 0;
    ords.forEach(function (o) { if (o.status !== 'cancelled') o.items.forEach(function (i) { if (i.seller === me.id) { revenue += i.price * i.qty; units += i.qty; } }); });
    var low = prods.filter(function (p) { return p.stock <= 5; }).length;
    var k = function (ic, v, l) { return '<div class="kpi"><div class="ic">' + I(ic) + '</div><div><b>' + v + '</b><span>' + l + '</span></div></div>'; };
    /* Verification banner: status is 'approved', 'pending', 'rejected' or 'suspended' (set by the admin). */
    var vs = BS.seller.status(me.id), banner = '';
    if (vs.status === 'pending') banner = '<div class="alert alert-warning" role="status"><b>Verification pending.</b> Our team is reviewing your seller account. You can add products once it is approved.</div>';
    else if (vs.status === 'rejected' || vs.status === 'suspended') banner = '<div class="alert alert-danger" role="alert"><b>Your seller account is ' + vs.status + '.</b> ' + esc(vs.note || 'Please contact support.') + '</div>';
    var body;
    if (tab === 'products') {
      var list = prods.filter(function (p) { return !q || (p.name + ' ' + p.brand).toLowerCase().indexOf(q) > -1; });
      body = '<div class="d-flex flex-wrap gap-2 justify-content-between mb-3"><input id="sq" type="search" class="form-control" style="max-width:300px" placeholder="Search your products" value="' + esc(q) + '" aria-label="Search your products"><a class="btn btn-brand" href="product-form.html">' + I('plus') + ' Add product</a></div>' +
        (prods.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Image</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th class="text-end">Actions</th></tr></thead><tbody>' + list.map(function (p) {
          return '<tr><td><img src="' + BS.catalog.thumb(p) + '" alt="" width="46" height="58"></td><td><b>' + esc(p.brand) + '</b><br><span class="text-muted">' + esc(p.name) + '</span></td><td>' + esc(p.category) + '</td><td>' + money(p.price) + '<br><s class="text-muted small">' + money(p.mrp) + '</s></td><td>' + (p.stock <= 5 ? '<span class="badge text-bg-danger">' + p.stock + ' left</span>' : p.stock) + '</td><td class="text-end text-nowrap"><a class="btn btn-sm btn-outline-dark" href="product-form.html?id=' + encodeURIComponent(p.id) + '" aria-label="Edit ' + esc(p.name) + '">' + I('edit') + '</a> <a class="btn btn-sm btn-outline-dark" target="_blank" rel="noopener" href="../product.html?id=' + encodeURIComponent(p.id) + '" aria-label="View">' + I('eye') + '</a> <button class="btn btn-sm btn-outline-danger" type="button" data-del="' + esc(p.id) + '" aria-label="Delete ' + esc(p.name) + '">' + I('trash') + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' + (list.length ? '' : '<p class="text-center text-muted py-4">No products match your search.</p>') : BSUI.empty('tag', 'No products yet', 'Add your first product and it will appear on the storefront instantly.', '<a class="btn btn-brand" href="product-form.html">Add product</a>'));
    } else {
      body = ords.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Customer</th><th>Status</th><th>Update</th></tr></thead><tbody>' + ords.map(function (o) {
        var st = BS.orders.status(o), mine = o.items.filter(function (i) { return i.seller === me.id; });
        return '<tr><td><b>' + esc(o.id) + '</b></td><td>' + U.fmtDate(o.createdAt) + '</td><td>' + mine.map(function (i) { return esc(i.name) + ' x' + i.qty; }).join('<br>') + '</td><td>' + esc(o.address.name) + '<br><span class="small text-muted">' + esc(o.address.city) + '</span></td><td><span class="st ' + st + '">' + esc(BS.orders.label(st)) + '</span></td><td>' +
          (st === 'cancelled' ? '-' : '<select class="form-select form-select-sm" data-status="' + esc(o.id) + '" aria-label="Order status">' + BS.orders.STEPS.map(function (s) { return '<option value="' + s.key + '"' + (s.key === st ? ' selected' : '') + '>' + s.label + '</option>'; }).join('') + '</select>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : BSUI.empty('box', 'No orders yet', 'Orders containing your products will show up here.');
    }
    root.innerHTML = banner + '<div class="d-flex flex-wrap justify-content-between align-items-center mb-3"><h1 class="page-h mb-0">Welcome, ' + esc(me.name.split(' ')[0]) + ' <small>' + esc(me.store || '') + '</small></h1></div><div class="kpis">' + k('tag', prods.length, 'Products listed') + k('box', ords.length, 'Orders received') + k('wallet', money(revenue), 'Revenue (' + units + ' units)') + k('info', low, 'Low stock items') + '</div>' +
      '<div class="tab-nav" role="tablist"><button type="button" role="tab" data-tab="products" class="' + (tab === 'products' ? 'on' : '') + '">Products</button><button type="button" role="tab" data-tab="orders" class="' + (tab === 'orders' ? 'on' : '') + '">Orders</button></div>' + body;
    var sq = document.getElementById('sq'); if (sq) sq.addEventListener('input', function () { q = sq.value.trim().toLowerCase(); var pos = sq.selectionStart; render(); var n = document.getElementById('sq'); n.focus(); n.setSelectionRange(pos, pos); });
  }
  /* Click handler: tab switch and delete (asks for confirmation first). */
  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; render(); return; }
    var d = e.target.closest('[data-del]'); if (d) BSUI.confirm('Delete this product?', 'It will be removed from the storefront. This cannot be undone.', 'Delete').then(function (ok) { if (ok) { BS.seller.remove(me.id, d.dataset.del); BSUI.toast('Product deleted'); render(); } });
  });
  /* Change handler: the order status dropdown. */
  root.addEventListener('change', function (e) { var s = e.target.closest('[data-status]'); if (s) { BS.orders.setStatus(s.dataset.status, s.value); BSUI.toast('Order status updated'); render(); } });
  render();
})();
