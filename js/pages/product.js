/* ============================================================
 * product.js - PRODUCT DETAIL page
 * ------------------------------------------------------------
 * LOADED BY : product.html?id=<product id>
 * NEEDS     : BS.catalog, BS.cart, BS.wish, BS.reviews, BS.recent, BS.pincode, BSUI
 * DATA      : reads one product with BS.catalog.byId(id). writes: BS.cart.add (bag), BS.wish.toggle (wishlist), BS.addReview (review), BS.recent.push
 * FLOW
 *   1. The id is read from the URL. Unknown id (or product of a seller that is not approved) -> 'Product not found'.
 *   2. html() builds the page: photo gallery (swipe on phone, thumbnails + zoom on desktop), price, size picker,
 *      Add to bag / Wishlist buttons, delivery PIN check, details table, reviews.
 *   3. Choosing a size remembers it in the variable 'size'. add() refuses to continue until a size is chosen, then
 *      calls BS.cart.add(id, size) and shows a toast.
 *   4. The PIN box calls BS.pincode() which only checks the format and shows the estimate from js/config.js.
 *   5. Reviews: only logged-in SHOPPERS can submit; stars + text go to BS.addReview(). 'Verified buyer' appears if they bought it.
 *   6. The page title and meta description are updated for SEO.
 * ============================================================ */
