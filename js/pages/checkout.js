/* ============================================================
 * checkout.js - CHECKOUT: choose address, pay (cash on delivery), place the order
 * ------------------------------------------------------------
 * LOADED BY : checkout.html
 * NEEDS     : BS.auth.require, BS.cart, BS.addrs, BS.orders, BS.summary, BSForms (js/forms.js), BSUI
 * DATA      : reads: bag lines, saved addresses, coupon (bs:coupon). writes: ONE order via BS.orders.place(), then clears the bag
 * FLOW
 *   1. Only logged-in shoppers may enter: BS.auth.require('user') redirects to login.html otherwise.
 *   2. render() draws: (1) delivery address list or the new-address form, (2) payment method, (3) summary.
 *      Only cash on delivery exists now. To add online payment you must integrate a payment gateway here.
 *   3. Address form submit -> BS.addrs.validate() -> BS.addrs.save() -> render().
 *   4. 'Place order' -> place(): checks an address is chosen, items are in stock, then calls BS.orders.place().
 *   5. After placing: BS.cart.clear(), coupon forgotten, redirect to order-success.html?id=<orderId>.
 *   The 1.1 second wait in place() is only a 'Processing...' feel, not a real payment step.
 * ============================================================ */
(function () {
  'use strict';
  var U = BS.util, esc = U.esc, money = U.money, I = BSUI.icon, root = document.getElementById('coRoot');
  /* Guard: logged-in shopper only (redirects to login.html?next=checkout.html style page otherwise). */
  var user = BS.auth.require('user'); if (!user) return;
  var lines = BS.cart.lines();
  if (!lines.length) { root.innerHTML = BSUI.empty('bag', 'Your bag is empty', 'Add items to your bag before checking out.', '<a class="btn btn-brand" href="products.html">Continue shopping</a>'); return; }

  var coupon = U.read('bs:coupon', null), pay = 'cod', addrId = null, adding = false, editing = null;

  /* addresses()/chosen(): the user's saved addresses and the one currently selected. */
  function addresses() { return BS.addrs.list(user.id); }
  function chosen() { var a = addresses(); return a.filter(function (x) { return x.id === addrId; })[0] || a.filter(function (x) { return x.isDefault; })[0] || a[0]; }

  /* addressSection(): address cards with 'Add new address', or the address form when adding/editing. */
  function addressSection() {
    var list = addresses(), cur = chosen();
    if (cur) addrId = cur.id;
    if (!list.length || adding || editing) {
      return '<div class="cb-p"><h3 class="h6 fw-bold mb-3">' + (editing ? 'Edit address' : 'Add new address') + '</h3>' + BSForms.addressForm(editing ? list.filter(function (a) { return a.id === editing; })[0] : { name: user.name, phone: user.phone }) + '</div>';
    }
    return '<div class="cb-p d-grid gap-3">' + list.map(function (a) { return BSForms.addressCard(a, { radio: true, selected: a.id === addrId, actions: true }); }).join('') + '<button type="button" class="btn btn-outline-dark align-self-start" id="addNew">' + I('plus') + ' Add new address</button></div>';
  }

  /* payPanel(): text of the payment box (cash on delivery only). */
  function payPanel() {
    return '<h3 class="h6 fw-bold">Cash on delivery</h3><p class="mb-1">Pay in cash or UPI when your order arrives.</p>' + (BSData.COD_FEE ? '<p class="small text-muted mb-0">A cash handling fee of ' + money(BSData.COD_FEE) + ' applies.</p>' : '');
  }

  /* summaryHtml(): price details from BS.summary(lines, coupon, pay) plus the Place order button. */
  function summaryHtml() {
    var s = BS.summary(lines, coupon, pay);
    return '<div class="card-b"><div class="cb-h">Order summary</div><div class="cb-p"><div class="d-grid gap-2 mb-3">' + lines.map(function (l) { return '<div class="d-flex gap-2 align-items-center"><img src="' + BS.catalog.thumb(l.p) + '" alt="" width="44" height="55" style="border-radius:4px;object-fit:cover"><div class="small flex-grow-1 text-truncate"><b>' + esc(l.p.brand) + '</b><br><span class="text-muted">' + esc(l.size) + ' &middot; Qty ' + l.qty + '</span></div><b class="small">' + money(l.total) + '</b></div>'; }).join('') + '</div>' +
      '<div class="sum-row"><span>Total MRP</span><span>' + money(s.mrp) + '</span></div><div class="sum-row"><span>Discount on MRP</span><span class="g">-' + money(s.productDiscount) + '</span></div>' +
      (s.couponDiscount ? '<div class="sum-row"><span>Coupon (' + esc(s.coupon.code) + ')</span><span class="g">-' + money(s.couponDiscount) + '</span></div>' : '') +
      '<div class="sum-row"><span>Delivery fee</span><span>' + (s.delivery ? money(s.delivery) : '<span class="g">FREE</span>') + '</span></div>' + (s.cod ? '<div class="sum-row"><span>COD fee</span><span>' + money(s.cod) + '</span></div>' : '') +
      '<div class="sum-row total"><span>Amount payable</span><span>' + money(s.total) + '</span></div>' + (s.savings ? '<div class="sum-save">You save ' + money(s.savings) + '</div>' : '') +
      '<button class="btn btn-brand w-100 btn-lg-x mt-3" id="placeOrder" type="button">' + (pay === 'cod' ? 'Place order' : 'Pay ' + money(s.total)) + '</button><p class="small text-muted text-center mt-2 mb-0">' + I('lock') + ' 100% secure checkout</p></div></div>' +
      '<a href="cart.html" class="small d-inline-block mt-2">' + I('left') + ' Edit bag</a>' +
      '<div class="sticky-co no-print"><div><small>Payable</small><b>' + money(s.total) + '</b></div><button type="button" class="btn btn-brand" id="placeOrder2">' + (pay === 'cod' ? 'PLACE ORDER' : 'PAY NOW') + '</button></div>';
  }

  /* render(): redraws the whole page from current state (address chosen, adding/editing flags). */
  function render(keepPay) {
    root.innerHTML = '<div class="steps"><span class="on"><em>' + I('check') + '</em> Bag</span><hr><span class="cur"><em>2</em> Address &amp; payment</span><hr><span><em>3</em> Done</span></div><div class="cart-grid"><div>' +
      '<div class="card-b"><div class="cb-h"><span>' + I('pin') + ' 1. Delivery address</span></div>' + addressSection() + '</div>' +
      '<div class="card-b"><div class="cb-h"><span>' + I('card') + ' 2. Payment method</span></div><div class="cb-p"><form id="payForm" novalidate><div class="pay-tabs"><div class="tp">' + payPanel() + '</div></div></form></div></div></div>' +
      '<aside class="sticky-col" id="coSum">' + summaryHtml() + '</aside></div>';
    var af = document.getElementById('addrForm'); if (af) BSForms.digits(af, ['phone', 'pin']);
  }

  /* validatePay(): hook for validating payment fields. Nothing to check for cash on delivery. */
  function validatePay() {
    var f = document.getElementById('payForm'), err = {};
    BSUI.fieldError(f, err); return !Object.keys(err).length;
  }

  /* Delegated click handler: choose / edit / delete address, add new, cancel, place order. */
  root.addEventListener('click', function (e) {
    var t = e.target, el;
    if ((el = t.closest('[data-pay]'))) { pay = el.dataset.pay; document.querySelector('.pay-tabs .tp').innerHTML = payPanel(); document.querySelectorAll('[data-pay]').forEach(function (b) { b.classList.toggle('on', b === el); b.setAttribute('aria-selected', b === el); }); document.getElementById('coSum').innerHTML = summaryHtml(); return; }
    if (t.closest('#addNew')) { adding = true; render(); return; }
    if (t.closest('[data-cancel]')) { adding = false; editing = null; render(); return; }
    if ((el = t.closest('[data-edit]'))) { e.preventDefault(); editing = el.dataset.edit; render(); return; }
    if ((el = t.closest('[data-del]'))) { e.preventDefault(); var did = el.dataset.del; BSUI.confirm('Remove address?', 'This address will be deleted.', 'Remove').then(function (ok) { if (ok) { BS.addrs.remove(user.id, did); if (addrId === did) addrId = null; render(); } }); return; }
    if ((el = t.closest('.addr')) && !t.closest('button')) { addrId = el.dataset.id; document.querySelectorAll('.addr').forEach(function (a) { a.classList.toggle('on', a === el); }); return; }
    var po = t.closest('#placeOrder, #placeOrder2'); if (po) place(po);
  });
  /* Submit handler for the address form (validate -> save -> redraw). */
  root.addEventListener('submit', function (e) {
    var fid = e.target.getAttribute('id');
    if (fid === 'payForm') { e.preventDefault(); return; }
    if (fid !== 'addrForm') return; e.preventDefault();
    var a = BSForms.readAddress(e.target), er = BS.addrs.validate(a);
    if (Object.keys(er).length) { BSUI.fieldError(e.target, er); return; }
    var rec = BS.addrs.save(user.id, a); addrId = rec.id; adding = false; editing = null; BSUI.toast('Address saved'); render();
  });

  /* place(): the moment an order is created. Order of checks matters: address -> COD rule -> stock -> save. */
  function place(btn) {
    var a = chosen();
    if (!a) { BSUI.toast('Please add a delivery address', 'error'); var af = document.getElementById('addrForm'); if (!af) { adding = true; render(); } document.querySelector('.card-b').scrollIntoView({ behavior: 'smooth' }); return; }
    if (pay === 'cod') { var r = BS.pincode(a.pin); if (r.ok && !r.cod) { BSUI.toast('Cash on delivery is not available for your PIN code', 'error'); return; } }
    if (!validatePay()) return;
    lines = BS.cart.lines();
    if (lines.some(function (l) { return l.p.stock <= 0; })) { BSUI.toast('Some items are out of stock. Please update your bag.', 'error'); return; }
    BSUI.loading(btn, true, 'Processing...');
    setTimeout(function () {
      var o = BS.orders.place({ userId: user.id, lines: lines, address: a, payment: pay, coupon: coupon });
      BS.cart.clear(); try { localStorage.removeItem('bs:coupon'); } catch (e) { /* ignore */ }
      location.href = 'order-success.html?id=' + encodeURIComponent(o.id);
    }, 1100);
  }
  document.body.classList.add('has-sticky-co');
  render();
})();
