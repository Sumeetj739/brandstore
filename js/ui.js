/*!
 * ============================================================
 * ui.js - SHARED USER INTERFACE (runs on every page)
 * ------------------------------------------------------------
 * LOADED BY : every page, after store.js and config.js, before the page's own script
 * NEEDS     : BS (store.js), BSData, BSConfig, BSArt
 * EXPOSES   : window.BSUI = icon, toast, confirm, card, grid, pagination, empty, fieldError, loading ...
 *
 * WHAT HAPPENS ON PAGE LOAD (see init() at the bottom)
 *   1. The HTML file is almost empty: it has <header id="app-header">, <main id="main"> and
 *      <footer id="app-footer">. ui.js FILLS the header and footer with JavaScript.
 *   2. <body data-layout="..."> decides which header is drawn:
 *        ''       -> shop header + mega menu + footer + phone bottom tab bar
 *        'seller' -> small Seller Hub header
 *        'admin'  -> small Admin header
 *   3. Header badges (bag / wishlist counts) are refreshed now and again whenever the data layer
 *      fires bs:cart, bs:wish or bs:auth events.
 *   4. Then the page's own script (js/pages/xxx.js) runs and fills <main>.
 *
 * Other body attributes written by tools/build.py: data-nav (highlight menu item),
 *   data-tabbar ('off' hides the phone tab bar), data-mhead ('search' or 'back' header on phones).
 * ============================================================
 */
