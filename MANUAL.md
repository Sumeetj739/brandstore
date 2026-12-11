# Brandstore - Developer Manual for Freshers

Read this once from top to bottom. It explains how the app works, where every piece of data lives,
and what happens from the moment a page opens until an order is placed. Every source file also starts
with a comment block that repeats its own part of the story.

---

## 1. What is this app?

Brandstore is an online fashion store (like Myntra / Nykaa) with three kinds of users:

| Who | What they do | Entry page |
|---|---|---|
| **Shopper** | browse, search, filter, wishlist, bag, checkout (cash on delivery), track orders | `index.html` |
| **Seller** | applies to sell, waits for approval, adds products, updates order status | `seller/login.html` |
| **Admin** | approves / rejects / suspends sellers | `admin/login.html` |

It is built with plain **HTML + CSS + JavaScript + Bootstrap 5**. There is **no framework and no server**.
That keeps it easy to learn: you can open the files, read them, and see what they do.

> **Most important limitation:** all data (accounts, products, orders ...) is saved in the *browser*
> (localStorage). A product added on your laptop is not visible on your phone. Section 11 explains the
> backend you need before real customers use it.

---

## 2. Run it

```
cd brandstore
python3 -m http.server 8080
```
Open <http://localhost:8080>. (Double-clicking `index.html` also works.)

First-time setup, in this order:
1. Open `admin/login.html` -> **Set up administrator** (only possible once).
2. Open `seller/login.html` -> **Sign up** as a seller (shows "Verification pending").
3. Log in as admin -> `admin/dashboard.html` -> **Review** the seller -> **Approve**.
4. Log in as the seller -> **Add product** (upload at least one photo).
5. Open `index.html` as a shopper: the product is now visible. Sign up, add to bag, check out.

Tip: press F12 -> **Application** -> **Local Storage** to see all saved data (keys start with `bs:`).

---

## 3. Folder map

```
brandstore/
  index.html, products.html, product.html, cart.html, checkout.html,   <- GENERATED pages (do not hand-edit)
  login.html, account.html, orders.html, order.html, order-success.html,
  wishlist.html, contact.html, about.html, faq.html, ... 404.html
  seller/   login.html, dashboard.html, product-form.html
  admin/    login.html, dashboard.html
  css/style.css        all styling (colours at the top: --brand)
  js/
    config.js          YOUR business details (phone, email, address, social links)
    data.js            fixed settings: departments, categories, colours, sizes, coupons, fees
    store.js           THE DATA LAYER - the global BS object (accounts, cart, orders ...)
    ui.js              shared UI - header, footer, toasts, product card (global BSUI)
    art.js             small SVG helper (fallback image)
    forms.js           shared address form
    pages/             ONE script per page (home.js, listing.js, product.js, cart.js ...)
  tools/build.py       generates all the .html files
  vendor/bootstrap/    Bootstrap CSS + JS (third-party, do not edit)
  img/                 logo and icons
  MANUAL.md            this file          README.md  short overview
```

---

## 4. How a page loads (the most important flow)

Take `products.html` as the example.

1. **Browser opens `products.html`.** The file is small and mostly empty: a header placeholder, a
   `<main>` with some empty `<div>`s, a footer placeholder, then a list of `<script>` tags.
2. **Scripts run in this fixed order** (the order matters because each one uses the one before):
   `bootstrap` -> `art.js` -> `data.js` -> `store.js` -> `config.js` -> `ui.js` -> `pages/listing.js`
3. `data.js` creates `window.BSData` (categories, coupons, fees).
4. `store.js` creates `window.BS` (the data layer). It loads saved data from localStorage when asked.
5. `ui.js` runs `init()`: it **draws the header and footer** into the placeholders, fills the bag/wishlist
   badges, and starts the search box.
6. `pages/listing.js` runs: it reads the URL, asks `BS.catalog.query()` for products, and **draws the
   product grid** into `<main>`.
7. From then on, **events** drive everything: a click on a filter calls a function, the function changes
   state, and the page redraws itself.

