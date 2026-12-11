#!/usr/bin/env python3
"""
============================================================
tools/build.py - GENERATES EVERY .html FILE of the website
------------------------------------------------------------
WHY IT EXISTS
  All pages share the same <head>, scripts and body layout. Instead of copy-pasting
  that into 20 files, this script holds ONE template (shell()) and writes each page.
  The pages themselves are nearly empty: JavaScript (js/ui.js + js/pages/*.js) fills
  them in the browser.

HOW TO USE
  python3 tools/build.py          # run from anywhere; writes into the project folder
  Never edit the generated .html files by hand - your change is lost on the next build.
  To change a page: edit the matching block below, run the script, refresh the browser.

KEY IDEAS
  shell(name, title, desc, body, scripts, ...) builds a full page:
      - <meta> tags (SEO, Open Graph, phone web-app settings)
      - a Content-Security-Policy (CSP) that only allows our own scripts (security)
      - <body data-nav data-layout data-role data-tabbar data-mhead>  <- settings read by ui.js
      - the script list: bootstrap, art.js, data.js, store.js, config.js, ui.js + the page script
  write(path, html) saves one file.
  The blocks further down (home, listing, product, cart/checkout, admin, seller, contact,
  about, faq, 404, misc files) each call write() with the page body and its page script.

SETTINGS
  SITE  : set to your real domain (https://yourshop.com) to produce sitemap.xml and og:image links.
============================================================
"""
import os, json, datetime

# OUT = the project root (the folder that contains tools/). Works wherever the project is copied.
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = ''  # set to the real https://yourdomain before launch to emit sitemap/OG image URLs

CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
       "font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self'; "
       "form-action 'self'; base-uri 'self'; object-src 'none'")


def shell(name, title, desc, body, scripts=(), root='', nav='', layout='', index=True, extra_body_attr='', head_extra='', main_class='', role='', tabbar=None, mhead=None):
    OFF = {'products.html', 'product.html', 'cart.html', 'checkout.html', 'login.html', 'order.html'}
    if tabbar is None: tabbar = 'off' if (name in OFF and not root) else 'on'
    if mhead is None: mhead = 'search' if name in ('index.html', 'products.html') else 'back'
    r = root
    robots = '' if index else '<meta name="robots" content="noindex, nofollow">\n'
    js = ['vendor/bootstrap/bootstrap.bundle.min.js', 'js/art.js', 'js/data.js', 'js/store.js', 'js/config.js', 'js/ui.js'] + list(scripts)
    js_tags = '\n'.join('<script src="%s%s"></script>' % (r, s) for s in js)
    og_image = f'<meta property="og:image" content="{SITE}/img/logo-wide.png">\n' if SITE else ''
    full_title = title if title.startswith('Brandstore') else title + ' | Brandstore'
    path = ('seller/' if root else '') + name
    return f'''<!doctype html>
<html lang="en" data-root="{r}">
<head>
<!-- GENERATED FILE: edit tools/build.py (and the page script in js/pages/), then run python3 tools/build.py -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Brandstore">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<title>{full_title}</title>
<meta name="description" content="{desc}">
{robots}<meta name="theme-color" content="#ef4d36">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Brandstore">
<meta property="og:title" content="{full_title}">
<meta property="og:description" content="{desc}">
{og_image}<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{r}favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="{r}img/icon-192.png">
<link rel="apple-touch-icon" href="{r}img/icon-180.png">
<link rel="manifest" href="{r}manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;display=swap">
<link rel="stylesheet" href="{r}vendor/bootstrap/bootstrap.min.css">
<link rel="stylesheet" href="{r}css/style.css">
{head_extra}</head>
<body data-nav="{nav}" data-layout="{layout}" data-role="{role}" data-tabbar="{tabbar}" data-mhead="{mhead}" {extra_body_attr}>
<noscript><div class="ns" style="background:#fff3cd;padding:14px;text-align:center">Brandstore needs JavaScript to run. Please enable JavaScript in your browser.</div></noscript>
<div id="app-header"></div>
<main id="main" class="{main_class}">
{body}
</main>
<div id="app-footer"></div>
{js_tags}
</body>
</html>
'''


