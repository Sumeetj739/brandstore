/* ============================================================
 * cart.js - THE SHOPPING BAG page
 * ------------------------------------------------------------
 * LOADED BY : cart.html (the page itself is an empty <div id="cartRoot">)
 * NEEDS     : BS.cart, BS.coupons, BS.summary, BS.wish, BSUI
 * DATA      : reads the bag with BS.cart.lines() (saved in bs:cart); the applied coupon code is kept in localStorage key bs:coupon; nothing is sent anywhere
 * FLOW
 *   1. render() asks BS.cart.lines() for the items. No items -> friendly empty state.
 *   2. Otherwise it draws: delivery progress bar, the item list, coupon box and PRICE DETAILS (BS.summary does the maths).
 *   3. Buttons use data-attributes (data-remove, data-move, data-apply ...) and ONE delegated click handler at the bottom reacts to them.
 *   4. Qty / size selects use a change handler -> BS.cart.setQty / changeSize -> render() again.
 *   5. 'PLACE ORDER' -> if not logged in as a shopper go to login.html?next=checkout.html, else checkout.html.
 *   On phones a fixed bar (.sticky-co) repeats the total + button; body.has-sticky-co makes room for it.
 * ============================================================ */
(function () {
  'use strict';
  var U = BS.util, esc = U.esc, money = U.money, I = BSUI.icon, root = document.getElementById('cartRoot');
  /* COUPON_KEY: where the chosen coupon code is remembered between cart and checkout pages. */
  var COUPON_KEY = 'bs:coupon';
  /* getCoupon/setCoupon: read or save the applied coupon code. */
  function getCoupon() { return U.read(COUPON_KEY, null); }
  function setCoupon(c) { try { if (c) localStorage.setItem(COUPON_KEY, JSON.stringify(c)); else localStorage.removeItem(COUPON_KEY); } catch (e) { /* ignore */ } }
  var msg = '', msgOk = false;

  /* summaryHtml(): the right-hand column - coupon box (only when coupons exist) and the PRICE DETAILS table built from BS.summary(). */
  function summaryHtml(s, lines) {
    var cp = getCoupon();
    var couponBox = !BS.coupons.list.length && !cp ? '' : '<div class="card-b"><div class="cb-p"><h2 class="sum-h">Coupons</h2>' +
      (cp && s.coupon && s.coupon.ok
        ? '<div class="d-flex justify-content-between align-items-center"><span class="fw-bold">' + I('tag') + ' ' + esc(cp) + ' applied</span><button class="btn btn-sm btn-link text-danger p-0" type="button" id="rmCoupon">Remove</button></div>'
        : '<form class="coupon-in" id="couponForm" novalidate><input class="form-control" id="couponIn" placeholder="Enter coupon code" maxlength="20" aria-label="Coupon code"><button class="btn btn-outline-dark" type="submit">APPLY</button></form>') +
      '<div class="coupon-msg ' + (msgOk ? 'ok' : 'bad') + '" role="status">' + esc(msg) + '</div>' +
      '<ul class="coupon-list">' + BS.coupons.list.map(function (c) { return '<li><div><b>' + c.code + '</b><small>' + esc(c.title) + ' - ' + esc(c.desc) + '</small></div><button type="button" data-apply="' + c.code + '">Apply</button></li>'; }).join('') + '</ul></div></div>';
    return couponBox +
      '<div class="card-b"><div class="cb-p"><h2 class="sum-h">Price details (' + s.items + ' item' + (s.items > 1 ? 's' : '') + ')</h2>' +
      '<div class="sum-row"><span>Total MRP</span><span>' + money(s.mrp) + '</span></div>' +
      '<div class="sum-row"><span>Discount on MRP</span><span class="g">-' + money(s.productDiscount) + '</span></div>' +
      (s.couponDiscount ? '<div class="sum-row"><span>Coupon discount</span><span class="g">-' + money(s.couponDiscount) + '</span></div>' : '') +
      '<div class="sum-row"><span>Delivery fee</span><span>' + (s.delivery ? money(s.delivery) : '<span class="g">FREE</span>') + '</span></div>' +
      '<div class="sum-row total"><span>Total amount</span><span>' + money(s.total) + '</span></div>' +
      (s.savings ? '<div class="sum-save">You will save ' + money(s.savings) + ' on this order</div>' : '') +
      '<button type="button" class="btn btn-brand w-100 btn-lg-x mt-3" id="placeBtn">Place order</button>' +
      '<p class="small text-muted text-center mt-2 mb-0">' + I('lock') + ' Safe and secure payments</p></div></div>';
  }

  /* lineHtml(): HTML of ONE bag row (photo, size/qty selects, price, remove / move to wishlist). */
  function lineHtml(l) {
    var p = l.p, opts = '';
    for (var q = 1; q <= Math.min(BS.cart.MAXQ, Math.max(p.stock, l.qty)); q++) opts += '<option value="' + q + '"' + (q === l.qty ? ' selected' : '') + '>' + q + '</option>';
    var sizeSel = p.sizes.length > 1 ? '<select class="form-select" data-size-sel aria-label="Size">' + p.sizes.map(function (s) { return '<option' + (s === l.size ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>' : '<span class="badge-soft">' + esc(l.size) + '</span>';
    return '<div class="line" data-pid="' + esc(p.id) + '" data-size="' + esc(l.size) + '"><a class="line-img" href="' + BSUI.href(p) + '"><img src="' + BS.catalog.thumb(p) + '" alt="' + esc(p.name) + '" width="110" height="138"></a>' +
      '<div><div class="line-b">' + esc(p.brand) + '</div><div class="line-n">' + esc(p.name) + '</div><div class="line-opts"><label class="visually-hidden">Size</label>' + sizeSel + '<label class="visually-hidden">Quantity</label><select class="form-select" data-qty aria-label="Quantity">' + opts + '</select></div>' +
      (p.stock <= 0 ? '<div class="stock-low">Out of stock - please remove to continue</div>' : p.stock <= 5 ? '<div class="stock-low">Only ' + p.stock + ' left</div>' : '') +
      '<div class="line-ret"><b>14 days</b> return available</div><div class="line-acts"><button type="button" data-remove>' + I('trash') + ' Remove</button><button type="button" data-move>' + I('heart') + ' Move to wishlist</button></div></div>' +
      '<div class="line-t">' + BSUI.priceHtml({ price: l.total, mrp: l.mrpTotal, discount: p.discount }) + '</div></div>';
  }

  /* render(): the single place that draws the page. Every user action ends by calling render() again (simple, no framework). */
  function render() {
    var lines = BS.cart.lines();
    if (!lines.length) {
      document.body.classList.remove('has-sticky-co');
      root.innerHTML = BSUI.empty('bag', 'Your bag is empty', 'There is nothing in your bag. Let\'s add some items.', '<a class="btn btn-outline-brand" href="products.html">CONTINUE SHOPPING</a> <a class="btn btn-outline-dark" href="wishlist.html">ADD FROM WISHLIST</a>');
      return;
    }
    var cp = getCoupon(), s = BS.summary(lines, cp);
    if (cp && s.coupon && !s.coupon.ok) { setCoupon(null); msg = s.coupon.msg; msgOk = false; s = BS.summary(lines, null); }
    var pct = Math.min(100, Math.round((s.subtotal - s.couponDiscount) / s.freeAt * 100));
    root.innerHTML = '<div class="steps" aria-label="Checkout progress"><span class="cur"><em>1</em> Bag</span><hr><span><em>2</em> Address &amp; payment</span><hr><span><em>3</em> Done</span></div>' +
      '<div class="cart-grid"><div><div class="card-b"><div class="ship-bar">' + (s.toFree > 0 ? I('truck') + ' Add items worth <b>' + money(s.toFree) + '</b> more for <b>FREE delivery</b>' : I('checkc') + ' <b>Yay!</b> You have unlocked <b>FREE delivery</b>') + '<div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="cb-h"><span>' + s.items + ' item' + (s.items > 1 ? 's' : '') + ' in your bag</span><button class="btn btn-sm btn-link text-muted p-0" type="button" id="clearBag">Clear bag</button></div>' + lines.map(lineHtml).join('') + '</div>' +
      '<a class="btn btn-outline-dark mt-3" href="products.html">' + I('left') + ' Continue shopping</a></div><aside class="sticky-col">' + summaryHtml(s, lines) + '</aside></div>';
    var bad = lines.some(function (l) { return l.p.stock <= 0; });
    root.insertAdjacentHTML('beforeend', '<div class="sticky-co no-print"><div><small>Total</small><b>' + money(s.total) + '</b></div><button type="button" class="btn btn-brand" id="placeBtn2">PLACE ORDER</button></div>');
    document.body.classList.add('has-sticky-co');
    if (bad) { document.getElementById('placeBtn').disabled = true; document.getElementById('placeBtn2').disabled = true; }
  }

  /* lineOf(): from any clicked element find which bag row (product id + size) it belongs to. */
  function lineOf(el) { var ln = el.closest('.line'); return ln && { pid: ln.dataset.pid, size: ln.dataset.size }; }
  /* ONE delegated click handler for the whole bag (works even after render() replaces the HTML). */
  root.addEventListener('click', function (e) {
    var t = e.target, l = lineOf(t);
    if (t.closest('[data-remove]') && l) { BS.cart.remove(l.pid, l.size); BSUI.toast('Item removed from bag'); render(); return; }
    if (t.closest('[data-move]') && l) { if (!BS.wish.has(l.pid)) BS.wish.toggle(l.pid); BS.cart.remove(l.pid, l.size); BSUI.toast('Moved to wishlist'); render(); return; }
    if (t.closest('#clearBag')) { BSUI.confirm('Clear bag?', 'All items will be removed from your bag.', 'Clear').then(function (ok) { if (ok) { BS.cart.clear(); render(); } }); return; }
    var ap = t.closest('[data-apply]'); if (ap) { applyCode(ap.dataset.apply); return; }
    if (t.closest('#rmCoupon')) { setCoupon(null); msg = ''; render(); return; }
    if (t.closest('#placeBtn, #placeBtn2')) {
      var u = BS.auth.current();
      if (!u || u.role !== 'user') { location.href = 'login.html?next=checkout.html'; return; }
      location.href = 'checkout.html';
    }
  });
  root.addEventListener('change', function (e) {
    var l = lineOf(e.target); if (!l) return;
    if (e.target.matches('[data-qty]')) BS.cart.setQty(l.pid, l.size, +e.target.value);
    else if (e.target.matches('[data-size-sel]')) BS.cart.changeSize(l.pid, l.size, e.target.value);
    render();
  });
  root.addEventListener('submit', function (e) {
    if (e.target.id !== 'couponForm') return; e.preventDefault(); applyCode(document.getElementById('couponIn').value);
  });
  /* applyCode(): asks BS.coupons.eval(); on success remembers the code so checkout can reuse it. */
  function applyCode(code) {
    var lines = BS.cart.lines(), sub = lines.reduce(function (n, l) { return n + l.total; }, 0), r = BS.coupons.eval(code, sub);
    msg = r.msg; msgOk = r.ok; if (r.ok) setCoupon(r.code);
    render();
  }
  window.addEventListener('bs:cart', function () { /* other tab */ });
  render();
})();