(function (w, d) {
  'use strict';
  var U = BS.util, esc = U.esc, money = U.money;
  /* ROOT: pages inside /seller or /admin have data-root="../" so links and images still resolve.
     R('cart.html') always returns a correct relative URL from any folder. */
  var ROOT = d.documentElement.getAttribute('data-root') || '';
  function R(p) { return ROOT + p; }

  /* ------------------------------------------------------------------ icons */
  /* ICONS: SVG icon paths. icon('bag') returns <svg><use href="#i-bag">; sprite() injects all symbols once per page. */
  var ICONS = {
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17.5 14c2.4.2 4 1.9 4 4.5"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    down: '<path d="m6 9 6 6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', left: '<path d="m15 18-6-6 6-6"/>', up: '<path d="m18 15-6-6-6 6"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    truck: '<path d="M1 3h15v13H1z"/><path d="M16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
    refresh: '<path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkc: '<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><path d="M22 4 12 14l-3-3"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="m22 6-10 7L2 6"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    card: '<rect x="1" y="4" width="22" height="16" rx="2"/><path d="M1 10h22"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    box: '<path d="M16.5 9.4 7.5 4.2"/><path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/><path d="M3.3 7 12 12l8.7-5M12 22V12"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
    fb: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    ig: '<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.4a4 4 0 1 1-7.9 1.2 4 4 0 0 1 7.9-1.2zM17.5 6.5h.01"/>',
    tw: '<path d="M23 3a10.9 10.9 0 0 1-3.1 1.5 4.5 4.5 0 0 0-7.7 4.1A12.9 12.9 0 0 1 2.8 3.9s-4 9 5 13a13 13 0 0 1-8 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.1-1.1A7.7 7.7 0 0 0 23 3z"/>',
    yt: '<path d="M22.5 6.4a2.8 2.8 0 0 0-2-2C18.8 4 12 4 12 4s-6.8 0-8.5.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 1 12a29 29 0 0 0 .5 5.6 2.8 2.8 0 0 0 2 2c1.7.4 8.5.4 8.5.4s6.8 0 8.5-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 23 12a29 29 0 0 0-.5-5.6z"/><path d="m9.7 15.5 5.8-3.5-5.8-3.5z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
    chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
    up2: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>'
  };
  function icon(n, cls) { return '<svg class="i ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + n + '"/></svg>'; }
  function sprite() {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">';
    for (var k in ICONS) s += '<symbol id="i-' + k + '" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[k] + '</symbol>';
    return s + '</svg>';
  }

  /* ---------------------------------------------------------------- toasts */
  var toastBox;
  /* toast(): small message at the bottom ('Added to wishlist'). type can be 'error'. */
  function toast(msg, type, ms) {
    if (!toastBox) { toastBox = d.createElement('div'); toastBox.className = 'bs-toasts'; toastBox.setAttribute('role', 'status'); toastBox.setAttribute('aria-live', 'polite'); d.body.appendChild(toastBox); }
    var t = d.createElement('div');
    t.className = 'bs-toast ' + (type || '');
    t.innerHTML = icon(type === 'error' ? 'info' : 'checkc') + '<span>' + esc(msg) + '</span>';
    toastBox.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('show'); });
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 300); }, ms || 2800);
  }

  /* --------------------------------------------------------------- confirm */
  /* confirm(): our own yes/no dialog (the browser confirm() is avoided). Returns a Promise<boolean>. */
  function confirmBox(title, text, okLabel) {
    return new Promise(function (resolve) {
      var m = d.createElement('div');
      m.className = 'modal fade'; m.tabIndex = -1;
      m.innerHTML = '<div class="modal-dialog modal-dialog-centered modal-sm"><div class="modal-content"><div class="modal-body p-4"><h2 class="h6 fw-bold mb-2">' + esc(title) + '</h2><p class="text-muted small mb-4">' + esc(text) + '</p><div class="d-flex gap-2"><button class="btn btn-outline-dark flex-fill" data-bs-dismiss="modal">Cancel</button><button class="btn btn-brand flex-fill" data-ok>' + esc(okLabel || 'Confirm') + '</button></div></div></div></div>';
      d.body.appendChild(m);
      var inst = new bootstrap.Modal(m), ok = false;
      m.querySelector('[data-ok]').addEventListener('click', function () { ok = true; inst.hide(); });
      m.addEventListener('hidden.bs.modal', function () { inst.dispose(); m.remove(); resolve(ok); });
      inst.show();
    });
  }

  /* ----------------------------------------------------------------- bits */
  function stars(r) {
    var full = Math.round(r), s = '';
    for (var i = 1; i <= 5; i++) s += '<svg class="i star ' + (i <= full ? 'on' : '') + '" aria-hidden="true"><use href="#i-star"/></svg>';
    return '<span class="stars" aria-label="' + r + ' out of 5">' + s + '</span>';
  }
  function kfmt(n) { return n >= 1000 ? (Math.round(n / 100) / 10) + 'k' : String(n); }
  function priceHtml(p, big) {
    return '<div class="price ' + (big ? 'price-lg' : '') + '"><span class="price-now">' + money(p.price) + '</span>' +
      (p.mrp > p.price ? '<span class="price-mrp">' + money(p.mrp) + '</span><span class="price-off">(' + p.discount + '% OFF)</span>' : '') + '</div>';
  }
  function href(p) { return R('product.html?id=' + encodeURIComponent(p.id)); }
  /* card(p): HTML of ONE product tile (image, brand, name, price, wishlist heart). Used by listing, home, wishlist.
     The whole tile is a link to product.html?id=<id>. All text goes through esc(). */
  function card(p, o) {
    o = o || {};
    var imgs = BS.catalog.images(p, 2), wished = BS.wish.has(p.id);
    return '<article class="pcard" data-id="' + esc(p.id) + '">' +
      '<a class="pcard-img" href="' + href(p) + '" aria-label="' + esc(p.brand + ' ' + p.name) + '">' +
      '<img class="im1" src="' + imgs[0] + '" alt="' + esc(p.name) + '" loading="lazy" width="300" height="375">' +
      (imgs[1] ? '<img class="im2" src="' + imgs[1] + '" alt="" loading="lazy" width="300" height="375" aria-hidden="true">' : '') +
      (p.stock <= 0 ? '<span class="pcard-oos">Out of stock</span>' : '') +
      (p.ratingCount > 0 ? '<span class="pcard-rate">' + p.rating.toFixed(1) + ' ' + icon('star') + '<i></i>' + kfmt(p.ratingCount) + '</span>' : '') +
      '</a>' +
      '<button type="button" class="pcard-wish ' + (wished ? 'on' : '') + '" data-wish="' + esc(p.id) + '" aria-label="' + (wished ? 'Remove from wishlist' : 'Add to wishlist') + '" aria-pressed="' + wished + '">' + icon('heart') + '</button>' +
      '<div class="pcard-info"><h3 class="pcard-brand">' + esc(p.brand) + '</h3><p class="pcard-name">' + esc(p.name) + '</p>' + priceHtml(p) +
      (o.sizes !== false && p.sizes.length > 1 ? '<p class="pcard-sizes">Sizes: ' + esc(p.sizes.slice(0, 5).join(', ')) + (p.sizes.length > 5 ? '…' : '') + '</p>' : '') + '</div></article>';
  }
  /* grid(list): many cards inside a responsive grid. Pages do  el.innerHTML = BSUI.grid(products). */
  function grid(list, o) { return list.map(function (p) { return '<div class="pcol">' + card(p, o) + '</div>'; }).join(''); }
  function skeleton(n) { var s = ''; for (var i = 0; i < n; i++) s += '<div class="pcol"><div class="sk sk-img"></div><div class="sk sk-line"></div><div class="sk sk-line short"></div></div>'; return s; }

  /* pagination(): numbered page links for the listing page. */
  function pagination(page, pages, url) {
    if (pages <= 1) return '';
    var out = '<nav aria-label="Pagination"><ul class="bs-pages">';
    out += '<li><a class="' + (page === 1 ? 'disabled' : '') + '" href="' + url(page - 1) + '" data-page="' + (page - 1) + '" aria-label="Previous page">' + icon('left') + ' Previous</a></li>';
    var lo = Math.max(1, page - 2), hi = Math.min(pages, page + 2);
    if (lo > 1) out += '<li><a href="' + url(1) + '" data-page="1">1</a></li>' + (lo > 2 ? '<li class="gap">…</li>' : '');
    for (var i = lo; i <= hi; i++) out += '<li><a class="' + (i === page ? 'active' : '') + '" ' + (i === page ? 'aria-current="page"' : '') + ' href="' + url(i) + '" data-page="' + i + '">' + i + '</a></li>';
    if (hi < pages) out += (hi < pages - 1 ? '<li class="gap">…</li>' : '') + '<li><a href="' + url(pages) + '" data-page="' + pages + '">' + pages + '</a></li>';
    out += '<li><a class="' + (page === pages ? 'disabled' : '') + '" href="' + url(page + 1) + '" data-page="' + (page + 1) + '" aria-label="Next page">Next ' + icon('right') + '</a></li></ul></nav>';
    return out;
  }
  /* empty(): the friendly 'nothing here yet' block (empty bag, no results, no products ...). */
  function empty(iconName, title, text, btnHtml) {
    return '<div class="empty-state">' + icon(iconName) + '<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' + (btnHtml || '') + '</div>';
  }
  /* loading(button, on, label): disables a button and shows a 'please wait' label while an action runs. */
  function setBtnLoading(b, on, label) {
    if (!b) return;
    if (on) { b.dataset.l = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>' + esc(label || 'Please wait'); }
    else { b.disabled = false; if (b.dataset.l) b.innerHTML = b.dataset.l; }
  }
  /* fieldError(form, errors): shows red messages under inputs. 'errors' is { inputName: 'message' }.
     Every form in the app validates first, then calls this. Empty object = no errors. */
  function fieldError(form, errors) {
    form.querySelectorAll('.is-invalid').forEach(function (e) { e.classList.remove('is-invalid'); });
    var first = null;
    Object.keys(errors).forEach(function (k) {
      var el = form.elements[k]; if (!el) return;
      el.classList.add('is-invalid');
      var fb = el.parentNode.querySelector('.invalid-feedback') || (function () { var x = d.createElement('div'); x.className = 'invalid-feedback'; el.parentNode.appendChild(x); return x; })();
      fb.textContent = errors[k]; if (!first) first = el;
    });
    if (first) first.focus();
  }

  /* ----------------------------------------------------------- navigation */
  var NAV_EXTRA = {
    men: [['New Arrivals', 'top=men&flag=new'], ['Best Sellers', 'top=men&flag=bestseller'], ['Under ₹999', 'top=men&max=999'], ['50% Off & More', 'top=men&disc=50']],
    women: [['New Arrivals', 'top=women&flag=new'], ['Best Sellers', 'top=women&flag=bestseller'], ['Under ₹999', 'top=women&max=999'], ['50% Off & More', 'top=women&disc=50']],
    kids: [['New Arrivals', 'top=kids&flag=new'], ['Best Sellers', 'top=kids&flag=bestseller'], ['Under ₹499', 'top=kids&max=499']],
    home: [['New Arrivals', 'top=home&flag=new'], ['Best Sellers', 'top=home&flag=bestseller'], ['Under ₹999', 'top=home&max=999']],
    beauty: [['New Arrivals', 'top=beauty&flag=new'], ['Best Sellers', 'top=beauty&flag=bestseller'], ['Under ₹499', 'top=beauty&max=499']]
  };
  /* megaMenu(): the dropdown under Men / Women / ... built from BSData.CATS. */
  function megaMenu(top) {
    var cats = BS.catalog.cats.filter(function (c) { return c.top === top.id; });
    var html = '<div class="mega" role="menu"><div class="wrap mega-in">';
    var half = Math.ceil(cats.length / 2);
    [cats.slice(0, half), cats.slice(half)].forEach(function (col, i) {
      if (!col.length) return;
      html += '<div class="mega-col"><h4>' + (i === 0 ? 'Shop ' + esc(top.name) : 'More') + '</h4>' + col.map(function (c) { return '<a role="menuitem" href="' + R('products.html?cat=' + c.id) + '">' + esc(c.name) + '</a>'; }).join('') + '</div>';
    });
    html += '<div class="mega-col"><h4>Trending</h4>' + NAV_EXTRA[top.id].map(function (x) { return '<a role="menuitem" href="' + R('products.html?' + x[1]) + '">' + esc(x[0]) + '</a>'; }).join('') + '<a role="menuitem" class="mega-all" href="' + R('products.html?top=' + top.id) + '">View all ' + esc(top.name) + ' ' + icon('right') + '</a></div>';
    html += '<div class="mega-promo"><span class="tag">Festive edit</span><strong>Up to 60% OFF</strong><small>on ' + esc(top.name) + ' bestsellers</small><a class="btn btn-sm btn-light" href="' + R('products.html?top=' + top.id + '&disc=50') + '">Shop now</a></div>';
    return html + '</div></div>';
  }

  /* headerHtml(): logo, search box, account/wishlist/bag icons and the department menu (desktop + phone). */
  function headerHtml() {
    var tops = BS.catalog.top;
    var logo = '<a class="brand" href="' + R('index.html') + '" aria-label="Brandstore home"><img src="' + R('img/logo-mark.png') + '" alt="" width="40" height="40"><span>Brand<b>store</b></span></a>';
    var nav = tops.map(function (t) {
      return '<li class="nav-top" data-nav="' + t.id + '"><a class="nav-l" href="' + R('products.html?top=' + t.id) + '">' + esc(t.name.replace(' & Living', ' & Living')).toUpperCase() + '</a>' + megaMenu(t) + '</li>';
    }).join('');
    var offc = tops.map(function (t, i) {
      var cats = BS.catalog.cats.filter(function (c) { return c.top === t.id; });
      return '<div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#mm' + i + '">' + esc(t.name) + '</button></h2><div id="mm' + i + '" class="accordion-collapse collapse" data-bs-parent="#mmAcc"><div class="accordion-body py-2">' +
        '<a href="' + R('products.html?top=' + t.id) + '" class="fw-semibold">All ' + esc(t.name) + '</a>' + cats.map(function (c) { return '<a href="' + R('products.html?cat=' + c.id) + '">' + esc(c.name) + '</a>'; }).join('') + '</div></div></div>';
    }).join('');

    return '<div class="topbar"><div class="wrap"><span>' + icon('truck') + ' Free delivery on orders above ₹799</span>' + (BSData.COUPONS.length ? '<span class="d-none d-md-inline">' + icon('tag') + ' Use <b>' + esc(BSData.COUPONS[0].code) + '</b> - ' + esc(BSData.COUPONS[0].title) + '</span>' : '') + '<span class="d-none d-lg-inline">' + icon('refresh') + ' 14-day easy returns</span></div></div>' +
      '<header class="site-header" id="siteHeader"><div class="wrap hd-row">' +
      '<button class="icon-btn hd-back" type="button" data-back aria-label="Go back">' + icon('left') + '</button>' + logo +
      '<nav class="main-nav d-none d-lg-block" aria-label="Main"><ul>' + nav + '</ul></nav>' +
      '<form class="searchbox" id="searchForm" role="search" action="' + R('products.html') + '" autocomplete="off"><label class="visually-hidden" for="q">Search products</label>' + icon('search') +
      '<input id="q" name="q" type="search" placeholder="Search for products, brands and more" aria-autocomplete="list" aria-controls="sugBox" autocomplete="off" maxlength="80"><div class="sug" id="sugBox" hidden></div></form>' +
      '<div class="hd-actions">' +
      '<div class="act act-user"><a class="act-btn" href="' + R('account.html') + '" aria-haspopup="true">' + icon('user') + '<span>Profile</span></a><div class="act-menu" id="userMenu"></div></div>' +
      '<a class="act-btn" href="' + R('wishlist.html') + '" aria-label="Wishlist">' + icon('heart') + '<span>Wishlist</span><em class="cnt" id="wishCnt" hidden>0</em></a>' +
      '<a class="act-btn" href="' + R('cart.html') + '" aria-label="Shopping bag">' + icon('bag') + '<span>Bag</span><em class="cnt" id="bagCnt" hidden>0</em></a>' +
      '</div></div></header>' +
      '<div class="offcanvas offcanvas-start" tabindex="-1" id="menuCanvas" aria-labelledby="menuTitle"><div class="offcanvas-header"><div class="offcanvas-title" id="menuTitle">' + logo + '</div><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button></div><div class="offcanvas-body p-0">' +
      '<div class="m-user" id="mUser"></div><div class="accordion accordion-flush" id="mmAcc">' + offc + '</div>' +
      '<div class="m-links"><a href="' + R('orders.html') + '">' + icon('box') + ' My orders</a><a href="' + R('wishlist.html') + '">' + icon('heart') + ' Wishlist</a><a href="' + R('contact.html') + '">' + icon('phone') + ' Contact us</a><a href="' + R('seller/login.html') + '">' + icon('tag') + ' Sell on Brandstore</a></div></div></div>';
  }

  /* footerHtml(): footer links, newsletter box, social icons (only the ones filled in js/config.js). */
  function footerHtml() {
    var cats = BS.catalog.cats;
    function col(t, items) { return '<div class="ft-col"><h5>' + t + '</h5>' + items.map(function (x) { return '<a href="' + x[1] + '">' + esc(x[0]) + '</a>'; }).join('') + '</div>'; }
    return '<section class="trust"><div class="wrap trust-in">' +
      [['truck', 'Free delivery', 'On orders above ₹799'], ['refresh', '14-day returns', 'Hassle-free easy returns'], ['shield', '100% genuine', 'Authentic products only'], ['lock', 'Pay on delivery', 'Cash on delivery available']].map(function (t) { return '<div class="trust-i">' + icon(t[0]) + '<div><strong>' + t[1] + '</strong><span>' + t[2] + '</span></div></div>'; }).join('') + '</div></section>' +
      '<footer class="site-footer"><div class="wrap"><div class="ft-grid">' +
      col('Online Shopping', [['Men', R('products.html?top=men')], ['Women', R('products.html?top=women')], ['Kids', R('products.html?top=kids')], ['Home & Living', R('products.html?top=home')], ['Beauty', R('products.html?top=beauty')]]) +
      col('Popular', cats.slice(0, 1).concat([cats[1], cats[2], cats[8], cats[9], cats[12]]).map(function (c) { return [c.g ? c.g + ' ' + c.name : c.name, R('products.html?cat=' + c.id)]; })) +
      col('Customer Policies', [['Contact Us', R('contact.html')], ['FAQ', R('faq.html')], ['Shipping', R('shipping.html')], ['Returns & Refunds', R('returns.html')], ['Terms of Use', R('terms.html')], ['Privacy Policy', R('privacy.html')]]) +
      col('Useful Links', [['About Us', R('about.html')], ['My Orders', R('orders.html')], ['Wishlist', R('wishlist.html')], ['My Account', R('account.html')], ['Sell on Brandstore', R('seller/login.html')]]) +
      '<div class="ft-col ft-news"><h5>Stay in style</h5><p>Get early access to sales and new drops.</p><form id="newsForm" novalidate><label class="visually-hidden" for="newsEmail">Email address</label><div class="input-group"><input id="newsEmail" type="email" class="form-control" placeholder="Your email address" autocomplete="email" required><button class="btn btn-brand" type="submit">Subscribe</button></div><div class="small mt-1 text-danger" id="newsMsg" role="alert"></div></form>' +
      '<div class="social">' + [['facebook', 'Facebook', 'fb'], ['instagram', 'Instagram', 'ig'], ['twitter', 'Twitter', 'tw'], ['youtube', 'YouTube', 'yt']].map(function (x) { var u = ((w.BSConfig || {}).social || {})[x[0]]; return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" aria-label="' + x[1] + '">' + icon(x[2]) + '</a>' : ''; }).join('') + '</div></div></div>' +
      '<div class="ft-pop"><strong>Popular searches:</strong> ' + ['T-shirts for men', 'Women kurtas', 'Sneakers', 'Sarees', 'Dresses', 'Jeans', 'Perfumes', 'Lipstick', 'Handbags', 'Watches'].map(function (s) { return '<a href="' + R('products.html?q=' + encodeURIComponent(s)) + '">' + s + '</a>'; }).join(' | ') + '</div>' +
      '<div class="ft-mlinks">' + [['About', 'about.html'], ['Contact', 'contact.html'], ['FAQ', 'faq.html'], ['Returns', 'returns.html'], ['Privacy', 'privacy.html'], ['Terms', 'terms.html'], ['Sell with us', 'seller/login.html']].map(function (x) { return '<a href="' + R(x[1]) + '">' + x[0] + '</a>'; }).join('') + '</div>' +
      '<div class="ft-bottom"><span>&copy; ' + new Date().getFullYear() + ' Brandstore. All rights reserved. Developed by Sumeet Jadhav.</span><span class="pay">Cash on delivery</span></div></div></footer>' +
      '<button class="to-top" id="toTop" type="button" aria-label="Back to top" hidden>' + icon('up2') + '</button>';
  }

  /* adminHeader() / sellerHeader(): the slim headers for the admin and seller back-offices. */
  function adminHeader() {
    return '<header class="site-header seller-hd"><div class="wrap hd-row">' +
      '<a class="brand" href="' + R('admin/dashboard.html') + '"><img src="' + R('img/logo-mark.png') + '" alt="" width="40" height="40"><span>Brand<b>store</b> <small class="seller-tag">Admin</small></span></a>' +
      '<div class="hd-actions ms-auto"><span class="small text-muted d-none d-md-inline" id="sellerName"></span><button class="btn btn-sm btn-outline-dark" id="sellerLogout" type="button">' + icon('logout') + ' Logout</button></div></div></header>';
  }
  function sellerHeader() {
    return '<header class="site-header seller-hd"><div class="wrap hd-row">' +
      '<a class="brand" href="' + R('seller/dashboard.html') + '"><img src="' + R('img/logo-mark.png') + '" alt="" width="40" height="40"><span>Brand<b>store</b> <small class="seller-tag">Seller Hub</small></span></a>' +
      '<nav class="seller-nav" id="sellerNav"><a href="' + R('seller/dashboard.html') + '" data-k="dash">' + icon('chart') + ' Dashboard</a><a href="' + R('seller/product-form.html') + '" data-k="add">' + icon('plus') + ' Add product</a><a href="' + R('index.html') + '" target="_blank" rel="noopener">' + icon('eye') + ' View store</a></nav>' +
      '<div class="hd-actions ms-auto"><span class="small text-muted d-none d-md-inline" id="sellerName"></span><button class="btn btn-sm btn-outline-dark" id="sellerLogout" type="button">' + icon('logout') + ' Logout</button></div></div></header>';
  }

  /* ---------------------------------------------------------- header logic */
  /* refreshCounts(): updates the number badges on the bag and wishlist icons from BS.cart / BS.wish. */
  function refreshCounts() {
    var b = BS.cart.count(), w2 = BS.wish.list().length;
    var bc = d.getElementById('bagCnt'), wc = d.getElementById('wishCnt');
    if (bc) { bc.textContent = b > 99 ? '99+' : b; bc.hidden = !b; }
    if (wc) { wc.textContent = w2 > 99 ? '99+' : w2; wc.hidden = !w2; }
    d.querySelectorAll('.tb-bag').forEach(function (e) { e.textContent = b > 99 ? '99+' : b; e.hidden = !b; });
    d.querySelectorAll('.tb-wish').forEach(function (e) { e.textContent = w2 > 99 ? '99+' : w2; e.hidden = !w2; });
  }
  /* refreshUser(): points the account link / tab-bar item to account.html or login.html depending on who is logged in. */
  function refreshUser() {
    var u = BS.auth.current(), menu = d.getElementById('userMenu'), mu = d.getElementById('mUser');
    var shop = u && u.role === 'user' ? u : null;
    var tm = d.getElementById('tbMe'); if (tm) tm.setAttribute('href', R(shop ? 'account.html' : 'login.html'));
    if (menu) {
      menu.innerHTML = shop
        ? '<div class="am-h"><strong>Hello, ' + esc(shop.name.split(' ')[0]) + '</strong><span>' + esc(shop.email) + '</span></div><a href="' + R('orders.html') + '">Orders</a><a href="' + R('wishlist.html') + '">Wishlist</a><a href="' + R('account.html') + '">My account</a><a href="' + R('contact.html') + '">Contact us</a><hr><button type="button" data-logout>Logout</button>'
        : '<div class="am-h"><strong>Welcome</strong><span>To access account and manage orders</span><a class="btn btn-brand btn-sm mt-2" href="' + R('login.html') + '">Login / Signup</a></div><hr><a href="' + R('orders.html') + '">Orders</a><a href="' + R('wishlist.html') + '">Wishlist</a><a href="' + R('contact.html') + '">Contact us</a><a href="' + R('seller/login.html') + '">Sell on Brandstore</a>';
    }
    if (mu) mu.innerHTML = shop
      ? '<div>' + icon('user') + '<div><strong>Hi, ' + esc(shop.name.split(' ')[0]) + '</strong><small>' + esc(shop.email) + '</small></div></div><button type="button" class="btn btn-sm btn-outline-dark" data-logout>Logout</button>'
      : '<div>' + icon('user') + '<div><strong>Welcome to Brandstore</strong><small>Login to track orders</small></div></div><a class="btn btn-sm btn-brand" href="' + R('login.html') + '">Login</a>';
  }

  /* initSearch(): live suggestions while typing; Enter goes to products.html?q=<text>. */
  function initSearch() {
    var form = d.getElementById('searchForm'); if (!form) return;
    var input = form.q, box = d.getElementById('sugBox'), t, idx = -1;
    var cur = U.qs().q; if (cur && /products\.html$/.test(location.pathname)) input.value = cur;
    function close() { box.hidden = true; idx = -1; input.setAttribute('aria-expanded', 'false'); }
    function render(q) {
      var s = BS.catalog.suggest(q), h = '';
      s.cats.forEach(function (c) { h += '<a class="sg-row" href="' + R('products.html?cat=' + c.id) + '">' + icon('search') + '<span>' + esc(U.catLabel(c)) + '</span><em>in ' + esc(BS.catalog.topById[c.top].name) + '</em></a>'; });
      s.brands.forEach(function (b) { h += '<a class="sg-row" href="' + R('products.html?brand=' + encodeURIComponent(b)) + '">' + icon('tag') + '<span>' + esc(b) + '</span><em>Brand</em></a>'; });
      s.products.forEach(function (p) { h += '<a class="sg-row sg-p" href="' + href(p) + '"><img src="' + BS.catalog.thumb(p) + '" alt="" width="36" height="45"><span>' + esc(p.name) + '</span><em>' + money(p.price) + '</em></a>'; });
      if (!h) h = '<div class="sg-none">No suggestions. Press Enter to search for “' + esc(q) + '”.</div>';
      else h += '<a class="sg-all" href="' + R('products.html?q=' + encodeURIComponent(q)) + '">See all results for “' + esc(q) + '”</a>';
      box.innerHTML = h; box.hidden = false; input.setAttribute('aria-expanded', 'true'); idx = -1;
    }
    input.addEventListener('input', function () { clearTimeout(t); var q = input.value.trim(); if (q.length < 2) return close(); t = setTimeout(function () { render(q); }, 120); });
    input.addEventListener('keydown', function (e) {
      var rows = box.querySelectorAll('.sg-row'); if (e.key === 'Escape') return close();
      if (box.hidden || !rows.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; rows.forEach(function (r, i) { r.classList.toggle('hl', i === idx); }); }
      if (e.key === 'Enter' && idx > -1) { e.preventDefault(); location.href = rows[idx].getAttribute('href'); }
    });
    input.addEventListener('focus', function () { if (input.value.trim().length >= 2) render(input.value.trim()); });
    d.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });
    form.addEventListener('submit', function (e) { var q = input.value.trim(); if (!q) { e.preventDefault(); input.focus(); } });
  }

  /* initFooter(): newsletter form (stores the email with BS.subscribe) and the back-to-top button. */
  function initFooter() {
    var f = d.getElementById('newsForm'); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var em = d.getElementById('newsEmail').value.trim(), msg = d.getElementById('newsMsg');
      if (!BS.auth.validEmail(em)) { msg.textContent = 'Please enter a valid email address.'; return; }
      msg.textContent = ''; BS.subscribe(em); f.reset(); toast('Thanks for subscribing!');
    });
    var tt = d.getElementById('toTop');
    if (tt) {
      w.addEventListener('scroll', function () { tt.hidden = w.scrollY < 600; }, { passive: true });
      tt.addEventListener('click', function () { w.scrollTo({ top: 0, behavior: 'smooth' }); });
    }
  }

  /* tabbarHtml(): the Myntra-style bottom navigation shown only on phones (CSS hides it on desktop). */
  function tabbarHtml() {
    var p = location.pathname.split('/').pop() || 'index.html';
    var act = p === 'index.html' ? 'home' : p === 'wishlist.html' ? 'wish' : /^(cart|checkout|order-success)/.test(p) ? 'bag' : /^(account|orders|order|login)/.test(p) ? 'me' : p === 'products.html' ? 'cats' : '';
    var u = BS.auth.current(), me = u && u.role === 'user' ? 'account.html' : 'login.html';
    function t(k, href, ic, label, extra, id) { return '<a class="tb ' + (act === k ? 'on' : '') + '" ' + (id ? 'id="' + id + '" ' : '') + 'href="' + href + '">' + icon(ic) + '<span>' + label + '</span>' + (extra || '') + '</a>'; }
    return '<nav class="tabbar no-print" aria-label="Primary">' + t('home', R('index.html'), 'home', 'Home') +
      '<button type="button" class="tb ' + (act === 'cats' ? 'on' : '') + '" data-bs-toggle="offcanvas" data-bs-target="#menuCanvas">' + icon('grid') + '<span>Categories</span></button>' +
      t('wish', R('wishlist.html'), 'heart', 'Wishlist', '<em class="cnt tb-wish" hidden>0</em>') + t('bag', R('cart.html'), 'bag', 'Bag', '<em class="cnt tb-bag" hidden>0</em>') + t('me', R(me), 'user', 'Account', '', 'tbMe') + '</nav>';
  }

  /* cookieNotice(): one-time banner; remembers the choice in localStorage. */
  function cookieNotice() {
    try { if (localStorage.getItem('bs:cookies')) return; } catch (e) { return; }
    var c = d.createElement('div'); c.className = 'cookie'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Cookie notice');
    c.innerHTML = '<p>We use cookies and local storage to keep your bag, wishlist and account working. By continuing you agree to our <a href="' + R('privacy.html') + '">Privacy Policy</a>.</p><button class="btn btn-brand btn-sm" type="button">Got it</button>';
    d.body.appendChild(c);
    c.querySelector('button').addEventListener('click', function () { try { localStorage.setItem('bs:cookies', '1'); } catch (e) { /* ignore */ } c.remove(); });
  }

  /* ---------------------------------------------------- global event wiring */
  /* EVENT DELEGATION: one click listener on the whole document handles every wishlist heart [data-wish],
     back button [data-back] and logout link [data-logout] - even for HTML added later by page scripts. */
  d.addEventListener('click', function (e) {
    var wb = e.target.closest('[data-wish]');
    if (wb) {
      e.preventDefault(); e.stopPropagation();
      var id = wb.getAttribute('data-wish'), on = BS.wish.toggle(id);
      d.querySelectorAll('[data-wish="' + id + '"]').forEach(function (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Remove from wishlist' : 'Add to wishlist'); });
      toast(on ? 'Added to wishlist' : 'Removed from wishlist');
      return;
    }
    if (e.target.closest('[data-back]')) {
      var same = false; try { same = d.referrer && new URL(d.referrer).origin === location.origin; } catch (er) { /* ignore */ }
      if (same && w.history.length > 1) w.history.back(); else location.href = R('index.html');
      return;
    }
    if (e.target.closest('[data-logout]')) {
      BS.auth.logout(); toast('You have been logged out');
      if (/(orders|account|checkout)\.html$/.test(location.pathname)) location.href = R('index.html');
    }
  });
  /* If any <img> fails to load, swap in a neutral picture once (the data-fb flag prevents an endless loop). */
  d.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && !t.dataset.fb) { t.dataset.fb = '1'; t.src = BSArt.uri('tshirt', { color: '#c8ccd2', seed: 1 }); }
  }, true);
  /* Keep header badges in sync: store.js fires these events, and the 'storage' event covers other browser tabs. */
  ['bs:cart', 'bs:wish'].forEach(function (n) { w.addEventListener(n, refreshCounts); });
  w.addEventListener('bs:auth', refreshUser);
  w.addEventListener('storage', function () { refreshCounts(); refreshUser(); });

  /* --------------------------------------------------------------- bootstrap */
  /* init(): the starting point of every page - see the numbered list in the file header. */
  function init() {
    var layout = d.body.getAttribute('data-layout');
    d.body.insertAdjacentHTML('afterbegin', sprite() + '<a class="skip-link" href="#main">Skip to content</a>');
    var h = d.getElementById('app-header'), f = d.getElementById('app-footer');
    if (layout === 'admin') {
      if (h) h.innerHTML = adminHeader();
      if (f) f.innerHTML = '<footer class="site-footer slim"><div class="wrap ft-bottom"><span>&copy; ' + new Date().getFullYear() + ' Brandstore Admin</span></div></footer>';
      var ac = BS.auth.current(), an = d.getElementById('sellerName'); if (an && ac) an.textContent = ac.name;
      var al = d.getElementById('sellerLogout'); if (al) al.addEventListener('click', function () { BS.auth.logout(); location.href = R('admin/login.html'); });
    } else if (layout === 'seller') {
      if (h) h.innerHTML = sellerHeader();
      if (f) f.innerHTML = '<footer class="site-footer slim"><div class="wrap ft-bottom"><span>&copy; ' + new Date().getFullYear() + ' Brandstore Seller Hub</span><a href="' + R('contact.html') + '">Need help?</a></div></footer>';
      var cur = BS.auth.current(), nm = d.getElementById('sellerName'); if (nm && cur) nm.textContent = cur.store || cur.name;
      var lo = d.getElementById('sellerLogout'); if (lo) lo.addEventListener('click', function () { BS.auth.logout(); location.href = R('seller/login.html'); });
      var act = d.body.getAttribute('data-nav'); d.querySelectorAll('#sellerNav a[data-k]').forEach(function (a) { if (a.dataset.k === act) a.classList.add('active'); });
    } else {
      if (h) h.innerHTML = headerHtml();
      if (f) f.innerHTML = footerHtml();
      d.body.insertAdjacentHTML('beforeend', tabbarHtml());
      refreshCounts(); refreshUser(); initSearch(); initFooter(); cookieNotice();
      var nv = d.body.getAttribute('data-nav'); if (nv) { var li = d.querySelector('.nav-top[data-nav="' + nv + '"]'); if (li) li.classList.add('current'); }
    }
    var m = d.getElementById('main'); if (m && !m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1');
    if (BS.auth.ready) BS.auth.ready.then(function () { refreshUser(); });
  }

  /* Public API of this file: other scripts call BSUI.xxx(). */
  w.BSUI = { icon: icon, toast: toast, confirm: confirmBox, stars: stars, priceHtml: priceHtml, card: card, grid: grid, skeleton: skeleton, pagination: pagination, empty: empty, loading: setBtnLoading, fieldError: fieldError, href: href, R: R, kfmt: kfmt, init: init };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})(window, document);