def write(rel, content):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf8').write(content)


def static(name, title, desc, inner, **kw):
    body = f'<div class="wrap page-pad"><div class="static">{inner}</div></div>'
    write(name, shell(name, title, desc, body, **kw))


# ---------------------------------------------------------------- home
home_body = '''
<section class="cat-strip" aria-label="Categories"><div class="cat-strip-in" id="catStrip"></div></section>
<section class="hero" aria-label="Featured offers">
  <div id="hero" class="carousel slide" data-bs-ride="carousel" data-bs-interval="5500" data-bs-pause="hover">
    <div class="carousel-indicators" id="heroInd"></div>
    <div class="carousel-inner" id="heroSlides"></div>
    <button class="carousel-control-prev" type="button" data-bs-target="#hero" data-bs-slide="prev"><span class="carousel-control-prev-icon" aria-hidden="true"></span><span class="visually-hidden">Previous</span></button>
    <button class="carousel-control-next" type="button" data-bs-target="#hero" data-bs-slide="next"><span class="carousel-control-next-icon" aria-hidden="true"></span><span class="visually-hidden">Next</span></button>
  </div>
</section>
<div class="wrap">
  <section class="section" aria-label="Deals"><div class="deal-strip" id="dealStrip"></div></section>
  <section class="section" aria-labelledby="h-cat"><div class="sec-h"><h2 id="h-cat">Shop by category</h2></div><div class="cat-tiles" id="catTiles"></div></section>
  <section class="section" aria-labelledby="h-trend"><div class="sec-row"><h2 id="h-trend">Trending now</h2><a href="products.html?flag=trending">View all &rarr;</a></div><div class="rail" id="trendRail"></div></section>
  <section class="section" aria-label="Promotions"><div class="promo-banners" id="promoBanners"></div></section>
  <section class="section" aria-labelledby="h-deal"><div class="sec-h"><h2 id="h-deal">Deals of the day</h2><p>Biggest discounts, hand-picked for you</p></div><div class="pgrid" id="dealGrid"></div><div class="text-center mt-4"><a class="btn btn-outline-dark btn-lg-x" href="products.html?disc=50">See all deals</a></div></section>
  <section class="section" aria-labelledby="h-brands"><div class="sec-h"><h2 id="h-brands">Top brands</h2></div><div class="brand-chips" id="brandChips"></div></section>
  <section class="section" aria-labelledby="h-best"><div class="sec-row"><h2 id="h-best">Best sellers</h2><a id="bestAll" href="products.html">View all &rarr;</a></div><div class="tab-nav" id="bestTabs" role="tablist"></div><div class="pgrid" id="bestGrid"></div></section>
  <section class="section" id="rvSec" hidden aria-labelledby="h-rv"><div class="sec-row"><h2 id="h-rv">Recently viewed</h2></div><div class="rail" id="rvRail"></div></section>
</div>
'''
org = json.dumps({"@context": "https://schema.org", "@type": "Organization", "name": "Brandstore", **({"url": SITE, "logo": SITE + "/img/logo-wide.png"} if SITE else {})})
write('index.html', shell('index.html', 'Brandstore - Online Shopping for Men, Women & Kids Fashion, Beauty and Home',
      'Shop the latest fashion for men, women and kids, plus beauty and home. Free delivery above ₹799, easy 14-day returns and secure payments at Brandstore.',
      home_body, ['js/pages/home.js'], nav='', head_extra='<script type="application/ld+json">%s</script>\n' % org))

