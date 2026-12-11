/*!
 * ============================================================
 * store.js - the DATA LAYER (the "backend" of this static site)
 * ------------------------------------------------------------
 * LOADED BY : every page (after data.js, before ui.js)
 * NEEDS     : BSData (data.js: categories, coupons, fees) and BSArt (art.js)
 * EXPOSES   : one global object  BS  with these groups:
 *     BS.util      small helpers (money, esc, qs, slug, fmtDate ...)
 *     BS.catalog   products: all, byId, search, query (filters), sort, images
 *     BS.auth      register / login / logout / current user (roles: user, seller, admin)
 *     BS.cart      the shopping bag      BS.wish   the wishlist
 *     BS.addrs     saved delivery addresses
 *     BS.orders    place / list / cancel orders, order status
 *     BS.coupons   coupon rules         BS.summary  price maths (subtotal, delivery, total)
 *     BS.reviews   product reviews      BS.seller   seller product CRUD (+ verification gate)
 *     BS.admin     seller verification  BS.pincode, BS.message, BS.subscribe, BS.recent
 *
 * HOW DATA IS STORED
 *   Everything is saved in the browser's localStorage as JSON under keys that start
 *   with "bs:" (see the K table below). There is NO server. That means data is only
 *   visible in the browser where it was created. Open DevTools > Application >
 *   Local Storage to see it while learning.
 *
 * HOW PAGES USE THIS FILE
 *   Pages never touch localStorage directly. They call BS.xxx(), render HTML from the
 *   result, and listen for the events below to refresh when data changes:
 *     bs:cart  bs:wish  bs:orders  bs:auth  bs:catalog   (window CustomEvents, see emit())
 *
 * GOING LIVE WITH A REAL SERVER
 *   Keep every BS.* function name and return shape, replace the bodies with fetch()
 *   calls to your API (and make them return Promises). The pages then keep working.
 * ============================================================
 */
