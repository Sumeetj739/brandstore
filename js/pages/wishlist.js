/* ============================================================
 * wishlist.js - "My wishlist" page: grid of hearted products
 * ------------------------------------------------------------
 * LOADED BY : wishlist.html
 * NEEDS     : BS.wish, BS.cart, BS.catalog (store.js); BSUI.card / empty / toast / href (ui.js)
 * DATA      : reads product ids from localStorage key bs:wish via BS.wish.products().
 *             "Move to bag" writes bs:cart (BS.cart.add) and removes the id from bs:wish.
 * FLOW      : 1. render() asks BS.wish.products() for the saved products
 *             2. empty -> friendly message; otherwise a product grid with two buttons per card
 *             3. one click listener on #wlRoot handles both buttons (event delegation)
 *             4. REMOVE -> BS.wish.remove(id) -> redraw
 *             5. MOVE TO BAG -> if the product has several sizes go to its page to pick one,
 *                otherwise BS.cart.add() + BS.wish.remove() -> redraw
 *             6. the heart on any card fires the "bs:wish" event, we redraw so the list stays current
 * ============================================================ */
(function () {
  'use strict';
  var root = document.getElementById('wlRoot'), I = BSUI.icon;
  // Draws the whole page content. Called at start and after every change.
  function render() {
    var list = BS.wish.products();
    if (!list.length) { root.innerHTML = BSUI.empty('heart', 'YOUR WISHLIST IS EMPTY', 'Add items that you like to your wishlist. Review them anytime and easily move them to the bag.', '<a class="btn btn-outline-brand" href="products.html">CONTINUE SHOPPING</a>'); return; }
    document.getElementById('wlCount').textContent = list.length + (list.length === 1 ? ' item' : ' items');
    root.innerHTML = '<div class="pgrid cols4">' + list.map(function (p) {
      return '<div class="pcol">' + BSUI.card(p, { sizes: false }) + '<div class="d-flex gap-2 mt-2"><button class="btn btn-outline-brand btn-sm flex-fill" type="button" data-move="' + BS.util.esc(p.id) + '">MOVE TO BAG</button><button class="btn btn-outline-dark btn-sm" type="button" data-rm="' + BS.util.esc(p.id) + '" aria-label="Remove">' + I('trash') + '</button></div></div>';
    }).join('') + '</div>';
  }
  // Delegated click handler: ONE listener on the container serves every button inside it,
  // even buttons created later by render(). closest() finds which button was clicked.
  root.addEventListener('click', function (e) {
    var m = e.target.closest('[data-move]'), r = e.target.closest('[data-rm]');
    if (r) { BS.wish.remove(r.dataset.rm); BSUI.toast('Removed from wishlist'); render(); return; }
    if (m) {
      var p = BS.catalog.byId(m.dataset.move); if (!p) return;
      // Several sizes -> the shopper must choose one, so send them to the product page.
      if (p.sizes.length > 1) { location.href = BSUI.href(p); return; }
      try { BS.cart.add(p.id, p.sizes[0], 1); BS.wish.remove(p.id); BSUI.toast('Moved to bag'); render(); } catch (er) { BSUI.toast(er.message, 'error'); }
    }
  });
  // store.js fires "bs:wish" whenever the wishlist changes (e.g. a heart is toggled on a card).
  window.addEventListener('bs:wish', function () { setTimeout(render, 0); });
  render();
})();