# ---------------------------------------------------------------- listing
listing_body = '''
<div class="wrap page-pad">
  <nav class="crumbs" id="crumbs" aria-label="Breadcrumb"></nav>
  <div class="lh"><h1 id="lTitle">Products</h1><div class="sortbox desk"><label for="sortSel">Sort by :</label><select class="form-select" id="sortSel"></select></div></div>
  <div class="mob-bar no-print"><button type="button" data-bs-toggle="offcanvas" data-bs-target="#sortCanvas">SORT</button><button type="button" data-bs-toggle="offcanvas" data-bs-target="#filterCanvas">FILTER <span id="fCnt"></span></button></div>
  <div class="chips" id="chips"></div>
  <div class="listing">
    <aside class="filters filters-d" id="filtersD" aria-label="Filters"></aside>
    <section aria-live="polite"><div id="grid"></div><div id="pager"></div></section>
  </div>
</div>
<div class="offcanvas offcanvas-end" tabindex="-1" id="filterCanvas" aria-labelledby="fcT"><div class="offcanvas-header"><h2 class="offcanvas-title h6 fw-bold text-uppercase" id="fcT">Filters</h2><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button></div><div class="offcanvas-body p-0" id="filtersM"></div><div class="p-3 border-top"><button class="btn btn-brand w-100" data-bs-dismiss="offcanvas" type="button">Show results</button></div></div>
<div class="offcanvas offcanvas-bottom" tabindex="-1" id="sortCanvas" aria-labelledby="scT" style="height:auto"><div class="offcanvas-header"><h2 class="offcanvas-title h6 fw-bold text-uppercase" id="scT">Sort by</h2><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button></div><div class="offcanvas-body pt-0" id="sortM"></div></div>
'''
write('products.html', shell('products.html', 'Shop Online', 'Browse thousands of styles for men, women and kids. Filter by brand, size, colour and price.', listing_body, ['js/pages/listing.js']))

# ---------------------------------------------------------------- product
write('product.html', shell('product.html', 'Product', 'Product details at Brandstore.', '<div class="wrap page-pad" id="pdpRoot"></div>', ['js/pages/product.js']))

# ---------------------------------------------------------------- cart / checkout
write('cart.html', shell('cart.html', 'Shopping Bag', 'Review the items in your shopping bag.', '<div class="wrap page-pad"><div id="cartRoot"></div></div>', ['js/pages/cart.js'], index=False))
write('checkout.html', shell('checkout.html', 'Checkout', 'Choose your delivery address and payment method.', '<div class="wrap page-pad"><div id="coRoot"></div></div>', ['js/forms.js', 'js/pages/checkout.js'], index=False))
write('order-success.html', shell('order-success.html', 'Order Placed', 'Your order has been placed.', '<div class="wrap page-pad"><div id="osRoot"></div></div>', ['js/pages/order-success.js'], index=False))
write('orders.html', shell('orders.html', 'My Orders', 'Track and manage your orders.', '<div class="wrap page-pad"><h1 class="page-h">My orders</h1><div id="ordRoot"></div></div>', ['js/pages/orders.js'], index=False))
write('order.html', shell('order.html', 'Order Details', 'Order details and tracking.', '<div class="wrap page-pad"><div id="odRoot"></div></div>', ['js/pages/order.js'], index=False))
write('wishlist.html', shell('wishlist.html', 'My Wishlist', 'Your saved items.', '<div class="wrap page-pad"><h1 class="page-h">My wishlist <small id="wlCount"></small></h1><div id="wlRoot"></div></div>', ['js/pages/wishlist.js'], index=False))
write('login.html', shell('login.html', 'Login or Sign up', 'Log in to Brandstore to track orders and checkout faster.', '<div class="wrap"><div id="authRoot"></div></div>', ['js/pages/auth.js'], index=False, role='user'))
write('account.html', shell('account.html', 'My Account', 'Manage your profile and addresses.', '<div class="wrap page-pad"><h1 class="page-h">My account</h1><div id="accRoot"></div></div>', ['js/forms.js', 'js/pages/account.js'], index=False))