(function (w) {
  'use strict';

  /* ------------------------------------------------------------------ storage */
  /* In-memory fallback used only if localStorage is blocked (private mode, full disk). */
  var mem = {};
  /* lsGet/lsSet/lsDel: safe wrappers around localStorage that store JSON.
     'area' can be sessionStorage (used for 'do not keep me signed in'). */
  function lsGet(k, area) {
    try { var v = (area || localStorage).getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return mem[k] == null ? null : JSON.parse(mem[k]); }
  }
  function lsSet(k, v, area) {
    var s = JSON.stringify(v);
    try { (area || localStorage).setItem(k, s); } catch (e) { mem[k] = s; }
  }
  function lsDel(k, area) { try { (area || localStorage).removeItem(k); } catch (e) { delete mem[k]; } }
  /* read(key, default): get a saved value or the default. Used by every BS.* function. */
  function read(k, d) { var v = lsGet(k); return v == null ? d : v; }
  /* emit(): tell the rest of the page 'something changed' (e.g. bs:cart) so the header badge refreshes. */
  function emit(name, detail) { try { w.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) { /* ignore */ } }
  /* uid('o-'): quick unique id = prefix + time + random. Fine for a demo; a server should create real ids. */
  function uid(p) { return (p || 'id') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* K = every localStorage key used by the app. Look here first to find where data lives. */
  var K = { users: 'bs:users', sellers: 'bs:sellers', session: 'bs:session', cart: 'bs:cart', wish: 'bs:wish', orders: 'bs:orders', addrs: 'bs:addrs', sp: 'bs:sellerProducts', rv: 'bs:recent', msgs: 'bs:messages', reviews: 'bs:reviews', news: 'bs:newsletter', seeded: 'bs:seeded:v3', admins: 'bs:admins' };

  /* --------------------------------------------------------------------- util */
  /* money(1299) -> '₹1,299' (Indian digit grouping). Used wherever a price is shown. */
  var money = (function () {
    var f; try { f = new Intl.NumberFormat('en-IN'); } catch (e) { f = null; }
    return function (n) { n = Math.round(Number(n) || 0); return '₹' + (f ? f.format(n) : String(n)); };
  })();
  /* esc(): turns < > & " ' into safe text. ALWAYS wrap user/seller text in esc() before putting it in
     innerHTML - this is what stops XSS (a user typing <script> into a product name). */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  /* qs(): reads the URL query string into an object, e.g. product.html?id=SP1 -> { id: 'SP1' }. */
  function qs() {
    var o = {}; new URLSearchParams(location.search).forEach(function (v, k) { o[k] = v; }); return o;
  }
  /* catLabel(): builds a nice category name without repeating words ('Men' + 'Shirts' -> 'Men Shirts'). */
  function catLabel(c) { return c.g && c.top !== 'kids' && c.name.indexOf(c.g) !== 0 ? c.g + ' ' + c.name : c.name; }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function fmtDate(t, long) {
    var d = new Date(t);
    return d.toLocaleDateString('en-IN', long ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /* --------------------------------------------------------------- password */
  /* cyrb(): tiny fallback hash used only if the browser has no crypto.subtle (very old browsers). */
  function cyrb(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }
  /* hashPw(): SHA-256 of salt + password. We never store the plain password.
     NOTE for learners: hashing in the browser is NOT real security - a server must do this in production. */
  function hashPw(pw, salt) {
    var data = salt + ':' + pw;
    if (w.crypto && w.crypto.subtle && w.TextEncoder) {
      return w.crypto.subtle.digest('SHA-256', new TextEncoder().encode(data)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    }
    return Promise.resolve(cyrb(data));
  }

  /* ----------------------------------------------------------------- catalog */
  /* Lookup tables built once from data.js so we can find a category by id quickly. */
  var catById = {}, topById = {};
  BSData.CATS.forEach(function (c) { catById[c.id] = c; });
  BSData.TOP.forEach(function (t) { topById[t.id] = t; });

  /* Products added by sellers (bs:sellerProducts). Static demo products no longer exist. */
  function sellerProducts() { return read(K.sp, []); }
  /* tblFor(): which localStorage key holds accounts of this role (user / seller / admin). */
  function tblFor(role) { return role === 'seller' ? K.sellers : role === 'admin' ? K.admins : K.users; }
  /* VERIFICATION RULE: a seller's products are public only when seller.status is 'approved'.
     Older accounts without a status are treated as approved so nobody gets locked out. */
  /* Sellers created before verification existed have no status and count as approved. */
  function sellerStatusOf(id) { var u = read(K.sellers, []).filter(function (x) { return x.id === id; })[0]; return u ? (u.status || 'approved') : 'rejected'; }
  /* Only products of APPROVED sellers. This is what the storefront (search, listing, home) sees. */
  function visibleSellerProducts() { var ok = {}; read(K.sellers, []).forEach(function (u) { if ((u.status || 'approved') === 'approved') ok[u.id] = 1; }); return sellerProducts().filter(function (p) { return ok[p.seller]; }); }
  Object.defineProperty(BSData, 'brands', { get: function () { var seen = {}, out = []; allProducts().forEach(function (p) { if (p.brand && !seen[p.brand]) { seen[p.brand] = 1; out.push(p.brand); } }); return out; } });
  /* allProducts(): the one list every search/filter starts from. */
  function allProducts() { return BSData.products.concat(visibleSellerProducts()); }
  /* byId(): find one product (used by product page, cart lines, wishlist). Returns null if missing/hidden. */
  function byId(id) {
    id = String(id);
    var i, a = BSData.products;
    for (i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
    a = visibleSellerProducts();
    for (i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
    return null;
  }
  var NOIMG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#f1f1f3"/><g fill="none" stroke="#b9b9c4" stroke-width="6" stroke-linejoin="round"><rect x="130" y="190" width="140" height="110" rx="10"/><circle cx="175" cy="228" r="13"/><path d="M138 290l45-45 30 30 22-20 37 35"/></g><text x="200" y="345" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" fill="#a0a0ae">Photo coming soon</text></svg>');
  /* images(p, n): the photo URLs of a product. Seller-uploaded photos are stored as data: URLs (resized
     by seller-form.js). With no photo we return a neutral 'Photo coming soon' placeholder. */
  function images(p, n) {
    n = n || 4;
    if (p.images && p.images.length) return p.images.slice(0, n);
    /* No photo uploaded: neutral placeholder instead of generated artwork. */
    var out = [], v;
    for (v = 0; v < n; v++) out.push(NOIMG);
    return out;
  }
  function thumb(p) { return images(p, 1)[0]; }

  var STOP = { 'for': 1, 'and': 1, 'the': 1, 'in': 1, 'of': 1, 'with': 1, 'a': 1 };
  /* hay(): one lowercase string with all searchable words of a product (cached on the product). */
  function hay(p) {
    if (p._h) return p._h;
    var h = (p.name + ' ' + p.brand + ' ' + p.category + ' ' + p.color + ' ' + (p.gender || '') + ' ' + (topById[p.top] ? topById[p.top].name : '') + ' ' + PAT(p.pattern)).toLowerCase();
    try { Object.defineProperty(p, '_h', { value: h, enumerable: false }); } catch (e) { /* ignore */ }
    return h;
  }
  function PAT(k) { return BSData.PAT_WORD[k] || ''; }
  function norm(t) {
    t = t.toLowerCase().trim();
    if (t.length > 3 && t.slice(-1) === 's') t = t.slice(0, -1);
    return t.replace('tshirt', 't-shirt').replace('tee', 't-shirt');
  }
  /* search(q): every typed word must appear in the product text (AND search). Handles plurals, 'tee' etc. */
  function search(q) {
    var toks = String(q || '').toLowerCase().split(/\s+/).filter(function (t) { return t && !STOP[t]; }).map(norm);
    if (!toks.length) return allProducts();
    return allProducts().filter(function (p) {
      var h = hay(p).replace(/t-?shirt/g, 't-shirt').replace(/women/g, 'women');
      return toks.every(function (t) {
        if (t === 'men') return /(^|\s)men(\s|$)/.test(h);
        if (t === 'woman' || t === 'women') return /women|girls/.test(h);
        if (t === 'kid') return /kids|boys|girls/.test(h);
        return h.indexOf(t) > -1;
      });
    });
  }
  /* suggest(q): data for the live search dropdown in the header (products, categories, brands). */
  function suggest(q) {
    q = String(q || '').trim();
    if (q.length < 2) return { products: [], cats: [], brands: [] };
    var ql = q.toLowerCase();
    var prods = search(q).slice(0, 5);
    var cats = BSData.CATS.filter(function (c) { return (c.name + ' ' + c.g).toLowerCase().indexOf(ql) > -1 || (c.g + ' ' + c.name).toLowerCase().indexOf(ql) > -1; }).slice(0, 4);
    var brands = BSData.brands.filter(function (b) { return b.toLowerCase().indexOf(ql) > -1; }).slice(0, 3);
    return { products: prods, cats: cats, brands: brands };
  }

  /* SORTS: the sort options of the listing page. The key matches the <select> value in listing.js. */
  var SORTS = {
    recommended: function (a, b) { return (b.ratingCount * b.rating + (b.bestseller ? 4000 : 0)) - (a.ratingCount * a.rating + (a.bestseller ? 4000 : 0)); },
    popularity: function (a, b) { return b.ratingCount - a.ratingCount; },
    'new': function (a, b) { return a.age - b.age; },
    discount: function (a, b) { return b.discount - a.discount; },
    'price-asc': function (a, b) { return a.price - b.price; },
    'price-desc': function (a, b) { return b.price - a.price; },
    rating: function (a, b) { return b.rating - a.rating; }
  };
  /* query(options): THE filter function. listing.js and home.js pass an object like
     { top:'men', cat:'men-shirts', min:500, max:2000, brands:['Acme'], sizes:['M'], stock:true }
     and get back the matching products. Each 'if' below is one filter. */
  function query(o) {
    o = o || {};
    var list = o.q ? search(o.q) : allProducts();
    if (o.top) list = list.filter(function (p) { return p.top === o.top; });
    if (o.cat) list = list.filter(function (p) { return p.cat === o.cat; });
    if (o.flag === 'trending') list = list.filter(function (p) { return p.trending; });
    if (o.flag === 'bestseller') list = list.filter(function (p) { return p.bestseller; });
    if (o.flag === 'new') list = list.filter(function (p) { return p.age <= 30; });
    if (o.flag === 'deals') list = list.filter(function (p) { return p.discount >= 50; });
    if (o.brands && o.brands.length) list = list.filter(function (p) { return o.brands.indexOf(p.brand) > -1; });
    if (o.colors && o.colors.length) list = list.filter(function (p) { return o.colors.indexOf(p.color) > -1; });
    if (o.sizes && o.sizes.length) list = list.filter(function (p) { return p.sizes.some(function (s) { return o.sizes.indexOf(s) > -1; }); });
    if (o.min != null) list = list.filter(function (p) { return p.price >= o.min; });
    if (o.max != null) list = list.filter(function (p) { return p.price <= o.max; });
    if (o.disc) list = list.filter(function (p) { return p.discount >= o.disc; });
    if (o.rating) list = list.filter(function (p) { return p.rating >= o.rating; });
    if (o.stock) list = list.filter(function (p) { return p.stock > 0; });
    return list;
  }
  function sortList(list, key) { return list.slice().sort(SORTS[key] || SORTS.recommended); }
  /* similar(): 'You may also like' - same category, nearest price first. */
  function similar(p, n) {
    return allProducts().filter(function (x) { return x.id !== p.id && x.cat === p.cat; })
      .sort(function (a, b) { return Math.abs(a.price - p.price) - Math.abs(b.price - p.price); }).slice(0, n || 8);
  }

  /* ------------------------------------------------------------------- reviews */
  /* REVIEWS are real: only reviews written by logged-in shoppers (bs:reviews). There are no fake ones. */
  function reviews(p) {
    var mine = read(K.reviews, []).filter(function (x) { return x.pid === p.id; });
    return mine.sort(function (a, b) { return b.at - a.at; });
  }
  function addReview(pid, data) {
    var u = auth.current(); if (!u) throw new Error('Please log in to write a review.');
    var all = read(K.reviews, []);
    all.push({ id: uid('rv'), pid: pid, name: u.name, city: '', rating: data.rating, text: data.text, at: Date.now(), verified: hasPurchased(u.id, pid) });
    lsSet(K.reviews, all);
  }
  /* hasPurchased(): true if this user has a non-cancelled order with the product -> 'Verified buyer' badge. */
  function hasPurchased(uid_, pid) {
    return read(K.orders, []).some(function (o) { return o.userId === uid_ && o.status !== 'cancelled' && o.items.some(function (i) { return i.pid === pid; }); });
  }

  /* -------------------------------------------------------------------- auth */
  /* Remove the demo accounts that earlier builds created in this browser. */
  /* ACCOUNTS. 'ready' is a Promise every auth call waits for. It also removes the old demo accounts
     that earlier builds created, once per browser (flag key bs:seeded:v3). */
  var ready = (function cleanup() {
    try {
      if (!read(K.seeded, false)) {
        lsSet(K.users, read(K.users, []).filter(function (u) { return u.id !== 'u-demo'; }));
        lsSet(K.sellers, read(K.sellers, []).filter(function (u) { return u.id !== 's-demo'; }));
        lsSet(K.seeded, true);
      }
    } catch (e) { /* ignore */ }
    return Promise.resolve();
  })();

  /* pub(): copy of the account WITHOUT hash/salt - safe to hand to pages. */
  function pub(u) { if (!u) return null; var c = {}; for (var k in u) if (k !== 'hash' && k !== 'salt') c[k] = u[k]; return c; }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* auth: sessions. A session is just { id, role } saved in bs:session (localStorage when 'keep me signed
     in' is ticked, otherwise sessionStorage). current() looks the account up from it on every call. */
  var auth = {
    ready: ready,
    validEmail: function (e) { return EMAIL.test(e || ''); },
    strong: function (p) { return typeof p === 'string' && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p); },
    current: function () {
      var s = lsGet(K.session, sessionStorage) || lsGet(K.session);
      if (!s) return null;
      var tbl = tblFor(s.role);
      var u = read(tbl, []).filter(function (x) { return x.id === s.id; })[0];
      if (!u) return null;
      var o = pub(u); o.role = s.role; return o;
    },
    adminExists: function () { return read(K.admins, []).length > 0; },
    isSeller: function () { var u = auth.current(); return !!u && u.role === 'seller'; },
  /* register(role, data): validates, hashes the password with a random salt, saves the account, logs in.
     role 'seller' accounts start with status 'pending' (admin must approve). role 'admin' works only
     while NO admin exists (first-time setup), afterwards it throws. Returns a Promise. */
    register: function (role, d) {
      return ready.then(function () {
        var tbl = tblFor(role), list = read(tbl, []);
        var email = String(d.email || '').trim().toLowerCase();
        if (role === 'admin' && list.length) throw new Error('An administrator already exists. Please log in.');
        if (!d.name || String(d.name).trim().length < 2) throw new Error('Please enter your full name.');
        if (!EMAIL.test(email)) throw new Error('Please enter a valid email address.');
        if (!auth.strong(d.password)) throw new Error('Password must be at least 8 characters and include a letter and a number.');
        if (list.some(function (u) { return u.email === email; })) throw new Error('An account with this email already exists. Please log in.');
        var salt = uid('s');
        return hashPw(d.password, salt).then(function (hash) {
          var u = { id: uid(role === 'seller' ? 's-' : 'u-'), name: String(d.name).trim(), email: email, phone: d.phone || '', salt: salt, hash: hash, created: Date.now() };
          if (role === 'seller') { u.store = d.store || u.name + ' Store'; u.city = String(d.city || '').trim(); u.gstin = String(d.gstin || '').trim().toUpperCase(); u.status = 'pending'; u.appliedAt = Date.now(); }
          list.push(u); lsSet(tbl, list);
          auth._session(u.id, role, true);
          return pub(u);
        });
      });
    },
  /* login(): finds the account by email in the table of that role, hashes the typed password with the
     stored salt and compares. Same error text for 'no account' and 'wrong password' on purpose. */
    login: function (role, email, password, remember) {
      return ready.then(function () {
        email = String(email || '').trim().toLowerCase();
        var tbl = tblFor(role);
        var u = read(tbl, []).filter(function (x) { return x.email === email; })[0];
        var bad = new Error('Incorrect email or password.');
        if (!u) throw bad;
        return hashPw(password || '', u.salt).then(function (h) {
          if (h !== u.hash) throw bad;
          auth._session(u.id, role, remember !== false);
          return pub(u);
        });
      });
    },
    _session: function (id, role, remember) {
      lsDel(K.session); lsDel(K.session, sessionStorage);
      lsSet(K.session, { id: id, role: role }, remember ? localStorage : sessionStorage);
      emit('bs:auth');
    },
    logout: function () { lsDel(K.session); lsDel(K.session, sessionStorage); emit('bs:auth'); },
    update: function (patch) {
      var s = lsGet(K.session, sessionStorage) || lsGet(K.session); if (!s) return null;
      var tbl = tblFor(s.role), list = read(tbl, []);
      list.forEach(function (u) { if (u.id === s.id) { if (patch.name) u.name = String(patch.name).trim(); if (patch.phone != null) u.phone = patch.phone; if (patch.store) u.store = patch.store; } });
      lsSet(tbl, list); emit('bs:auth'); return auth.current();
    },
    changePassword: function (oldPw, newPw) {
      var s = lsGet(K.session, sessionStorage) || lsGet(K.session);
      if (!s) return Promise.reject(new Error('Please log in.'));
      var tbl = tblFor(s.role), list = read(tbl, []);
      var u = list.filter(function (x) { return x.id === s.id; })[0];
      if (!auth.strong(newPw)) return Promise.reject(new Error('New password must be at least 8 characters with a letter and a number.'));
      return hashPw(oldPw, u.salt).then(function (h) {
        if (h !== u.hash) throw new Error('Current password is incorrect.');
        var salt = uid('s');
        return hashPw(newPw, salt).then(function (nh) { u.salt = salt; u.hash = nh; lsSet(tbl, list); });
      });
    },
    /* Redirect helper: pages that need a signed-in shopper call this */
  /* require(role): put at the top of a protected page. Returns the user if logged in with that role,
     otherwise redirects to the right login page (with ?next= so we come back) and returns null. */
    require: function (role, root) {
      var u = auth.current();
      if (u && u.role === (role || 'user')) return u;
      var page = location.pathname.split('/').pop() + location.search;
      location.replace((root || '') + (role === 'seller' ? 'seller/login.html' : role === 'admin' ? 'admin/login.html' : 'login.html') + '?next=' + encodeURIComponent(page));
      return null;
    }
  };

  /* -------------------------------------------------------------------- cart */
  /* CART: saved as [{ pid, size, qty }] in bs:cart. A line is unique per product+size. Max 10 per line. */
  var MAXQ = 10;
  function cartRaw() { return read(K.cart, []); }
  function cartSave(a) { lsSet(K.cart, a); emit('bs:cart'); }
  var cart = {
    MAXQ: MAXQ,
    raw: cartRaw,
    add: function (pid, size, qty) {
      var p = byId(pid); if (!p) throw new Error('Product not found.');
      if (p.stock <= 0) throw new Error('This item is out of stock.');
      var a = cartRaw(), line = a.filter(function (l) { return l.pid === pid && l.size === size; })[0];
      qty = qty || 1;
      if (line) line.qty = Math.min(MAXQ, line.qty + qty); else a.push({ pid: pid, size: size, qty: Math.min(MAXQ, qty) });
      cartSave(a);
    },
    setQty: function (pid, size, qty) {
      var a = cartRaw();
      a.forEach(function (l) { if (l.pid === pid && l.size === size) l.qty = Math.max(1, Math.min(MAXQ, qty)); });
      cartSave(a);
    },
    changeSize: function (pid, from, to) {
      var a = cartRaw(), line = a.filter(function (l) { return l.pid === pid && l.size === from; })[0]; if (!line) return;
      var other = a.filter(function (l) { return l !== line && l.pid === pid && l.size === to; })[0];
      if (other) { other.qty = Math.min(MAXQ, other.qty + line.qty); a = a.filter(function (l) { return l !== line; }); } else line.size = to;
      cartSave(a);
    },
    remove: function (pid, size) { cartSave(cartRaw().filter(function (l) { return !(l.pid === pid && l.size === size); })); },
    clear: function () { cartSave([]); },
    count: function () { return cartRaw().reduce(function (n, l) { return n + l.qty; }, 0); },
  /* lines(): joins cart rows with live product data -> [{ p, size, qty, total, mrpTotal }].
     Products that no longer exist are dropped. Pages render the bag from this. */
    lines: function () {
      return cartRaw().map(function (l) {
        var p = byId(l.pid); if (!p) return null;
        return { p: p, pid: l.pid, size: l.size, qty: l.qty, total: p.price * l.qty, mrpTotal: p.mrp * l.qty };
      }).filter(Boolean);
    }
  };

  /* ---------------------------------------------------------------- wishlist */
  /* WISHLIST: just an array of product ids in bs:wish. toggle() adds/removes and returns the new state. */
  var wish = {
    list: function () { return read(K.wish, []); },
    has: function (id) { return wish.list().indexOf(id) > -1; },
    toggle: function (id) {
      var a = wish.list(), i = a.indexOf(id), on;
      if (i > -1) { a.splice(i, 1); on = false; } else { a.unshift(id); on = true; }
      lsSet(K.wish, a); emit('bs:wish'); return on;
    },
    remove: function (id) { lsSet(K.wish, wish.list().filter(function (x) { return x !== id; })); emit('bs:wish'); },
    products: function () { return wish.list().map(byId).filter(Boolean); }
  };

  /* ---------------------------------------------------------------- coupons */
  /* COUPONS come from BSData.COUPONS (data.js). The list is empty until you add real coupons there.
     evalCoupon returns { ok, discount, msg } and checks the minimum order value. */
  function evalCoupon(code, subtotal) {
    code = String(code || '').trim().toUpperCase();
    var c = BSData.COUPONS.filter(function (x) { return x.code === code; })[0];
    if (!c) return { ok: false, msg: 'Invalid coupon code.' };
    if (subtotal < c.min) return { ok: false, msg: 'Add items worth ' + money(c.min - subtotal) + ' more to use ' + c.code + '.' };
    var d = c.type === 'flat' ? c.value : Math.min(c.cap || 1e9, Math.round(subtotal * c.value / 100));
    return { ok: true, code: c.code, discount: d, msg: c.code + ' applied. You saved ' + money(d) + '!' };
  }
  /* summary(): ALL price maths in one place (cart and checkout both call it):
     subtotal -> minus coupon -> + delivery fee (free above FREE_SHIPPING_MIN) + COD fee = total. */
  function summary(lines, couponCode, payment) {
    var mrp = 0, sub = 0, n = 0;
    lines.forEach(function (l) { mrp += l.mrpTotal; sub += l.total; n += l.qty; });
    var cp = couponCode ? evalCoupon(couponCode, sub) : null;
    var cd = cp && cp.ok ? cp.discount : 0;
    var after = sub - cd;
    var delivery = !lines.length || after >= BSData.FREE_SHIPPING_MIN ? 0 : BSData.SHIPPING_FEE;
    var cod = payment === 'cod' && lines.length ? (BSData.COD_FEE || 0) : 0;
    var total = Math.max(0, after + delivery + cod);
    return { items: n, mrp: mrp, productDiscount: mrp - sub, subtotal: sub, coupon: cp, couponDiscount: cd, delivery: delivery, cod: cod, total: total, savings: (mrp - sub) + cd, freeAt: BSData.FREE_SHIPPING_MIN, toFree: Math.max(0, BSData.FREE_SHIPPING_MIN - after) };
  }

  /* --------------------------------------------------------------- addresses */
  /* ADDRESSES: saved per user in bs:addrs. The first one saved becomes the default. validate() returns
     { field: 'error text' } - empty object means valid (same pattern used by all forms in this app). */
  var addrs = {
    list: function (userId) { return read(K.addrs, []).filter(function (a) { return a.userId === userId; }); },
    save: function (userId, a) {
      var all = read(K.addrs, []), mine = all.filter(function (x) { return x.userId === userId; });
      var rec;
      if (a.id) { rec = all.filter(function (x) { return x.id === a.id && x.userId === userId; })[0]; if (rec) for (var k in a) rec[k] = a[k]; }
      if (!rec) { rec = { id: uid('ad'), userId: userId }; for (var k2 in a) if (k2 !== 'id') rec[k2] = a[k2]; rec.isDefault = !mine.length; all.push(rec); }
      if (a.isDefault) all.forEach(function (x) { if (x.userId === userId) x.isDefault = x.id === rec.id; });
      lsSet(K.addrs, all); return rec;
    },
    remove: function (userId, id) {
      var all = read(K.addrs, []).filter(function (x) { return !(x.id === id && x.userId === userId); });
      var mine = all.filter(function (x) { return x.userId === userId; });
      if (mine.length && !mine.some(function (x) { return x.isDefault; })) mine[0].isDefault = true;
      lsSet(K.addrs, all);
    },
    validate: function (a) {
      var e = {};
      if (!a.name || a.name.trim().length < 2) e.name = 'Enter the recipient name';
      if (!/^[6-9]\d{9}$/.test(a.phone || '')) e.phone = 'Enter a valid 10-digit mobile number';
      if (!/^[1-9]\d{5}$/.test(a.pin || '')) e.pin = 'Enter a valid 6-digit PIN code';
      if (!a.line1 || a.line1.trim().length < 4) e.line1 = 'Enter house no., building, street';
      if (!a.city || a.city.trim().length < 2) e.city = 'Enter city';
      if (!a.state) e.state = 'Select state';
      return e;
    }
  };

  /* ------------------------------------------------------------------ orders */
  /* ORDER STATUS steps shown on the tracking page. A new order is 'placed'. It moves forward ONLY when a
     seller changes it in the seller dashboard (setStatus). Nothing advances automatically. */
  var STEPS = [
    { key: 'placed', label: 'Order placed', days: 0 },
    { key: 'packed', label: 'Packed', days: 1 },
    { key: 'shipped', label: 'Shipped', days: 2 },
    { key: 'out', label: 'Out for delivery', days: 4 },
    { key: 'delivered', label: 'Delivered', days: 5 }
  ];
  function orderStatus(o) {
    if (o.status === 'cancelled') return 'cancelled';
    if (o.statusOverride) return o.statusOverride;
    return 'placed';
  }
  var orders = {
    STEPS: STEPS,
    status: orderStatus,
    label: function (k) { if (k === 'cancelled') return 'Cancelled'; var s = STEPS.filter(function (x) { return x.key === k; })[0]; return s ? s.label : k; },
  /* place(): called by checkout.js. Copies the cart lines into an order (a snapshot, so later price changes
     do not alter old orders), stores it in bs:orders and returns it. Caller then clears the cart. */
    place: function (d) {
      var lines = d.lines, sum = summary(lines, d.coupon, d.payment);
      var id = 'BS' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + Math.random().toString(36).slice(2, 7).toUpperCase();
      var o = {
        id: id, userId: d.userId, createdAt: Date.now(), status: 'placed', payment: d.payment, address: d.address, coupon: sum.coupon && sum.coupon.ok ? sum.coupon.code : null,
        items: lines.map(function (l) { return { pid: l.p.id, name: l.p.name, brand: l.p.brand, size: l.size, qty: l.qty, price: l.p.price, mrp: l.p.mrp, color: l.p.color, seller: l.p.seller }; }),
        summary: sum, eta: Date.now() + 5 * 86400000
      };
      var all = read(K.orders, []); all.unshift(o); lsSet(K.orders, all); emit('bs:orders');
      return o;
    },
    list: function (userId) { return read(K.orders, []).filter(function (o) { return o.userId === userId; }); },
    get: function (id) { return read(K.orders, []).filter(function (o) { return o.id === id; })[0] || null; },
    canCancel: function (o) { var s = orderStatus(o); return s === 'placed' || s === 'packed'; },
    cancel: function (id, userId) {
      var all = read(K.orders, []), o = all.filter(function (x) { return x.id === id && x.userId === userId; })[0];
      if (!o) throw new Error('Order not found.');
      if (!orders.canCancel(o)) throw new Error('This order can no longer be cancelled.');
      o.status = 'cancelled'; o.cancelledAt = Date.now(); lsSet(K.orders, all); emit('bs:orders'); return o;
    },
  /* forSeller(): orders that contain at least one item sold by this seller (seller dashboard 'Orders' tab). */
    forSeller: function (sellerId) {
      return read(K.orders, []).filter(function (o) { return o.items.some(function (i) { return i.seller === sellerId; }); });
    },
    setStatus: function (id, key) {
      var all = read(K.orders, []); all.forEach(function (o) { if (o.id === id && o.status !== 'cancelled') o.statusOverride = key; });
      lsSet(K.orders, all); emit('bs:orders');
    }
  };

  /* ---------------------------------------------------------- seller products */
  /* SELLER PRODUCTS (create / edit / delete). save() refuses unless the seller is approved. */
  var seller = {
    status: function (sid) { var u = read(K.sellers, []).filter(function (x) { return x.id === sid; })[0]; return u ? { status: u.status || 'approved', note: u.reviewNote || '' } : { status: 'rejected', note: '' }; },
    mine: function (sid) { return sellerProducts().filter(function (p) { return p.seller === sid; }); },
    validate: function (d) {
      var e = {};
      if (!d.name || d.name.trim().length < 5) e.name = 'Enter a product name (min 5 characters)';
      if (!d.brand || !d.brand.trim()) e.brand = 'Enter the brand';
      if (!d.cat || !catById[d.cat]) e.cat = 'Select a category';
      if (!(d.mrp > 0)) e.mrp = 'Enter a valid MRP';
      if (!(d.price > 0) || d.price > d.mrp) e.price = 'Selling price must be above 0 and not above MRP';
      if (!d.color) e.color = 'Select a colour';
      if (!d.description || d.description.trim().length < 20) e.description = 'Describe the product (min 20 characters)';
      if (!(d.stock >= 0)) e.stock = 'Enter stock quantity';
      return e;
    },
    save: function (sid, d, id) {
      if (sellerStatusOf(sid) !== 'approved') throw new Error('Your seller account has not been verified yet. You can add products once it is approved.');
      var list = sellerProducts(), cat = catById[d.cat];
      var rec = id ? list.filter(function (p) { return p.id === id && p.seller === sid; })[0] : null;
      if (id && !rec) throw new Error('Product not found.');
      var isNew = !rec;
      if (isNew) { rec = { id: 'SP' + Date.now().toString(36).toUpperCase(), seller: sid, rating: 4.0, ratingCount: 0, seed: Math.floor(Math.random() * 1000), age: 0, trending: false, bestseller: false, art: cat.kinds[0] }; list.unshift(rec); }
      rec.name = d.name.trim(); rec.brand = d.brand.trim(); rec.cat = d.cat; rec.category = cat.name; rec.top = cat.top; rec.gender = cat.g;
      rec.color = d.color; rec.colorHex = BSData.COLORS[d.color] || '#888'; rec.pattern = d.pattern || 'solid'; rec.art = cat.kinds[0];
      rec.mrp = Math.round(d.mrp); rec.price = Math.round(d.price); rec.discount = Math.round((1 - rec.price / rec.mrp) * 100);
      rec.sizes = d.sizes && d.sizes.length ? d.sizes : cat.sizes.slice(); rec.stock = Math.round(d.stock);
      rec.description = d.description.trim(); rec.fabric = d.fabric || ''; rec.details = [['Colour', d.color]].concat(d.fabric ? [['Fabric', d.fabric]] : []).concat([['Sold by', (auth.current() || {}).store || 'Seller']]);
      if (d.images) rec.images = d.images;
      if (isNew) rec.age = 0;
      try { lsSet(K.sp, list); } catch (e) { throw new Error('Storage is full. Try smaller images.'); }
      emit('bs:catalog'); return rec;
    },
    remove: function (sid, id) { lsSet(K.sp, sellerProducts().filter(function (p) { return !(p.id === id && p.seller === sid); })); emit('bs:catalog'); }
  };

  /* ------------------------------------------------------------------- admin */
  /* ADMIN: seller verification. needAdmin() blocks every call unless an admin is logged in. */
  function needAdmin() { var u = auth.current(); if (!u || u.role !== 'admin') throw new Error('Administrator access required.'); return u; }
  var admin = {
    sellers: function () {
      needAdmin(); var sp = sellerProducts();
      return read(K.sellers, []).map(function (u) {
        var o = pub(u); o.status = u.status || 'approved'; o.appliedAt = u.appliedAt || u.created;
        o.products = sp.filter(function (p) { return p.seller === u.id; }).length; return o;
      }).sort(function (a, b) { return (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || b.appliedAt - a.appliedAt; });
    },
  /* review(): decision is approved | rejected | suspended | pending. A reason is mandatory for reject/suspend
     and is shown to the seller. Emits bs:catalog so product lists refresh. */
    review: function (id, decision, note) {
      var me = needAdmin();
      if (['approved', 'rejected', 'suspended', 'pending'].indexOf(decision) < 0) throw new Error('Invalid decision.');
      if ((decision === 'rejected' || decision === 'suspended') && !String(note || '').trim()) throw new Error('Please add a reason so the seller knows why.');
      var list = read(K.sellers, []), hit = false;
      list.forEach(function (u) { if (u.id === id) { hit = true; u.status = decision; u.reviewNote = String(note || '').trim().slice(0, 300); u.reviewedAt = Date.now(); u.reviewedBy = me.name; } });
      if (!hit) throw new Error('Seller not found.');
      lsSet(K.sellers, list); emit('bs:catalog'); emit('bs:auth');
    }
  };

  /* ------------------------------------------------------------------ misc */
  var recent = {
    list: function () { return read(K.rv, []).map(byId).filter(Boolean); },
    push: function (id) { var a = read(K.rv, []).filter(function (x) { return x !== id; }); a.unshift(id); lsSet(K.rv, a.slice(0, 12)); }
  };
  /* pincode(): checks the 6-digit format and shows the delivery estimate from js/config.js (deliveryDays).
     It does NOT know real serviceability - connect a courier API for that. */
  function pincode(pin) {
    if (!/^[1-9]\d{5}$/.test(pin)) return { ok: false, msg: 'Enter a valid 6-digit PIN code.' };
    var d = (w.BSConfig && w.BSConfig.deliveryDays) || '3-7';
    return { ok: true, cod: true, msg: 'Estimated delivery in ' + d + ' business days' };
  }
  function message(d) { var a = read(K.msgs, []); a.push(Object.assign({ id: uid('m'), at: Date.now() }, d)); lsSet(K.msgs, a); }
  function subscribe(email) { var a = read(K.news, []); if (a.indexOf(email) < 0) a.push(email); lsSet(K.news, a); }

  w.BS = {
    util: { catLabel: catLabel, money: money, esc: esc, qs: qs, slug: slug, fmtDate: fmtDate, uid: uid, read: read, write: lsSet },
    catalog: { all: allProducts, byId: byId, images: images, thumb: thumb, search: search, suggest: suggest, query: query, sort: sortList, similar: similar, cats: BSData.CATS, top: BSData.TOP, catById: catById, topById: topById },
    reviews: reviews, addReview: addReview, hasPurchased: hasPurchased,
    auth: auth, admin: admin, cart: cart, wish: wish, addrs: addrs, orders: orders, seller: seller, recent: recent,
    coupons: { eval: evalCoupon, list: BSData.COUPONS }, summary: summary, pincode: pincode, message: message, subscribe: subscribe
  };
})(window);
