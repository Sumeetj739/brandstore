/* ============================================================
 * listing.js - PRODUCT LISTING with filters, sorting, search and pages
 * ------------------------------------------------------------
 * LOADED BY : products.html (used for Men, Women, search results, deals ...)
 * NEEDS     : BS.catalog (query / sort / images), BSUI
 * DATA      : read-only. All filter state lives in the URL query string, e.g. products.html?top=men&brand=Acme&min=500&sort=price-asc
 * FLOW
 *   1. readUrl() turns the URL into the state object 'st' (search text, department, category, brands, colours, sizes, price ...).
 *   2. baseList() asks BS.catalog.query() for products matching search/department/category.
 *   3. applyFilters() narrows it with the sidebar filters; BS.catalog.sort() orders it; 20 per page.
 *   4. render() draws: breadcrumbs, title, applied-filter chips, filter sidebar (desktop) / drawer (phone), the grid, pagination.
 *   5. Any click on a filter calls go({...}) which updates 'st', writes the NEW URL with history.pushState and re-renders.
 *      Because the URL always matches the state, the browser Back button and shared links just work (popstate -> readUrl -> render).
 *   6. The listing also re-renders when a seller/admin change fires the bs:catalog event.
 * ============================================================ */
(function () {
  'use strict';
  var C = BS.catalog, U = BS.util, esc = U.esc, PAGE = 20;
  /* PRICES: the ready-made price ranges in the filter ([label, min, max]). */
  var PRICES = [['Under ₹500', 0, 499], ['₹500 - ₹999', 500, 999], ['₹1,000 - ₹1,999', 1000, 1999], ['₹2,000 - ₹4,999', 2000, 4999], ['₹5,000 & above', 5000, null]];
  var SORT_OPTS = [['recommended', 'Recommended'], ['new', 'What\'s New'], ['popularity', 'Popularity'], ['discount', 'Better Discount'], ['price-desc', 'Price: High to Low'], ['price-asc', 'Price: Low to High'], ['rating', 'Customer Rating']];

  /* st = the page STATE (what is currently filtered). Everything on screen is drawn from this object. */
  var st = {};
  function csv(v) { return v ? String(v).split(',').filter(Boolean) : []; }
  /* readUrl(): URL -> state. Unknown/invalid values are ignored, so a hand-edited URL cannot break the page. */
  function readUrl() {
    var q = U.qs();
    st = { q: (q.q || '').slice(0, 80), top: q.top || '', cat: q.cat || '', flag: q.flag || '', brands: csv(q.brand), colors: csv(q.color), sizes: csv(q.size),
      min: q.min !== undefined && q.min !== '' && !isNaN(+q.min) ? +q.min : null, max: q.max !== undefined && q.max !== '' && !isNaN(+q.max) ? +q.max : null,
      disc: +q.disc || 0, rating: +q.rating || 0, stock: q.stock === '1', sort: SORT_OPTS.some(function (s) { return s[0] === q.sort; }) ? q.sort : 'recommended', page: Math.max(1, parseInt(q.page, 10) || 1) };
    if (st.cat && C.catById[st.cat] && !st.top) st.top = C.catById[st.cat].top;
  }
  /* toUrl(): state -> URL (the reverse of readUrl). Empty values are left out to keep URLs short. */
  function toUrl(over) {
    var s = Object.assign({}, st, over || {}), p = [];
    function add(k, v) { if (v !== '' && v != null && v !== 0 && v !== false) p.push(k + '=' + encodeURIComponent(v)); }
    add('q', s.q); add('top', s.top); add('cat', s.cat); add('flag', s.flag);
    if (s.brands.length) add('brand', s.brands.join(',')); if (s.colors.length) add('color', s.colors.join(',')); if (s.sizes.length) add('size', s.sizes.join(','));
    add('min', s.min); add('max', s.max); add('disc', s.disc); add('rating', s.rating); add('stock', s.stock ? 1 : 0);
    if (s.sort !== 'recommended') add('sort', s.sort); if (s.page > 1) add('page', s.page);
    return 'products.html' + (p.length ? '?' + p.join('&') : '');
  }
  /* go(): THE function every filter click calls: change state, update the address bar, redraw. */
  function go(over, replace) {
    Object.assign(st, over || {});
    if (!over || over.page === undefined) st.page = 1;
    var u = toUrl();
    try { history[replace ? 'replaceState' : 'pushState'](null, '', u); } catch (e) { /* file:// fallback */ }
    render();
  }

  /* baseList(): products for the current search/department/category BEFORE sidebar filters. */
  function baseList() { return C.query({ q: st.q, top: st.top, cat: st.cat, flag: st.flag }); }
  /* applyFilters(): keeps only products matching the sidebar filters (brand, colour, size, price, discount, rating, stock). */
  function applyFilters(list) {
    return list.filter(function (p) {
      if (st.brands.length && st.brands.indexOf(p.brand) < 0) return false;
      if (st.colors.length && st.colors.indexOf(p.color) < 0) return false;
      if (st.sizes.length && !p.sizes.some(function (s) { return st.sizes.indexOf(s) > -1; })) return false;
      if (st.min != null && p.price < st.min) return false;
      if (st.max != null && p.price > st.max) return false;
      if (st.disc && p.discount < st.disc) return false;
      if (st.rating && p.rating < st.rating) return false;
      if (st.stock && p.stock <= 0) return false;
      return true;
    });
  }
  function count(list, fn) { var m = {}; list.forEach(function (p) { [].concat(fn(p)).forEach(function (k) { m[k] = (m[k] || 0) + 1; }); }); return m; }
  function chk(on) { return on ? ' checked' : ''; }

  /* filtersHtml(): the filter panel. Counts next to each option are computed from the current list. */
  function filtersHtml(base, pf) {
    var h = '', brands = count(base, function (p) { return p.brand; }), colors = count(base, function (p) { return p.color; }), sizes = count(base, function (p) { return p.sizes; });
    // categories (links) when browsing a department
    if (st.top && !st.q) {
      var cats = C.cats.filter(function (c) { return c.top === st.top; });
      h += '<div class="fgroup"><h3>Categories</h3><div class="fopts">' + '<label class="fopt"><input type="radio" name="' + pf + 'cat" data-f="cat" value=""' + chk(!st.cat) + '> All ' + esc(C.topById[st.top].name) + '</label>' +
        cats.map(function (c) { return '<label class="fopt"><input type="radio" name="' + pf + 'cat" data-f="cat" value="' + c.id + '"' + chk(st.cat === c.id) + '> ' + esc(c.name) + '</label>'; }).join('') + '</div></div>';
    }
    var bl = Object.keys(brands).sort(function (a, b) { return brands[b] - brands[a]; });
    if (bl.length) h += '<div class="fgroup"><h3>Brand</h3><div class="fopts">' + bl.map(function (b) { return '<label class="fopt"><input type="checkbox" data-f="brand" value="' + esc(b) + '"' + chk(st.brands.indexOf(b) > -1) + '> ' + esc(b) + '<span class="ct">' + brands[b] + '</span></label>'; }).join('') + '</div></div>';
    h += '<div class="fgroup"><h3>Price</h3><div class="fopts">' + PRICES.map(function (r, i) {
      var on = st.min === r[1] && st.max === r[2]; return '<label class="fopt"><input type="radio" name="' + pf + 'pr" data-f="price" value="' + i + '"' + chk(on) + '> ' + r[0] + '</label>';
    }).join('') + '</div><div class="price-in mt-2"><input class="form-control" type="number" inputmode="numeric" min="0" placeholder="Min" data-f="pmin" value="' + (st.min != null ? st.min : '') + '" aria-label="Minimum price"><span>-</span><input class="form-control" type="number" inputmode="numeric" min="0" placeholder="Max" data-f="pmax" value="' + (st.max != null ? st.max : '') + '" aria-label="Maximum price"><button class="btn btn-sm btn-dark" type="button" data-f="pgo">Go</button></div></div>';
    var cl = Object.keys(colors).sort(function (a, b) { return colors[b] - colors[a]; });
    if (cl.length > 1) h += '<div class="fgroup"><h3>Colour</h3><div class="swatches">' + cl.map(function (c) { return '<button type="button" class="swatch ' + (st.colors.indexOf(c) > -1 ? 'on' : '') + '" data-f="color" data-v="' + esc(c) + '" style="background:' + (BSData.COLORS[c] || '#888') + '" title="' + esc(c) + ' (' + colors[c] + ')" aria-label="' + esc(c) + '" aria-pressed="' + (st.colors.indexOf(c) > -1) + '"></button>'; }).join('') + '</div></div>';
    var sl = Object.keys(sizes).filter(function (s) { return s !== 'Free Size'; });
    if (sl.length) h += '<div class="fgroup"><h3>Size</h3><div class="sizes-f">' + sl.map(function (s) { return '<button type="button" class="size-f ' + (st.sizes.indexOf(s) > -1 ? 'on' : '') + '" data-f="size" data-v="' + esc(s) + '" aria-pressed="' + (st.sizes.indexOf(s) > -1) + '">' + esc(s) + '</button>'; }).join('') + '</div></div>';
    h += '<div class="fgroup"><h3>Discount</h3><div class="fopts">' + [[0, 'All'], [10, '10% and above'], [30, '30% and above'], [50, '50% and above'], [70, '70% and above']].map(function (d) { return '<label class="fopt"><input type="radio" name="' + pf + 'dc" data-f="disc" value="' + d[0] + '"' + chk(st.disc === d[0]) + '> ' + d[1] + '</label>'; }).join('') + '</div></div>';
    h += '<div class="fgroup"><h3>Customer rating</h3><div class="fopts">' + [[0, 'All'], [4, '4.0 &amp; above'], [3, '3.0 &amp; above']].map(function (d) { return '<label class="fopt"><input type="radio" name="' + pf + 'rt" data-f="rating" value="' + d[0] + '"' + chk(st.rating === d[0]) + '> ' + d[1] + '</label>'; }).join('') + '</div></div>';
    h += '<div class="fgroup"><label class="fopt"><input type="checkbox" data-f="stock"' + chk(st.stock) + '> Exclude out of stock</label></div>';
    return h;
  }

  function title() {
    if (st.q) return 'Search results for “' + esc(st.q) + '”';
    if (st.cat) { var c = C.catById[st.cat]; return esc(U.catLabel(c)); }
    if (st.top) { var t = C.topById[st.top]; var f = { new: 'New Arrivals in ', bestseller: 'Best Sellers in ', trending: 'Trending in ', deals: 'Top Deals in ' }[st.flag]; return esc((f || '') + t.name); }
    if (st.brands.length === 1) return esc(st.brands[0]);
    if (st.flag === 'new') return 'New Arrivals'; if (st.flag === 'bestseller') return 'Best Sellers'; if (st.flag === 'trending') return 'Trending Now'; if (st.flag === 'deals') return 'Top Deals';
    return 'All Products';
  }

  /* chipsHtml(): the 'applied filters' chips with an x to remove each one. */
  function chipsHtml() {
    var chips = [];
    st.brands.forEach(function (b) { chips.push(['brand', b, b]); });
    st.colors.forEach(function (c) { chips.push(['color', c, c]); });
    st.sizes.forEach(function (s) { chips.push(['size', s, 'Size: ' + s]); });
    if (st.min != null || st.max != null) chips.push(['price', '', 'Price: ' + (st.min != null ? '₹' + st.min : '₹0') + ' - ' + (st.max != null ? '₹' + st.max : 'any')]);
    if (st.disc) chips.push(['disc', '', st.disc + '% and above']);
    if (st.rating) chips.push(['rating', '', st.rating + '★ & above']);
    if (st.stock) chips.push(['stock', '', 'In stock']);
    if (!chips.length) return '';
    return chips.map(function (c) { return '<span class="chip">' + esc(c[2]) + '<button type="button" data-rm="' + c[0] + '" data-v="' + esc(c[1]) + '" aria-label="Remove filter ' + esc(c[2]) + '">' + BSUI.icon('x') + '</button></span>'; }).join('') + '<button type="button" class="chip-clear" data-clear>CLEAR ALL</button>';
  }

  function crumbs() {
    var h = '<a href="index.html">Home</a>';
    if (st.q) return h + '<span class="sep">/</span><b>Search</b>';
    if (st.top) { h += '<span class="sep">/</span>' + (st.cat ? '<a href="products.html?top=' + st.top + '">' + esc(C.topById[st.top].name) + '</a>' : '<b>' + esc(C.topById[st.top].name) + '</b>'); }
    if (st.cat) h += '<span class="sep">/</span><b>' + esc(C.catById[st.cat].name) + '</b>';
    if (!st.top && !st.cat) h += '<span class="sep">/</span><b>Shop</b>';
    return h;
  }

  var elGrid = document.getElementById('grid'), elFD = document.getElementById('filtersD'), elFM = document.getElementById('filtersM');
  /* render(): draws the whole page from state. Called after every state change. */
  function render() {
    var base = baseList(), list = applyFilters(base), total = list.length;
    list = C.sort(list, st.sort);
    var pages = Math.max(1, Math.ceil(total / PAGE)); if (st.page > pages) st.page = pages;
    var slice = list.slice((st.page - 1) * PAGE, st.page * PAGE);
    var t = title().replace(/&[a-z]+;|“|”/g, ''); document.title = t + ' | Brandstore';
    document.getElementById('crumbs').innerHTML = crumbs();
    document.getElementById('lTitle').innerHTML = title() + ' <span>- ' + total + ' item' + (total === 1 ? '' : 's') + '</span>';
    document.getElementById('chips').innerHTML = chipsHtml();
    elFD.innerHTML = '<div class="filters-h"><h2>Filters</h2></div>' + filtersHtml(base, 'd');
    elFM.innerHTML = filtersHtml(base, 'm');
    document.getElementById('sortSel').innerHTML = SORT_OPTS.map(function (o) { return '<option value="' + o[0] + '"' + (st.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('');
    document.getElementById('sortM').innerHTML = SORT_OPTS.map(function (o) { return '<label class="fopt py-2"><input type="radio" name="sm" data-f="sortm" value="' + o[0] + '"' + chk(st.sort === o[0]) + '> ' + o[1] + '</label>'; }).join('');
    var fc = (st.brands.length + st.colors.length + st.sizes.length + (st.min != null || st.max != null ? 1 : 0) + (st.disc ? 1 : 0) + (st.rating ? 1 : 0) + (st.stock ? 1 : 0));
    document.getElementById('fCnt').textContent = fc ? '(' + fc + ')' : '';
    if (!total) {
      elGrid.className = '';
      elGrid.innerHTML = BSUI.empty('search', 'No products found', st.q ? 'We could not find anything for “' + st.q + '”. Check the spelling or try a more general term.' : 'Try removing some filters to see more products.', '<button class="btn btn-brand" type="button" data-clear>Clear filters</button> <a class="btn btn-outline-dark" href="products.html">Browse all</a>');
      document.getElementById('pager').innerHTML = '';
      return;
    }
    elGrid.className = 'pgrid';
    elGrid.innerHTML = BSUI.grid(slice);
    document.getElementById('pager').innerHTML = BSUI.pagination(st.page, pages, function (n) { return toUrl({ page: n }); });
  }

  function toggle(arr, v) { var i = arr.indexOf(v); if (i > -1) arr.splice(i, 1); else arr.push(v); return arr; }
  /* onFilter(): reads which checkbox/radio/chip was used and calls go() with the change. */
  function onFilter(e) {
    var el = e.target.closest('[data-f]'); if (!el) return;
    var f = el.dataset.f;
    if (f === 'pgo') { var box = el.parentNode, a = box.querySelector('[data-f=pmin]').value, b = box.querySelector('[data-f=pmax]').value; return go({ min: a === '' ? null : Math.max(0, +a), max: b === '' ? null : Math.max(0, +b) }); }
    if (e.type === 'click' && !(el.matches('button'))) return;
    if (e.type === 'change' && el.matches('button, [data-f=pmin], [data-f=pmax]')) return;
    if (f === 'brand') go({ brands: toggle(st.brands.slice(), el.value) });
    else if (f === 'color') go({ colors: toggle(st.colors.slice(), el.dataset.v) });
    else if (f === 'size') go({ sizes: toggle(st.sizes.slice(), el.dataset.v) });
    else if (f === 'cat') go({ cat: el.value });
    else if (f === 'price') { var r = PRICES[+el.value]; go({ min: r[1], max: r[2] }); }
    else if (f === 'disc') go({ disc: +el.value });
    else if (f === 'rating') go({ rating: +el.value });
    else if (f === 'stock') go({ stock: el.checked });
    else if (f === 'sortm') { go({ sort: el.value }); var oc = bootstrap.Offcanvas.getInstance(document.getElementById('sortCanvas')); if (oc) oc.hide(); }
  }
  [elFD, elFM].forEach(function (el) { el.addEventListener('change', onFilter); el.addEventListener('click', onFilter); });
  document.getElementById('sortM').addEventListener('change', onFilter);
  document.getElementById('sortSel').addEventListener('change', function (e) { go({ sort: e.target.value }); });
  document.getElementById('main').addEventListener('click', function (e) {
    var rm = e.target.closest('[data-rm]');
    if (rm) {
      var k = rm.dataset.rm, v = rm.dataset.v;
      if (k === 'brand') go({ brands: st.brands.filter(function (x) { return x !== v; }) });
      else if (k === 'color') go({ colors: st.colors.filter(function (x) { return x !== v; }) });
      else if (k === 'size') go({ sizes: st.sizes.filter(function (x) { return x !== v; }) });
      else if (k === 'price') go({ min: null, max: null });
      else if (k === 'disc') go({ disc: 0 }); else if (k === 'rating') go({ rating: 0 }); else if (k === 'stock') go({ stock: false });
      return;
    }
    if (e.target.closest('[data-clear]')) return go({ brands: [], colors: [], sizes: [], min: null, max: null, disc: 0, rating: 0, stock: false });
    var pg = e.target.closest('[data-page]');
    if (pg) { e.preventDefault(); if (pg.classList.contains('disabled')) return; go({ page: +pg.dataset.page }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });
  /* Back/Forward buttons: re-read the URL and redraw. */
  window.addEventListener('popstate', function () { readUrl(); render(); });
  window.addEventListener('bs:catalog', render);

  readUrl(); render();
})();