# ---------------------------------------------------------------- admin
write('admin/login.html', shell('login.html', 'Admin Sign in', 'Administrator access.', '<div class="wrap"><div id="authRoot"></div></div>', ['js/pages/auth.js'], root='../', layout='', index=False, role='admin', tabbar='off', mhead='back'))
write('admin/dashboard.html', shell('dashboard.html', 'Admin Dashboard', 'Verify sellers.', '<div class="wrap page-pad"><div id="adRoot"></div></div>', ['js/pages/admin-dashboard.js'], root='../', layout='admin', nav='dash', index=False, tabbar='off'))
# ---------------------------------------------------------------- seller
write('seller/login.html', shell('login.html', 'Seller Login', 'Sell on Brandstore: log in to your seller account.', '<div class="wrap"><div id="authRoot"></div></div>', ['js/pages/auth.js'], root='../', layout='', index=False, role='seller'))
write('seller/dashboard.html', shell('dashboard.html', 'Seller Dashboard', 'Manage your products and orders.', '<div class="wrap page-pad"><div id="sdRoot"></div></div>', ['js/pages/seller-dashboard.js'], root='../', layout='seller', nav='dash', index=False))
write('seller/product-form.html', shell('product-form.html', 'Seller Product', 'Add or edit a product.', '<div class="wrap page-pad"><div style="max-width:860px;margin:0 auto"><h1 class="page-h" id="sfTitle">Add new product</h1><div class="card-b"><div class="cb-p" id="sfRoot"></div></div></div></div>', ['js/pages/seller-form.js'], root='../', layout='seller', nav='add', index=False))

# ---------------------------------------------------------------- contact
contact_inner = '''
<h1>Contact us</h1><p>Questions about an order, a return or a product? Send us a message and our team will reply within one working day.</p>
<div class="row g-4"><div class="col-md-7"><div class="card-b"><div class="cb-p">
<div id="cOk" class="text-center py-4" hidden><h2 class="h5 fw-bold text-success">Message sent!</h2><p class="mb-0">Thank you for reaching out. We will get back to you within one working day.</p></div>
<form id="contactForm" class="row g-3" novalidate>
<div class="col-md-6"><label class="form-label" for="c-name">Your name</label><input class="form-control" id="c-name" name="name" autocomplete="name" maxlength="60"><div class="invalid-feedback"></div></div>
<div class="col-md-6"><label class="form-label" for="c-email">Email</label><input class="form-control" id="c-email" name="email" type="email" autocomplete="email" maxlength="80"><div class="invalid-feedback"></div></div>
<div class="col-12"><label class="form-label" for="c-topic">Topic</label><select class="form-select" id="c-topic" name="topic"><option value="">Select a topic</option><option>Order status</option><option>Returns &amp; refunds</option><option>Payment issue</option><option>Product enquiry</option><option>Seller support</option><option>Other</option></select><div class="invalid-feedback"></div></div>
<div class="col-12"><label class="form-label" for="c-msg">Message</label><textarea class="form-control" id="c-msg" name="message" rows="5" maxlength="1000"></textarea><div class="invalid-feedback"></div></div>
<div class="col-12"><button class="btn btn-brand" type="submit">Send message</button></div></form></div></div></div>
<div class="col-md-5"><div class="card-b"><div class="cb-p" id="careBox"></div></div></div></div>
'''
static('contact.html', 'Contact Us', 'Get in touch with Brandstore customer care.', contact_inner, scripts=['js/pages/contact.js'])

# ---------------------------------------------------------------- about
about = '''
<section class="about-hero"><div class="wrap"><h1>Fashion for everyone, delivered with care</h1><p class="lead mb-0">Brandstore brings the best of men's, women's and kids' fashion, beauty and home together in one easy place.</p></div></section>
<div class="wrap page-pad"><div class="static">
<h2>Our story</h2><p>Brandstore began as a small project with a simple idea: shopping for style should be easy, honest and enjoyable. Today we curate thousands of products from independent sellers and growing brands, with transparent pricing and hassle-free returns.</p>
<div class="stat-row my-4"><div><b>200+</b>Styles to explore</div><div><b>24</b>Categories</div><div><b>14 days</b>Easy returns</div><div><b>₹799+</b>Free delivery</div></div>
<h2>What we stand for</h2><ul><li><b>Genuine products.</b> Every item is sourced from verified brands and sellers.</li><li><b>Fair prices.</b> What you see is what you pay, inclusive of all taxes.</li><li><b>Easy returns.</b> Not the right fit? Return it within 14 days.</li><li><b>Open to sellers.</b> Anyone can list products through the <a class="text-brand" href="seller/login.html">Seller Hub</a>.</li></ul>
<a class="btn btn-brand mt-2" href="products.html">Start shopping</a></div></div>
'''
write('about.html', shell('about.html', 'About Us', 'Learn about Brandstore, our story and what we stand for.', about))