> Pattern used everywhere: **state -> render() -> user clicks -> change state -> render() again.**
> There is no framework; `render()` simply rebuilds the HTML string and sets `element.innerHTML`.

### Why are the .html files generated?
Every page has the same `<head>` and script list. `tools/build.py` holds that template once and writes
all pages. Change the template in `tools/build.py`, run `python3 tools/build.py`, done. The first line of
each generated file says so.

### What are the `data-` attributes on `<body>`?
`data-layout` (`''`, `seller`, `admin`) chooses which header `ui.js` draws. `data-role` tells `auth.js`
which login form to show. `data-nav` highlights the menu item. `data-tabbar` / `data-mhead` control the
phone layout. They are written by `build.py`.

---

## 5. The three global objects

| Global | File | What it is |
|---|---|---|
| `BSData` | `data.js` | read-only settings (departments, categories, colours, coupons, fees) |
| `BS` | `store.js` | all data + business rules. Pages **only** talk to the data through this |
| `BSUI` | `ui.js` | drawing helpers: `BSUI.toast()`, `BSUI.grid(products)`, `BSUI.empty()`, `BSUI.fieldError()` ... |

Golden rule: **page scripts never touch localStorage directly. They call `BS.something()`.**
That is what lets a team later replace `store.js` with real server calls without rewriting the pages.

`BS` groups: `BS.catalog` (products) · `BS.auth` · `BS.cart` · `BS.wish` · `BS.addrs` · `BS.orders` ·
`BS.coupons` · `BS.summary` · `BS.reviews` · `BS.seller` · `BS.admin` · `BS.util`.

---

## 6. Where data is stored (localStorage keys)

