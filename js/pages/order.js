/* ============================================================
 * order.js - one order: tracking steps, items, address, price summary, print, cancel
 * ------------------------------------------------------------
 * LOADED BY : order.html  (linked from orders.js and order-success.js as order.html?id=<orderId>)
 * NEEDS     : BS.auth.require, BS.orders (get/status/label/STEPS/canCancel/cancel), BS.catalog, BSUI.confirm / toast
 * DATA      : reads the order from localStorage key bs:orders. Cancel writes it back via BS.orders.cancel().
 *             The status shown comes from BS.orders.status(): "placed" until a seller changes it.
 * FLOW      : 1. require a logged-in shopper; load the order by ?id= and check it is theirs
 *             2. render() draws the progress bar (Placed > Packed > Shipped > Out for delivery > Delivered)
 *                or a "Cancelled" bar, then items, address and the money summary
 *             3. Print button -> window.print() (print CSS hides the .no-print parts)
 *             4. Cancel button -> ask to confirm -> BS.orders.cancel() -> render() again
 * ============================================================ */
(function () {
  'use strict';
  var U = BS.util, esc = U.esc, money = U.money, I = BSUI.icon, root = document.getElementById('odRoot');
  var user = BS.auth.require('user'); if (!user) return;
  var o = BS.orders.get(U.qs().id);
  if (!o || o.userId !== user.id) { root.innerHTML = BSUI.empty('box', 'Order not found', 'We could not find this order in your account.', '<a class="btn btn-brand" href="orders.html">My orders</a>'); return; }
  // Put the order number in the browser tab title.
  document.title = 'Order ' + o.id + ' | Brandstore';
  // Redraws the page. It re-reads the order each time so a cancel shows up immediately.
  function render() {
    o = BS.orders.get(o.id);
    var st = BS.orders.status(o), idx = -1, steps = BS.orders.STEPS, s = o.summary;
    steps.forEach(function (x, i) { if (x.key === st) idx = i; }); // idx = position of current step; steps up to idx are "done"
    var track = st === 'cancelled'
      ? '<div class="track"><div class="track-s done"><i>' + I('check') + '</i><br>Order placed</div><div class="track-s cancel done"><i>' + I('x') + '</i><br>Cancelled' + (o.cancelledAt ? '<br><small class="text-muted">' + U.fmtDate(o.cancelledAt) + '</small>' : '') + '</div></div>'
      : '<div class="track">' + steps.map(function (x, i) { return '<div class="track-s ' + (i <= idx ? 'done' : '') + '"><i>' + (i <= idx ? I('check') : '') + '</i><br>' + x.label + '</div>'; }).join('') + '</div>';
    root.innerHTML = '<nav class="crumbs no-print"><a href="index.html">Home</a><span class="sep">/</span><a href="orders.html">Orders</a><span class="sep">/</span><b>' + esc(o.id) + '</b></nav>' +
      '<div class="invoice"><div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3"><h1 class="page-h mb-0">Order #' + esc(o.id) + ' <small>Placed on ' + U.fmtDate(o.createdAt, true) + '</small></h1><div class="d-flex gap-2 no-print"><button class="btn btn-outline-dark btn-sm" type="button" id="print">' + I('printer') + ' Invoice</button>' + (BS.orders.canCancel(o) ? '<button class="btn btn-outline-brand btn-sm" type="button" id="cancel">Cancel order</button>' : '') + '</div></div>' +
      '<div class="card-b mb-3"><div class="cb-p"><div class="d-flex justify-content-between flex-wrap gap-2 mb-3"><span class="st ' + st + '">' + esc(BS.orders.label(st)) + '</span>' + (st !== 'cancelled' && st !== 'delivered' ? '<span class="small text-muted">Estimated delivery: <b>' + U.fmtDate(o.eta, true) + '</b></span>' : '') + '</div>' + track + '</div></div>' +
      '<div class="card-b mb-3"><div class="cb-h">Items (' + o.items.length + ')</div>' + o.items.map(function (it) { var p = BS.catalog.byId(it.pid); var img = p ? BS.catalog.thumb(p) : BSArt.uri('tshirt', { color: '#c8ccd2', seed: 1 }); return '<div class="ord-i"><img src="' + img + '" alt="" width="72" height="90"><div><b>' + esc(it.brand) + '</b><div class="text-muted">' + esc(it.name) + '</div><div class="small text-muted">Size: ' + esc(it.size) + ' &middot; Qty: ' + it.qty + ' &middot; ' + money(it.price) + ' each</div></div><div class="fw-bold">' + money(it.price * it.qty) + '</div></div>'; }).join('') + '</div>' +
      '<div class="row g-3"><div class="col-md-6"><div class="card-b h-100"><div class="cb-h">Delivery address</div><div class="cb-p"><b>' + esc(o.address.name) + '</b><br>' + esc(o.address.line1) + (o.address.landmark ? ', ' + esc(o.address.landmark) : '') + '<br>' + esc(o.address.city) + ', ' + esc(o.address.state) + ' - ' + esc(o.address.pin) + '<br>Mobile: ' + esc(o.address.phone) + '<hr><b>Payment:</b> ' + ({ upi: 'UPI', card: 'Card', nb: 'Net banking', cod: 'Cash on delivery' }[o.payment] || esc(o.payment)) + '</div></div></div>' +
      '<div class="col-md-6"><div class="card-b h-100"><div class="cb-h">Order summary</div><div class="cb-p"><div class="sum-row"><span>Total MRP</span><span>' + money(s.mrp) + '</span></div><div class="sum-row"><span>Discount on MRP</span><span class="g">-' + money(s.productDiscount) + '</span></div>' + (s.couponDiscount ? '<div class="sum-row"><span>Coupon (' + esc(o.coupon) + ')</span><span class="g">-' + money(s.couponDiscount) + '</span></div>' : '') + '<div class="sum-row"><span>Delivery</span><span>' + (s.delivery ? money(s.delivery) : 'FREE') + '</span></div>' + (s.cod ? '<div class="sum-row"><span>COD fee</span><span>' + money(s.cod) + '</span></div>' : '') + '<div class="sum-row total"><span>Total</span><span>' + money(s.total) + '</span></div></div></div></div></div>' +
      '<p class="small text-muted mt-3">Need help with this order? <a class="text-brand fw-600" href="contact.html">Contact support</a> or read our <a class="text-brand fw-600" href="returns.html">return policy</a>.</p></div>';
    // Buttons are created by the innerHTML above, so their listeners are attached after it.
    var pr = document.getElementById('print'); if (pr) pr.addEventListener('click', function () { window.print(); });
    var c = document.getElementById('cancel'); if (c) c.addEventListener('click', function () {
      // BSUI.confirm() returns a Promise: it resolves to true when the user clicks the red button.
      BSUI.confirm('Cancel this order?', 'Your refund (if paid online) will be processed in 5-7 working days.', 'Yes, cancel').then(function (ok) { if (ok) { try { BS.orders.cancel(o.id, user.id); BSUI.toast('Order cancelled'); } catch (e) { BSUI.toast(e.message, 'error'); } render(); } });
    });
  }
  render();
})();