# ---------------------------------------------------------------- faq
faqs = [
 ('How do I place an order?', 'Browse or search for a product, choose your size and tap <b>Add to bag</b>. Open your bag, review the items and tap <b>Place order</b>. Log in, choose a delivery address and payment method, and confirm.'),
 ('What payment methods do you accept?', 'We currently accept cash on delivery.'),
 ('How long does delivery take?', 'Most orders arrive in 2 to 5 working days. Enter your PIN code on any product page to see the estimated delivery date.'),
 ('Is delivery free?', 'Delivery is free on orders of ₹799 and above. A delivery fee of ₹79 applies below that amount.'),
 ('How do I return or exchange an item?', 'Go to <a href="orders.html">My orders</a>, open the order and request a return within 14 days of delivery. Items must be unused with tags intact. See our <a href="returns.html">Returns policy</a>.'),
 ('How do I cancel an order?', 'You can cancel an order from <a href="orders.html">My orders</a> until it has been shipped. Refunds are processed to the account you tell us about once the returned item is received and checked.'),
 ('How do I use a coupon?', 'Open your bag and enter the code in the Coupons box, or tap <b>Apply</b> next to an available offer. Only one coupon can be used per order.'),
 ('How can I become a seller?', 'Visit the <a href="seller/login.html">Seller Hub</a>, create a free seller account and apply. Once our team has verified your account you can add products, and they appear on the storefront right away.'),
]
acc = ''.join(f'''<div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button {'' if i==0 else 'collapsed'}" type="button" data-bs-toggle="collapse" data-bs-target="#f{i}" aria-expanded="{'true' if i==0 else 'false'}">{q}</button></h2><div id="f{i}" class="accordion-collapse collapse {'show' if i==0 else ''}" data-bs-parent="#faq"><div class="accordion-body">{a}</div></div></div>''' for i, (q, a) in enumerate(faqs))
static('faq.html', 'Frequently Asked Questions', 'Answers about orders, payments, delivery, returns and more.', f'<h1>Frequently asked questions</h1><div class="accordion mt-4" id="faq">{acc}</div><p class="mt-4">Still need help? <a class="text-brand fw-600" href="contact.html">Contact us</a>.</p>')

static('shipping.html', 'Shipping Policy', 'Delivery timelines, charges and coverage.', '''<h1>Shipping policy</h1>
<h2>Delivery time</h2><p>Orders are dispatched within 24 hours and typically delivered in 2 to 5 working days, depending on your PIN code. The estimated date is shown on each product page and at checkout.</p>
<h2>Delivery charges</h2><p>Delivery is <b>free</b> on orders of ₹799 and above. Orders below ₹799 carry a flat delivery fee of ₹79. Cash on delivery orders carry an additional handling fee of ₹40.</p>
<h2>Tracking</h2><p>Track every order from <a href="orders.html">My orders</a>. Statuses: Order placed, Packed, Shipped, Out for delivery and Delivered.</p>
<h2>Coverage</h2><p>We deliver to most serviceable PIN codes across India. If your PIN code is not serviceable you will be told at checkout.</p>''')

static('returns.html', 'Returns & Refunds', 'Our 14-day easy returns and refund policy.', '''<h1>Returns &amp; refunds</h1>
<h2>14-day returns</h2><p>You can return most products within 14 days of delivery for a refund or exchange, provided they are unused, unwashed and have original tags and packaging.</p>
<h2>Non-returnable items</h2><p>For hygiene reasons, opened beauty products, perfumes, innerwear and customised items cannot be returned unless they arrive damaged or defective.</p>
<h2>Refunds</h2><p>Refunds are issued to the original payment method within 5 to 7 working days of us receiving the item. For cash on delivery orders, refunds are made by bank transfer.</p>
<h2>Cancellations</h2><p>Orders can be cancelled before they are shipped from <a href="orders.html">My orders</a>.</p>''')