| Key | Holds | Written by | Read by |
|---|---|---|---|
| `bs:users` | shopper accounts (name, email, phone, password **hash**, salt) | `BS.auth.register` | `BS.auth.login/current` |
| `bs:sellers` | seller accounts + `status` (pending/approved/rejected/suspended), city, GSTIN, review note | `register`, `BS.admin.review` | login, admin dashboard, product visibility |
| `bs:admins` | admin account (at most one is created through setup) | `register('admin')` | login |
| `bs:session` | who is logged in: `{ id, role }` | login | `BS.auth.current()` |
| `bs:sellerProducts` | every product created by sellers | `BS.seller.save` | `BS.catalog.*` (only approved sellers' products are shown) |
| `bs:cart` | `[{ pid, size, qty }]` | `BS.cart.*` | cart, checkout, header badge |
| `bs:wish` | list of product ids | `BS.wish.toggle` | wishlist, hearts |
| `bs:addrs` | saved delivery addresses | `BS.addrs.save` | checkout, account |
| `bs:orders` | placed orders (a *snapshot* of items, address, prices) | `BS.orders.place` | orders, order, seller dashboard |
| `bs:reviews` | reviews written by shoppers | `BS.addReview` | product page |
| `bs:coupon` | the coupon code applied in the bag | cart.js | checkout.js |
| `bs:recent` | last viewed product ids | `BS.recent.push` | home, product |
| `bs:messages` | contact-form messages | `BS.message` | (nothing yet - needs an admin screen) |
| `bs:newsletter` | subscribed emails | `BS.subscribe` | (nothing yet) |

Product object (created by `BS.seller.save`): `id, seller, name, brand, cat, category, top, gender, color,
colorHex, pattern, mrp, price, discount, sizes[], stock, description, fabric, details[], images[] (data URLs),
rating, ratingCount, age, trending, bestseller`.

---

## 7. Flows from start to finish

### 7.1 Sign up (shopper) - `login.html` + `js/pages/auth.js`
1. `auth.js` reads `data-role="user"` -> draws the form with `render()`.
2. User fills name, email, mobile (optional), **password and confirm password**.
3. Submit handler validates: email format, password 8+ chars with a letter and a number, **both passwords
   equal**. Errors are shown under the fields by `BSUI.fieldError()`; nothing is saved.
4. Valid -> `BS.auth.register('user', data)`: lower-cases the email, rejects duplicates, makes a random
   *salt*, hashes `salt + password` with SHA-256, saves the account in `bs:users`, writes `bs:session`.
5. Redirect to the `?next=` page (checked by `safeNext()` so it can't send you to another website) or `index.html`.

### 7.2 Seller joins and is verified
1. `seller/login.html` -> Sign up (also asks store name, mobile, city, optional GSTIN).
2. `register('seller')` saves the seller with `status: 'pending'`.
3. Seller dashboard shows a yellow **Verification pending** banner; the Add-product form is blocked
   (checked on the screen **and** again inside `BS.seller.save`).
4. Admin opens `admin/dashboard.html` (`admin-dashboard.js`): **Pending** tab -> Review -> Approve.
   `BS.admin.review(id, 'approved')` sets the status. Reject/Suspend need a written reason.
5. The seller's products now pass `visibleSellerProducts()` in `store.js`, so they appear in search,
   listing and home for shoppers. Suspending hides them again.

### 7.3 Browse and filter - `products.html` + `listing.js`
URL **is** the state: `products.html?top=men&brand=Acme&min=500&sort=price-asc`.
`readUrl()` -> `st` object -> `BS.catalog.query()` -> `applyFilters()` -> sort -> paginate -> `render()`.
A filter click calls `go({...})` which updates `st`, pushes the new URL with `history.pushState`, and renders.
Because the URL matches the state, Back/Forward and shared links work.

### 7.4 Product page - `product.html?id=...` + `product.js`
Read id from URL -> `BS.catalog.byId(id)` -> draw gallery, price, sizes, reviews. **Add to bag** needs a
size, then `BS.cart.add(id, size)` -> saves `bs:cart` -> fires event `bs:cart` -> `ui.js` updates the badge.

### 7.5 Bag - `cart.html` + `cart.js`
`BS.cart.lines()` joins cart rows with product data. Qty/size changes call `BS.cart.setQty/changeSize`.
Price maths is **only** in `BS.summary()` (subtotal - coupon + delivery fee + COD fee = total), used by
both the bag and checkout so the two can never disagree. **PLACE ORDER** -> login check -> `checkout.html`.

### 7.6 Checkout and order - `checkout.js`
1. `BS.auth.require('user')` - not logged in? go to login, then come back (`?next=`).
2. Choose or add an address (`BS.addrs.validate` -> `save`).
3. Cash on delivery is the only payment method.
4. `place()` checks address, stock, then `BS.orders.place()` stores a **snapshot** of the order
   (so a later price change doesn't alter old orders), `BS.cart.clear()`, redirect to
   `order-success.html?id=<orderId>`.
5. `orders.html` lists orders; `order.html?id=` shows status, address, invoice, and **Cancel** (only while
   the order is `placed` or `packed`).

### 7.7 Order status
Starts as `placed`. Only the seller changes it (dropdown in the seller dashboard ->
`BS.orders.setStatus`). It never advances on its own.

---

## 8. Security basics used in the code (and why)

* **`esc()` on every piece of dynamic text** before it goes into `innerHTML`. Without it a seller could name a
  product `<script>...</script>` and attack other users (XSS). Rule: *if text did not come from your own source
  code, wrap it in `esc()`.*
* **Content-Security-Policy** (set in `build.py`): only scripts from our own site may run; no inline scripts.
* **Passwords are salted and hashed**, never stored in plain text.
* **`safeNext()`** only allows plain relative redirect targets (prevents open-redirect phishing).
* **Role checks in two places**: the screen is hidden *and* `store.js` re-checks (`needAdmin()`, seller
  status in `save()`). Never rely on hiding a button alone.

**But remember:** because everything runs in the browser, a technical user can edit localStorage in DevTools.
Real security needs a server (section 11).

---

## 9. How to change things (recipes)

| I want to... | Do this |
|---|---|
| change shop name/phone/email/address/social links | edit `js/config.js` |
| change colours | `css/style.css` -> `:root` variables (`--brand`) |
| add a coupon | `js/data.js` -> `COUPONS` (see the comment above it for the fields) |
| change free-delivery limit or fees | `js/data.js` -> `FREE_SHIPPING_MIN`, `SHIPPING_FEE`, `COD_FEE` |
| add a category | `js/data.js` -> add a line to `CATS` (unique `id`, valid `top`) |
| change home banners / offer cards | `js/pages/home.js` -> `slides`, `deals`, `promos` |
| add a new page | 1) add a `write(...)` block in `tools/build.py` 2) create `js/pages/yourpage.js` 3) run `python3 tools/build.py` |
| add a new data function | add it in `store.js` under the right group, expose it on `window.BS` at the bottom, call it from the page |
| edit footer / header | `ui.js` -> `footerHtml()` / `headerHtml()` |
| change static text pages (about, FAQ, privacy ...) | their blocks in `tools/build.py`, then rebuild |

