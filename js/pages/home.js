/* ============================================================
 * home.js - HOME PAGE sections (category strip, hero banner, deals, rails, brands)
 * ------------------------------------------------------------
 * LOADED BY : index.html
 * NEEDS     : BS.catalog, BS.recent, BSUI, BSData
 * DATA      : read-only: everything comes from BS.catalog.query() (products added by approved sellers). Nothing is written
 * FLOW
 *   1. If there are NO products yet the whole page becomes a 'Our collection is coming soon' message and the script stops.
 *   2. Otherwise each section is built from products: banners/tiles only appear for categories that have a product WITH A PHOTO
 *      (withPhotos()). A section that ends up empty is hidden at the bottom of the file.
 *   3. 'Best sellers' tabs call showTab(department) which re-renders the grid.
 *   The banner texts (hero 'slides', 'deals', 'promos') are plain editable marketing copy - change them to your real offers.
 * ============================================================ */
(function () {
  'use strict';
  var C = BS.catalog, esc = BS.util.esc, R = BSUI.R;

  /* Empty catalogue: show a clean "coming soon" page instead of empty rails. */
  if (!C.all().length) {
    var main = document.querySelector('main') || document.body;
    main.innerHTML = '<div class="wrap py-5">' + BSUI.empty('bag', 'Our collection is coming soon', 'We are adding new products. Please check back shortly.', '<a class="btn btn-brand" href="seller/login.html">Seller login</a>') + '</div>';
    return;
  }

  /* withPhotos(): like C.query() but keeps only products that have an uploaded photo (so we never show blank tiles). */
  function withPhotos(q) { return C.query(q).filter(function (p) { return p.images && p.images.length; }); }

  /* art(): picks up to n product photos from a category for banners and tiles. */
  function art(catId, n, view) {
    var list = withPhotos({ cat: catId });
    return list.slice(0, n || 3).map(function (p) { return C.images(p, 4)[view || 0] || C.images(p, 1)[0]; });
  }
  /* link(): builds a listing URL such as products.html?top=men (R() fixes the path). */
  function link(q) { return R('products.html?' + q); }

  /* --------------------------------------------- app-style category strip */
  /* strip: [label, listing query, category used for its picture] - the round icons at the top (phone-style). */
  var strip = [['Men', 'top=men', 'men-shirts'], ['Women', 'top=women', 'women-dresses'], ['Kids', 'top=kids', 'kids-frocks'], ['Beauty', 'top=beauty', 'beauty-lipstick'], ['Home', 'top=home', 'home-bedsheets'], ['Sarees', 'cat=women-sarees', 'women-sarees'], ['Sneakers', 'cat=men-sneakers', 'men-sneakers'], ['Bags', 'cat=women-handbags', 'women-handbags'], ['Watches', 'cat=men-watches', 'men-watches'], ['Jeans', 'cat=men-jeans', 'men-jeans']];
  document.getElementById('catStrip').innerHTML = strip.filter(function (c) { return withPhotos({ cat: c[2] }).length; }).map(function (c) {
    var p = withPhotos({ cat: c[2] })[1] || withPhotos({ cat: c[2] })[0];
    return '<a href="' + link(c[1]) + '"><span><img src="' + (C.images(p, 2)[1] || C.images(p, 1)[0]) + '" alt="" width="64" height="64"></span>' + c[0] + '</a>';
  }).join('');

  /* ------------------------------------------------------------ hero slides */
  /* slides: the big banner carousel. Edit the text, colours and links here. */
  var slides = [
    { bg: 'linear-gradient(120deg,#ef4d36,#f98d4c)', k: 'Festive Fashion Sale', h: 'Up to 60% OFF<br>Men\'s Style', p: 'Shirts, tees, jeans and sneakers from top brands. Fresh drops every week.', cta: 'Shop Men', to: 'top=men&disc=40', cats: ['men-shirts', 'men-tshirts', 'men-jackets'], off: '60' },
    { bg: 'linear-gradient(120deg,#7b1e5a,#d6457f)', k: 'The Ethnic Edit', h: 'Sarees &amp;<br>Kurtas', p: 'Celebrate in handpicked silks, georgettes and everyday kurtas starting at ₹549.', cta: 'Shop Ethnic', to: 'cat=women-sarees', cats: ['women-sarees', 'women-kurtas', 'women-sarees'], off: '55' },
    { bg: 'linear-gradient(120deg,#1f7a7a,#52b9a4)', k: 'Kids Corner', h: 'Little Styles,<br>Big Smiles', p: 'Comfy tees, party frocks and light-up shoes your kids will love.', cta: 'Shop Kids', to: 'top=kids', cats: ['kids-frocks', 'kids-tshirts', 'kids-sneakers'], off: '50' },
    { bg: 'linear-gradient(120deg,#2d2a4a,#6d3f9e)', k: 'Beauty Fest', h: 'Glow Up<br>for Less', p: 'Lipsticks, perfumes and serums. Flat 30% off on select beauty brands.', cta: 'Shop Beauty', to: 'top=beauty', cats: ['beauty-lipstick', 'beauty-perfume', 'beauty-skincare'], off: '30' }
  ];
  var heroEl = document.getElementById('heroSlides');
  slides = slides.map(function (s) { s.imgs = s.cats.map(function (c, j) { return art(c, 3, 0)[j] || art(c, 1, 0)[0]; }).filter(Boolean); return s; }).filter(function (s) { return s.imgs.length; });
  if (!slides.length) slides = [{ bg: 'linear-gradient(120deg,#ef4d36,#f98d4c)', k: 'New arrivals', h: 'Fresh styles<br>just landed', p: 'Browse our latest collection.', cta: 'Shop all', to: '', cats: [], imgs: [], off: '' }];
  heroEl.innerHTML = slides.map(function (s, i) {
    var imgs = s.imgs;
    return '<div class="carousel-item ' + (i ? '' : 'active') + '"><div class="hs" style="background:' + s.bg + '"><div class="wrap hs-in"><div><small>' + s.k + '</small><h2>' + s.h + '</h2><p>' + s.p + '</p><a class="btn" href="' + link(s.to) + '">' + s.cta + '</a></div>' +
      (imgs.length ? '<div class="hs-art" aria-hidden="true">' + imgs.map(function (u) { return '<img src="' + u + '" alt="" width="240" height="300">'; }).join('') + '<div class="hs-off"><span>Upto</span><b>' + s.off + '%</b><span>off</span></div></div>' : '') + '</div></div></div>';
  }).join('');
  document.getElementById('heroInd').innerHTML = slides.map(function (s, i) {
    return '<button type="button" data-bs-target="#hero" data-bs-slide-to="' + i + '" ' + (i ? '' : 'class="active" aria-current="true"') + ' aria-label="Slide ' + (i + 1) + '"></button>';
  }).join('');

  /* ------------------------------------------------------------ deal strip */
  /* deals: the coloured offer cards. 'disc=40' means '40% or more discount' (see listing.js filters). */
  var deals = [
    ['Min 40% off', 'Men\'s Wear', 'top=men&disc=40', '#ef4d36,#f86d3b'],
    ['Under ₹499', 'Budget Buys', 'max=499', '#1f7a7a,#3fae9b'],
    ['Flat 50% off', 'Women\'s Fashion', 'top=women&disc=50', '#d6457f,#f07aa6'],
    ['New arrivals', 'Just landed', 'flag=new', '#3b4a8a,#6d7fd1'],
    ['Beauty picks', 'From ₹299', 'top=beauty', '#7b4aa0,#b57ad6']
  ];
  document.getElementById('dealStrip').innerHTML = deals.map(function (d) {
    return '<a class="deal" style="background:linear-gradient(135deg,' + d[3] + ')" href="' + link(d[2]) + '"><small>' + d[1] + '</small><strong>' + d[0] + '</strong><span>Shop now &rarr;</span></a>';
  }).join('');

  /* ------------------------------------------------------- category tiles */
  /* tiles: the 'Shop by category' pictures. */
  var tiles = ['men-tshirts', 'women-dresses', 'women-sarees', 'men-sneakers', 'women-handbags', 'beauty-lipstick'];
  document.getElementById('catTiles').innerHTML = tiles.filter(function (id) { return withPhotos({ cat: id }).length; }).map(function (id) {
    var c = C.catById[id], p = withPhotos({ cat: id })[2] || withPhotos({ cat: id })[0];
    return '<a class="cat-tile" href="' + link('cat=' + id) + '"><div class="ct-img"><img src="' + (C.images(p, 2)[1] || C.images(p, 1)[0]) + '" alt="" loading="lazy" width="200" height="200"></div><span>' + esc(BS.util.catLabel(c)) + '</span></a>';
  }).join('');

  /* ------------------------------------------------------- product sections */
  /* rail(): fills one horizontal product row. Falls back to newest products when none are flagged trending. */
  function rail(id, list) { document.getElementById(id).innerHTML = BSUI.grid(list.slice(0, 12)); }
  var trend = C.query({ flag: 'trending', stock: true });
  rail('trendRail', BS.catalog.sort(trend.length ? trend : C.query({ stock: true }), trend.length ? 'popularity' : 'new'));

  var dealsList = BS.catalog.sort(C.query({ disc: 50, stock: true }), 'recommended').slice(0, 10);
  document.getElementById('dealGrid').innerHTML = BSUI.grid(dealsList);

  /* ------------------------------------------------------------- promos */
  /* promos: the three wide banners. */
  var promos = [
    ['Women', 'Ethnic Wear', 'Kurtas, sarees &amp; more', 'top=women&cat=women-kurtas', art('women-kurtas', 3, 1)[1]],
    ['Footwear', 'Sneaker Season', 'Starting ₹999', 'cat=men-sneakers', art('men-sneakers', 3, 2)[0]],
    ['Home', 'Home Refresh', 'Bedsheets &amp; cushions', 'top=home', art('home-bedsheets', 3, 0)[0]]
  ];
  document.getElementById('promoBanners').innerHTML = promos.filter(function (p) { return p[4]; }).map(function (p) {
    return '<a class="promo" href="' + link(p[3].replace('top=women&', '')) + '"><img src="' + p[4] + '" alt="" loading="lazy" width="400" height="300"><div><small>' + p[0] + '</small><h3>' + p[1] + '</h3><span>' + p[2] + '</span></div></a>';
  }).join('');

  /* -------------------------------------------------------------- brands */
  document.getElementById('brandChips').innerHTML = BSData.brands.slice(0, 18).map(function (b) {
    return '<a class="brand-chip" href="' + link('brand=' + encodeURIComponent(b)) + '">' + esc(b) + '</a>';
  }).join('');

  /* --------------------------------------------------- tabs: best sellers */
  var tabs = document.getElementById('bestTabs'), grid = document.getElementById('bestGrid');
  /* showTab(): fills the 'Best sellers' grid for one department and updates the View all link. */
  function showTab(top) {
    tabs.querySelectorAll('button').forEach(function (b) { var on = b.dataset.top === top; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    grid.innerHTML = BSUI.grid(BS.catalog.sort(C.query({ top: top, stock: true }), 'recommended').slice(0, 10));
    document.getElementById('bestAll').href = link('top=' + top);
  }
  tabs.innerHTML = BS.catalog.top.map(function (t) { return '<button type="button" role="tab" data-top="' + t.id + '">' + esc(t.name) + '</button>'; }).join('');
  tabs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) showTab(b.dataset.top); });
  var firstTop = ['women', 'men', 'kids', 'home', 'beauty'].filter(function (t) { return C.query({ top: t, stock: true }).length; })[0] || 'women';
  showTab(firstTop);

  /* --------------------------------------------------- recently viewed */
  /* Recently viewed: BS.recent keeps the last product ids opened on product.html. */
  var rv = BS.recent.list();
  if (rv.length) { document.getElementById('rvSec').hidden = false; rail('rvRail', rv); }
  /* hide sections that ended up empty */
  ['catStrip', 'catTiles', 'dealGrid', 'promoBanners', 'brandChips', 'trendRail'].forEach(function (id) {
    var e = document.getElementById(id); if (e && !e.children.length) { var sec = e.closest('section'); if (sec) sec.hidden = true; }
  });
})();