(function () {
  'use strict';
  var C = BS.catalog, U = BS.util, esc = U.esc, money = U.money, I = BSUI.icon;
  var id = U.qs().id, p = id && C.byId(id), root = document.getElementById('pdpRoot');

  if (!p) {
    root.innerHTML = BSUI.empty('search', 'Product not found', 'This product may have been removed or the link is incorrect.', '<a class="btn btn-brand" href="products.html">Continue shopping</a>');
    return;
  }
  /* Remember this product in 'Recently viewed' (shown on the home page and below). */
  BS.recent.push(p.id);
  var cat = C.catById[p.cat], top = C.topById[p.top];
  var imgs = C.images(p, 4), size = p.sizes.length === 1 ? p.sizes[0] : null;
  document.title = p.brand + ' ' + p.name + ' | Brandstore';
  var md = document.querySelector('meta[name=description]'); if (md) md.setAttribute('content', (p.brand + ' ' + p.name + ' - ' + p.description).slice(0, 155));

  // structured data for search engines
  try {
    var ld = document.createElement('script'); ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, brand: { '@type': 'Brand', name: p.brand }, description: p.description, sku: p.id, color: p.color,
      aggregateRating: p.ratingCount ? { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.ratingCount } : undefined,
      offers: { '@type': 'Offer', priceCurrency: 'INR', price: p.price, availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } });
    document.head.appendChild(ld);
  } catch (e) { /* ignore */ }

  /* sizeChart: show the size-chart link only for letter sizes (XS-XXL). */
  var sizeChart = /^(XS|S|M|L|XL|XXL)$/.test(p.sizes[0] || '');
  var inBag = function () { return BS.cart.raw().some(function (l) { return l.pid === p.id; }); };

  /* html(): returns the whole page markup as one string (everything user-provided goes through esc()). */
  function html() {
    var wished = BS.wish.has(p.id), low = p.stock > 0 && p.stock <= 5;
    return '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span class="sep">/</span><a href="products.html?top=' + p.top + '">' + esc(top.name) + '</a><span class="sep">/</span><a href="products.html?cat=' + p.cat + '">' + esc(cat.name) + '</a><span class="sep">/</span><b>' + esc(p.brand) + '</b></nav>' +
      '<div class="pdp"><div class="gal"><div class="gal-th" role="tablist" aria-label="Product images">' + imgs.map(function (u, i) { return '<button type="button" class="' + (i ? '' : 'on') + '" data-i="' + i + '" aria-label="Image ' + (i + 1) + '"><img src="' + u + '" alt="" width="76" height="95"></button>'; }).join('') + '</div>' +
      '<div class="gal-mw"><div class="gal-m" id="galM" tabindex="0" aria-label="Product images, swipe">' + imgs.map(function (u, i) { return '<img src="' + u + '" alt="' + esc(p.name) + ' - view ' + (i + 1) + '" width="560" height="700"' + (i ? ' loading="lazy"' : '') + '>'; }).join('') + '</div><div class="gal-dots" id="galDots">' + imgs.map(function (u, i) { return '<i class="' + (i ? '' : 'on') + '"></i>'; }).join('') + '</div>' + (p.ratingCount ? '<span class="pdp-rate">' + p.rating.toFixed(1) + ' ' + I('star') + ' | ' + BSUI.kfmt(p.ratingCount) + '</span>' : '') + '</div>' +
      '<div class="gal-main" id="galMain"><img id="galImg" src="' + imgs[0] + '" alt="' + esc(p.name) + '" width="560" height="700">' + (p.ratingCount ? '<span class="pdp-rate">' + p.rating.toFixed(1) + ' ' + I('star') + ' | ' + BSUI.kfmt(p.ratingCount) + '</span>' : '') + '</div></div>' +
      '<div><h1 class="pdp-b">' + esc(p.brand) + '</h1><h2 class="pdp-n">' + esc(p.name) + '</h2>' +
      (p.ratingCount ? '<div class="pdp-rt">' + p.rating.toFixed(1) + ' ' + I('star') + '<span>' + p.ratingCount.toLocaleString('en-IN') + ' Ratings</span></div>' : '') +
      '<hr>' + BSUI.priceHtml(p, true) + '<p class="tax-note">inclusive of all taxes</p>' +
      (p.stock <= 0 ? '<p class="mt-3 mb-0 fw-bold text-brand">Currently out of stock</p>' : low ? '<p class="mt-3 mb-0 stock-low">Hurry! Only ' + p.stock + ' left</p>' : '') +
      (p.sizes.length > 1 || p.sizes[0] !== 'Free Size' ? '<div class="size-h"><h3>Select ' + (p.cat.indexOf('beauty') > -1 ? 'quantity' : 'size') + '</h3>' + (sizeChart ? '<button type="button" data-bs-toggle="modal" data-bs-target="#sizeModal">SIZE CHART &gt;</button>' : '') + '</div>' +
        '<div class="size-opts" role="radiogroup" aria-label="Size">' + p.sizes.map(function (s) { return '<button type="button" role="radio" class="size-opt ' + (s === size ? 'on' : '') + '" data-size="' + esc(s) + '" aria-checked="' + (s === size) + '">' + esc(s) + '</button>'; }).join('') + '</div><div class="size-err" id="sizeErr" role="alert"></div>' : '') +
      '<div class="pdp-cta"><button type="button" class="btn btn-brand" id="addBag" ' + (p.stock <= 0 ? 'disabled' : '') + '>' + I('bag') + ' <span>' + (inBag() ? 'GO TO BAG' : 'ADD TO BAG') + '</span></button>' +
      '<button type="button" class="btn pdp-wish ' + (wished ? 'on' : '') + '" data-wish="' + esc(p.id) + '" aria-label="Wishlist">' + I('heart') + ' <span>WISHLIST</span></button></div>' +
      '<div class="pdp-box"><h3>' + I('truck') + ' Delivery options</h3><form class="pin-form" id="pinForm" novalidate><input class="form-control" id="pin" inputmode="numeric" maxlength="6" placeholder="Enter PIN code" aria-label="PIN code" autocomplete="postal-code"><button type="submit">CHECK</button></form><div class="pin-res" id="pinRes" aria-live="polite"></div>' +
      '<div class="perks mt-3"><div>' + I('check') + ' 100% original products</div><div>' + I('check') + ' Pay on delivery available*</div><div>' + I('check') + ' Easy 14-day returns</div><div>' + I('check') + ' Free delivery above ₹799</div></div></div>' +
      (BS.coupons.list.length ? '<div class="pdp-box"><h3>' + I('percent') + ' Best offers</h3><ul class="offer-list">' + BS.coupons.list.slice(0, 3).map(function (c) { return '<li><b>' + esc(c.title) + '</b> - ' + esc(c.desc) + '. Use code <code>' + c.code + '</code></li>'; }).join('') + '</ul></div>' : '') +
      '<div class="pdp-box"><h3>' + I('list') + ' Product details</h3><p class="pdp-desc">' + esc(p.description) + '</p><table class="spec"><tbody>' + p.details.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table><p class="small text-muted mt-3 mb-0">Product code: ' + esc(p.id) + '</p></div>' +
      '</div></div>' +
      '<section class="mt-5" id="reviews" aria-labelledby="rvh"><h2 class="h5 fw-bold" id="rvh">Ratings &amp; Reviews</h2><div id="rvBody"></div></section>' +
      '<section class="mt-5" id="simSec"><div class="sec-row"><h2>Similar products</h2><a href="products.html?cat=' + p.cat + '">View all</a></div><div class="rail" id="simRail"></div></section>' +
      '<section class="mt-4" id="rvSec" hidden><div class="sec-row"><h2>Recently viewed</h2></div><div class="rail" id="rvRail"></div></section>' +
      '<div class="sticky-bar no-print"><button type="button" class="btn btn-outline-dark" data-wish="' + esc(p.id) + '">' + I('heart') + ' WISHLIST</button><button type="button" class="btn btn-brand" id="addBag2" ' + (p.stock <= 0 ? 'disabled' : '') + '>ADD TO BAG</button></div>';
  }
  document.body.classList.add('has-sticky');
  root.innerHTML = html();

  /* gallery */
  /* GALLERY: desktop thumbnails + hover zoom here; the phone swipe gallery is the scroll-snap block (#galM) below. */
  var galImg = document.getElementById('galImg'), galMain = document.getElementById('galMain');
  root.querySelector('.gal-th').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    galImg.src = imgs[+b.dataset.i];
    root.querySelectorAll('.gal-th button').forEach(function (x) { x.classList.toggle('on', x === b); });
  });
  galMain.addEventListener('click', function () { galMain.classList.toggle('zoom'); if (!galMain.classList.contains('zoom')) galImg.style.transformOrigin = ''; });
  galMain.addEventListener('mousemove', function (e) {
    if (!galMain.classList.contains('zoom')) return;
    var r = galMain.getBoundingClientRect(); galImg.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
  });
  galMain.addEventListener('mouseleave', function () { galMain.classList.remove('zoom'); });

  var gm = document.getElementById('galM');
  if (gm) gm.addEventListener('scroll', function () {
    var i = Math.round(gm.scrollLeft / gm.clientWidth);
    document.querySelectorAll('#galDots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
  }, { passive: true });

  /* size */
  root.addEventListener('click', function (e) {
    var b = e.target.closest('.size-opt'); if (!b) return;
    size = b.dataset.size;
    root.querySelectorAll('.size-opt').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
    var er = document.getElementById('sizeErr'); if (er) er.textContent = '';
  });

  /* add to bag */
  /* add(): validates a size is picked, then BS.cart.add(). Button changes to 'Go to bag' afterwards. */
  function add() {
    if (size == null) {
      var er = document.getElementById('sizeErr'); if (er) { er.textContent = 'Please select a size'; er.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      BSUI.toast('Please select a size', 'error'); return;
    }
    if (BS.cart.raw().some(function (l) { return l.pid === p.id && l.size === size; })) { location.href = 'cart.html'; return; }
    try { BS.cart.add(p.id, size, 1); } catch (e) { BSUI.toast(e.message, 'error'); return; }
    BSUI.toast('Added to bag');
    var wasWish = BS.wish.has(p.id); if (wasWish) BS.wish.remove(p.id);
    document.querySelectorAll('#addBag span, #addBag2').forEach(function (n) { n.textContent = 'GO TO BAG'; });
    var w = document.querySelectorAll('[data-wish="' + p.id + '"]'); w.forEach(function (x) { x.classList.remove('on'); });
  }
  ['addBag', 'addBag2'].forEach(function (i) { var b = document.getElementById(i); if (b) b.addEventListener('click', function () { var lbl = b.textContent.trim(); if (lbl === 'GO TO BAG' && (size == null || BS.cart.raw().some(function (l) { return l.pid === p.id && l.size === size; }))) { location.href = 'cart.html'; } else add(); }); });
  if (inBag()) document.getElementById('addBag2').textContent = 'GO TO BAG';

  /* pincode */
  var pinEl = document.getElementById('pin'), pinRes = document.getElementById('pinRes');
  try { var sp = localStorage.getItem('bs:pin'); if (sp) pinEl.value = sp; } catch (e) { /* ignore */ }
  document.getElementById('pinForm').addEventListener('submit', function (e) {
    e.preventDefault(); var r = BS.pincode(pinEl.value.trim());
    pinRes.className = 'pin-res ' + (r.ok ? 'ok' : 'bad');
    pinRes.innerHTML = r.ok ? esc(r.msg) + (r.cod ? ' &middot; Cash on delivery available' : ' &middot; Cash on delivery not available') : esc(r.msg);
    if (r.ok) try { localStorage.setItem('bs:pin', pinEl.value.trim()); } catch (er) { /* ignore */ }
  });
  pinEl.addEventListener('input', function () { pinEl.value = pinEl.value.replace(/\D/g, ''); });

  /* reviews */
  /* renderReviews(): average + star bars + list, computed ONLY from real reviews (no fake data). Redrawn after submit. */
  function renderReviews() {
    var rs = BS.reviews(p), dist = [0, 0, 0, 0, 0, 0];
    rs.forEach(function (r) { dist[r.rating]++; });
    var avg = rs.length ? rs.reduce(function (a, r) { return a + r.rating; }, 0) / rs.length : 0, u = BS.auth.current();
    var h = '<div class="rv-sum"><div class="rv-big">' + (rs.length ? avg.toFixed(1) + ' <span style="color:#f5a623">★</span><small>' + rs.length + (rs.length === 1 ? ' rating' : ' ratings') + '</small>' : '<small>No reviews yet</small>') + '</div><div class="rv-bars">' +
      [5, 4, 3, 2, 1].map(function (n) { return '<div class="rv-bar"><span>' + n + ' ★</span><div><i style="width:' + (rs.length ? Math.round(dist[n] / rs.length * 100) : 0) + '%"></i></div><span>' + dist[n] + '</span></div>'; }).join('') + '</div>' +
      '<button class="btn btn-outline-dark" type="button" id="wrBtn">Write a review</button></div>' +
      '<form id="rvForm" class="card-b cb-p mb-3" hidden novalidate><fieldset class="mb-2"><legend class="form-label">Your rating</legend><div class="star-pick">' + [5, 4, 3, 2, 1].map(function (n) { return '<input type="radio" name="rating" id="st' + n + '" value="' + n + '"><label for="st' + n + '" title="' + n + ' stars"><span class="visually-hidden">' + n + ' stars</span>' + I('star') + '</label>'; }).join('') + '</div></fieldset>' +
      '<label class="form-label" for="rvText">Your review</label><textarea class="form-control mb-2" id="rvText" name="text" rows="3" maxlength="500" placeholder="What did you like or dislike?"></textarea><div class="text-danger small mb-2" id="rvErr" role="alert"></div><button class="btn btn-brand" type="submit">Submit review</button></form>';
    if (!rs.length) h += '<p class="text-muted my-3">Be the first to review this product.</p>';
    h += rs.map(function (r) { return '<div class="review"><div class="rv-h"><span class="rv-badge">' + r.rating + ' ' + I('star') + '</span><strong>' + esc(r.name) + '</strong>' + (r.city ? '<span>' + esc(r.city) + '</span>' : '') + '<span>' + U.fmtDate(r.at) + '</span>' + (r.verified ? '<span class="text-success">' + I('check') + ' Verified buyer</span>' : '') + '</div><p class="mb-0">' + esc(r.text) + '</p></div>'; }).join('');
    document.getElementById('rvBody').innerHTML = h;
    document.getElementById('wrBtn').addEventListener('click', function () {
      if (!BS.auth.current() || BS.auth.current().role !== 'user') { location.href = 'login.html?next=' + encodeURIComponent('product.html?id=' + p.id + '#reviews'); return; }
      var f = document.getElementById('rvForm'); f.hidden = !f.hidden;
    });
    document.getElementById('rvForm').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, rt = +(f.querySelector('input[name=rating]:checked') || {}).value, tx = f.text.value.trim(), er = document.getElementById('rvErr');
      if (!rt) { er.textContent = 'Please select a star rating.'; return; }
      if (tx.length < 10) { er.textContent = 'Please write at least 10 characters.'; return; }
      try { BS.addReview(p.id, { rating: rt, text: tx }); BSUI.toast('Thanks for your review!'); renderReviews(); } catch (x) { er.textContent = x.message; }
    });
  }
  renderReviews();

  /* similar & recent */
  document.getElementById('simRail').innerHTML = BSUI.grid(C.similar(p, 10));
  var rv = BS.recent.list().filter(function (x) { return x.id !== p.id; });
  if (rv.length) { document.getElementById('rvSec').hidden = false; document.getElementById('rvRail').innerHTML = BSUI.grid(rv.slice(0, 10)); }
  if (!C.similar(p, 1).length) document.getElementById('simSec').hidden = true;

  /* Keep the heart icon in sync if the wishlist changes elsewhere (header, another tab). */
  window.addEventListener('bs:wish', function () {
    var on = BS.wish.has(p.id); document.querySelectorAll('.pdp [data-wish="' + p.id + '"], .sticky-bar [data-wish="' + p.id + '"]').forEach(function (b) { b.classList.toggle('on', on); });
  });
})();