After any change: hard refresh (Ctrl+Shift+R) so the browser doesn't use old files.

### Debugging checklist
1. Open DevTools **Console** (F12). A red error shows the file and line.
2. Type `BS.cart.lines()` or `BS.catalog.all()` in the console to inspect live data.
3. Application -> Local Storage to see/delete saved data. Delete everything to start fresh.
4. Blank page? Usually a JavaScript error stops the page script - read the first red error.

---

## 10. Coding conventions in this project

* Old-style JavaScript (`var`, `function`) on purpose, so it runs on every phone without a build tool.
* Each file is wrapped in `(function () { 'use strict'; ... })();` so its variables don't leak.
* No modules/imports: scripts share three globals (`BSData`, `BS`, `BSUI`).
* Forms: validate -> returns `{ field: 'message' }` -> `BSUI.fieldError()` -> only save when the object is empty.
* Click handling: **event delegation** - one listener on a container, using `e.target.closest('[data-xxx]')`,
  so it still works after `render()` replaces the HTML.
* Money is formatted only with `money()`; dates with `fmtDate()`.

---

## 11. What is still missing before real customers (be honest with your manager)

1. **A backend + database.** Replace the bodies of the `BS.*` functions in `store.js` with `fetch()` calls
   (keep names and return shapes). Data must live on a server so every device sees the same products,
   orders and accounts.
2. **Real authentication.** Passwords must be checked on the server (bcrypt/argon2), with sessions or JWT
   and HTTPS. The admin and seller verification must be enforced by the server.
3. **Online payments.** Add a gateway (Razorpay / Cashfree / PayU) and verify payments server-side.
   Today only cash on delivery exists.
4. **Image storage.** Photos are saved inside the browser. Use cloud storage/CDN.
5. **Email/SMS** for order and verification notifications; an admin screen for contact messages and orders.
6. **Real delivery/serviceability data** (courier API). The PIN check only validates the format.
7. **Business policy pages** (returns, shipping, privacy, terms) must be reviewed by the business owner.
8. Set `SITE` in `tools/build.py` to the real domain, fill `js/config.js`, add real coupons.

---

## 12. Practice exercises

1. Add a coupon `SAVE10` (10% off up to 200 above 999) and watch it appear in the bag. *(data.js)*
2. Change the brand colour to blue. *(style.css)*
3. Add a "Phone" field requirement to the shopper sign-up. *(auth.js + store.js register)*
4. Add a "Rejected sellers" count to the admin KPI row. *(admin-dashboard.js)*
5. Show the seller's store name on the product page. *(product.js; the product has `seller`, look it up in `bs:sellers`)*
6. Trace it: set a breakpoint (DevTools -> Sources) in `BS.orders.place` and follow a checkout step by step.

---

## 13. Glossary

* **localStorage** - small key/value storage inside the browser, survives refresh, per website.
* **DOM** - the live tree of HTML elements the script can change.
* **innerHTML** - setting this redraws an element from a string. Always `esc()` dynamic text.
* **Event delegation** - one listener on a parent handles clicks for all children.
* **Salt + hash** - a random value mixed into the password before one-way hashing.
* **XSS** - attacker's script running on your page; prevented by escaping.
* **CSP** - a browser rule limiting which scripts may run.
* **Snapshot** - a saved copy (the order keeps the price at purchase time).
* **Slug / id** - the short unique text used in URLs (`men-shirts`).
