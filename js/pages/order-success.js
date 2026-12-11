/* ============================================================
 * order-success.js - "Order placed" confirmation page
 * ------------------------------------------------------------
 * LOADED BY : order-success.html   (checkout.js redirects here: order-success.html?id=<orderId>)
 * NEEDS     : BS.auth.require, BS.orders.get, BS.util (qs, esc, money), BSUI.icon / empty
 * DATA      : reads ONE order from localStorage key bs:orders using the ?id= value in the address bar.
 *             Writes nothing.
 * FLOW      : 1. BS.auth.require('user') - not logged in? redirect to login.html and stop
 *             2. BS.orders.get(id) - missing order, or one that belongs to someone else? show "not found"
 *             3. otherwise draw the green tick, order id, amount, and a "Track order" link to order.html?id=...
 * ============================================================ */
(function () {
  'use strict';
  var U = BS.util, esc = U.esc, money = U.money, I = BSUI.icon, root = document.getElementById('osRoot');
  // Guard: only logged-in shoppers may see this page (require() redirects to login otherwise).
  var user = BS.auth.require('user'); if (!user) return;
  // U.qs() = the query string as an object, so U.qs().id is the ?id=... value.
  var o = BS.orders.get(U.qs().id);
  // Security check: an order must belong to the logged-in user, never show other people's orders.
  if (!o || o.userId !== user.id) { root.innerHTML = BSUI.empty('box', 'Order not found', '', '<a class="btn btn-brand" href="orders.html">My orders</a>'); return; }
  root.innerHTML = '<div class="steps"><span class="on"><em>' + I('check') + '</em> Bag</span><hr><span class="on"><em>' + I('check') + '</em> Address &amp; payment</span><hr><span class="cur"><em>3</em> Done</span></div>' +
    '<div class="success"><div class="tick">' + I('check') + '</div><h1 class="h3 fw-bold">Order placed successfully!</h1><p class="text-muted">Thank you, ' + esc(user.name.split(' ')[0]) + '. We have sent the confirmation to <b>' + esc(user.email) + '</b>.</p>' +
    '<div class="card-b text-start my-4"><div class="cb-p"><div class="sum-row"><span>Order ID</span><b>' + esc(o.id) + '</b></div><div class="sum-row"><span>Amount ' + (o.payment === 'cod' ? 'to pay' : 'paid') + '</span><b>' + money(o.summary.total) + '</b></div><div class="sum-row"><span>Payment</span><span>' + ({ upi: 'UPI', card: 'Card', nb: 'Net banking', cod: 'Cash on delivery' }[o.payment]) + '</span></div><div class="sum-row"><span>Delivering to</span><span class="text-end">' + esc(o.address.name) + ', ' + esc(o.address.city) + ' - ' + esc(o.address.pin) + '</span></div><div class="sum-row"><span>Estimated delivery</span><b class="text-success">' + U.fmtDate(o.eta, true) + '</b></div></div></div>' +
    '<div class="d-flex gap-2 justify-content-center flex-wrap"><a class="btn btn-brand" href="order.html?id=' + encodeURIComponent(o.id) + '">Track order</a><a class="btn btn-outline-dark" href="products.html">Continue shopping</a></div></div>';
  // Remove the page's top title block so only the success card shows.
  var t = document.getElementById('osTop'); if (t) t.remove();
})();
