# Brandstore - fashion e-commerce storefront

**New developer? Start with [MANUAL.md](MANUAL.md).**

Plain **HTML + CSS + JavaScript + Bootstrap 5.3** rebuild of the original Angular "Brandstore" project
(`ecom-main`), restyled after Myntra / Nykaa Fashion. No build step, no framework, no backend needed.

## Run it
Open `index.html`, or serve the folder (recommended):

    python3 -m http.server 8080      # then visit http://localhost:8080

Bootstrap is vendored in `vendor/bootstrap/` (CSS + JS bundle with Popper), so the site works offline.
The only external request is the optional Inter font from Google Fonts (falls back to system fonts).

## Getting started

The store ships empty: no demo accounts, products, reviews or coupons. Create a seller account at
`seller/login.html` (Sign up), then use Add product. Fill in your business details in `js/config.js`
(phone, email, address, social links). Coupons go in `js/data.js` (`COUPONS`).

## What is included
**Storefront:** home (hero carousel, deal strip, category tiles, trending/best-seller rails), mega-menu navigation,
live search suggestions, product listing (filters: category, brand, price, colour, size, discount, rating, stock;
7 sort options; pagination; URL-shareable state; mobile filter/sort drawers), product page (gallery + zoom, size
picker + size chart, PIN-code delivery check, offers, specs, reviews with write-a-review, similar and recently viewed),
shopping bag (qty/size change, move to wishlist, coupons, free-delivery progress), wishlist, checkout (address book,
cash on delivery (online payments need a gateway, see below)), order confirmation, my orders (filter, search, cancel),
order tracking + printable invoice, account (profile, addresses, change password), contact, FAQ, About, Shipping,
Returns, Privacy, Terms, 404.

**Seller Hub** (from your original seller module): seller login/sign-up, dashboard with KPIs, add / edit / delete
products with image upload (auto-resized), received orders with status updates. Sellers must be approved by an admin
(`admin/dashboard.html`) before their products appear on the storefront.

**Production hygiene:** responsive (mobile-first Bootstrap grid), WCAG-minded (skip link, labels, focus states,
aria-live, keyboard-navigable search, reduced-motion), all dynamic text HTML-escaped (XSS-safe), strict
Content-Security-Policy, no inline scripts, SEO meta + Open Graph + JSON-LD (Product, Organization),
`sitemap.xml`, `robots.txt`, web manifest, security/caching headers (`_headers`), cookie notice, print stylesheet.

## Project layout
    index.html, products.html, product.html, cart.html, checkout.html, orders.html, order.html, ...
    seller/            login.html, dashboard.html, product-form.html
    css/style.css      design tokens + all components
    js/art.js          small SVG helper (fallback image)
    js/config.js       your business details (phone, email, address, social links)
    tools/build.py     generates all .html pages (run: python3 tools/build.py)
    admin/             login.html, dashboard.html (seller verification)
    js/data.js         categories, sizes, coupons (no products)
    js/store.js        data layer: BS.catalog / auth / cart / wish / orders / addrs / seller
    js/ui.js           header, mega menu, search, footer, toasts, product card
    js/forms.js        shared address form
    js/pages/*.js      one script per page
    vendor/bootstrap/  Bootstrap 5.3 CSS + JS bundle (from your project's build)

## Before going live (important)
This is a complete, working **front-end**. State (accounts, bag, orders, seller products) is kept in the
browser's localStorage, and only cash on delivery exists (no online payments). To take real orders you must connect a backend:

1. **Backend** - every page talks only to the `BS.*` API in `js/store.js`. Replace those function bodies with
   `fetch()` calls to your server (your original json-server / Render API at `/products`, `/users`, `/cart`,
   `/orders` maps directly onto `catalog`, `auth`, `cart`, `orders`). Passwords must be verified server-side
   (the demo hashes them in the browser, which is **not** secure authentication).
2. **Payments** - integrate a gateway (Razorpay / Cashfree / PayU). The checkout card form must be replaced by
   the gateway's hosted fields; never send raw card data to your own server.
3. **Domain** - set `SITE` in the build script to your real https domain to emit the sitemap and og:image URLs.
4. **Legal** - have the Privacy, Terms, Returns pages and company address in `contact.html` reviewed for your business.
5. **Images** - the generated product art is a placeholder; upload real photos via the Seller Hub or add image
   URLs in `js/data.js`.
6. **Hosting** - any static host works (Netlify, Vercel, Cloudflare Pages, GitHub Pages, nginx). Serve over HTTPS
   and apply the headers in `_headers` (or the equivalent for your host).

Brand colours live at the top of `css/style.css` (`--brand`, `--brand-2`, ...).

## Admin and seller verification

Open `admin/login.html`. The first visit creates the administrator account (it is locked afterwards). New seller
accounts start as "pending" and cannot list products; the admin approves, rejects or suspends them from
`admin/dashboard.html`. Only approved sellers' products show on the storefront.