static('privacy.html', 'Privacy Policy', 'How Brandstore collects, uses and protects your information.', '''<h1>Privacy policy</h1><p class="text-muted">Last updated: December 2026</p>
<h2>Information we collect</h2><p>We collect the details you provide when you create an account, place an order or contact us: name, email, mobile number and delivery addresses. We also store your bag and wishlist so they are available when you return.</p>
<h2>How we use it</h2><p>To process and deliver orders, provide support, prevent fraud, and (with your consent) send you offers. We never sell your personal information.</p>
<h2>Cookies &amp; local storage</h2><p>We use browser storage to keep you signed in and remember your bag, wishlist and preferences. You can clear this at any time from your browser settings.</p>
<h2>Security</h2><p>Passwords are stored as salted hashes. Payment card details are never stored.</p>
<h2>Your rights</h2><p>You can view and update your information from <a href="account.html">My account</a> or <a href="contact.html">contact us</a> to request deletion.</p>''')

static('terms.html', 'Terms of Use', 'The terms that apply when you use Brandstore.', '''<h1>Terms of use</h1><p class="text-muted">Last updated: December 2026</p>
<h2>Using Brandstore</h2><p>By accessing or using Brandstore you agree to these terms. You must provide accurate information and keep your account credentials confidential.</p>
<h2>Products and pricing</h2><p>We make every effort to display accurate descriptions, images and prices. Colours may vary slightly by screen. We may cancel orders affected by pricing or stock errors and will refund any payment.</p>
<h2>Orders</h2><p>An order is confirmed once you receive an order confirmation. We may refuse or cancel orders where fraud or misuse is suspected.</p>
<h2>Sellers</h2><p>Sellers are responsible for the accuracy and legality of the products they list and must not list prohibited or counterfeit goods.</p>
<h2>Liability</h2><p>To the extent permitted by law, Brandstore is not liable for indirect or consequential losses arising from use of the site.</p>
<h2>Governing law</h2><p>These terms are governed by the laws of India.</p>''')

# ---------------------------------------------------------------- 404
write('404.html', shell('404.html', 'Page not found', 'The page you are looking for could not be found.', '<div class="wrap page-pad"><div class="empty-state"><svg class="i" aria-hidden="true"><use href="#i-search"/></svg><h1 class="h3 fw-bold">404 - Page not found</h1><p>The page you are looking for may have moved or no longer exists.</p><a class="btn btn-brand" href="/index.html">Go to homepage</a></div></div>', index=False))

# ---------------------------------------------------------------- misc files
pages = ['index', 'products', 'about', 'contact', 'faq', 'shipping', 'returns', 'privacy', 'terms']
cats = ['men', 'women', 'kids', 'home', 'beauty']
today = datetime.date.today().isoformat()
if SITE:
  urls = [f'{SITE}/{p}.html' for p in pages] + [f'{SITE}/products.html?top={c}' for c in cats]
  write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(f'  <url><loc>{u.replace("&", "&amp;")}</loc><lastmod>{today}</lastmod></url>' for u in urls) + '\n</urlset>\n')
write('robots.txt', f'User-agent: *\nAllow: /\nDisallow: /seller/\nDisallow: /admin/\nDisallow: /cart.html\nDisallow: /checkout.html\nDisallow: /account.html\nDisallow: /orders.html\nDisallow: /order.html\n' + (f'Sitemap: {SITE}/sitemap.xml\n' if SITE else ''))
write('manifest.webmanifest', json.dumps({"name": "Brandstore", "short_name": "Brandstore", "start_url": "/index.html", "display": "standalone", "background_color": "#ffffff", "theme_color": "#ef4d36",
      "icons": [{"src": "img/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "img/icon-512.png", "sizes": "512x512", "type": "image/png"}]}, indent=2))
write('_headers', '''/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains

/css/*
  Cache-Control: public, max-age=31536000, immutable
/js/*
  Cache-Control: public, max-age=31536000, immutable
/img/*
  Cache-Control: public, max-age=31536000, immutable
/vendor/*
  Cache-Control: public, max-age=31536000, immutable
''')
print('pages written')
