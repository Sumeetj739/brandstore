/*!
 * ============================================================
 * data.js - fixed SHOP SETTINGS (no products live here any more)
 * ------------------------------------------------------------
 * LOADED BY : every page, BEFORE store.js
 * EXPOSES   : window.BSData
 *     TOP        the 5 top-level departments (Men, Women, Kids, Home & Living, Beauty)
 *     CATS       every category: id, which department it belongs to (top), default sizes,
 *                and 'kinds' (used by art.js; kept for category icons)
 *     COLORS     colour name -> hex code (the seller's Colour dropdown + colour filter)
 *     SIZES      named size lists used by CATS
 *     PAT_WORD   pattern id -> display word (Solid, Striped ...)
 *     STATES     Indian states for the address form
 *     COUPONS    list of coupon rules - EMPTY until you add real ones (see below)
 *     products   always empty: real products are created by sellers and kept by store.js
 *     FREE_SHIPPING_MIN / SHIPPING_FEE / COD_FEE   money rules used by BS.summary()
 *
 * WHAT YOU EDIT HERE
 *   - add a category: add one line to CATS (id must be unique, 'top' must exist in TOP)
 *   - change delivery rules: edit the three numbers at the bottom
 *   - add a coupon: see the COUPONS comment
 * ============================================================
 */
(function (w) {
  'use strict';

  /* ---------- taxonomy ---------- */
  /* TOP: the departments shown in the header menu and as filters. 'id' is used in URLs (products.html?top=men). */
  var TOP = [
    { id: 'men', name: 'Men' },
    { id: 'women', name: 'Women' },
    { id: 'kids', name: 'Kids' },
    { id: 'home', name: 'Home & Living' },
    { id: 'beauty', name: 'Beauty' }
  ];

  /* COLORS: the names a seller can pick and the hex colour used for swatches/filters. */
  var COLORS = {
    'Black': '#23272e', 'White': '#f6f6f2', 'Navy Blue': '#1f2f55', 'Red': '#c63a2f', 'Maroon': '#7b1e2b',
    'Olive': '#6b7a3a', 'Mustard': '#d9a521', 'Teal': '#1f7a7a', 'Pink': '#e8789f', 'Lavender': '#a68ad8',
    'Beige': '#d8c3a0', 'Grey': '#8b9097', 'Blue': '#3b78c4', 'Green': '#2f8f5b', 'Brown': '#7a5236',
    'Peach': '#f2a283', 'Mint': '#8fd3bb', 'Coral': '#f26b5b', 'Orange': '#ee7d2d', 'Yellow': '#f0cf47', 'Purple': '#6d3f9e', 'Rust': '#b0522c'
  };

  /* SZ: ready-made size lists. A category points to one of them (SZ.top = XS-XXL, SZ.jeansM = waist sizes ...). */
  var SZ = {
    top: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    topW: ['XS', 'S', 'M', 'L', 'XL'],
    jeansM: ['28', '30', '32', '34', '36', '38'],
    jeansW: ['26', '28', '30', '32', '34'],
    shoeM: ['UK6', 'UK7', 'UK8', 'UK9', 'UK10', 'UK11'],
    shoeW: ['UK3', 'UK4', 'UK5', 'UK6', 'UK7'],
    shoeK: ['UK10C', 'UK11C', 'UK12C', 'UK13C', 'UK1', 'UK2'],
    kids: ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y'],
    free: ['Free Size'],
    saree: ['Free Size'],
    bed: ['Single', 'Double', 'King'],
    perfume: ['30 ml', '50 ml', '100 ml'],
    serum: ['15 ml', '30 ml', '50 ml'],
    lip: ['3.5 g']
  };

  /* PAT_WORD: pattern id -> text shown on the product page and in search words. */
  var PAT_WORD = { solid: 'Solid', stripes: 'Striped', hstripes: 'Horizontal Striped', checks: 'Checked', dots: 'Polka Dot', floral: 'Floral Print', print: 'Printed', ikat: 'Ethnic Motif' };

  /* kind -> [id, top, name, art kind(s), gender word, price range, sizes, brand key, fabric key, patterns, name templates] */
  /* CATS: one line per category. Fields: id (unique, used in URLs ?cat=), top (department id), name,
     g (Men/Women/Boys...), sizes (default size list), kinds (icon/art keys). The seller form builds its Category
     dropdown from this list, and the listing page builds its filters from it. */
  var CATS = [
    { id: 'men-tshirts', top: 'men', name: 'T-Shirts', kinds: ['tshirt', 'polo'], g: 'Men', sizes: SZ.top },
    { id: 'men-shirts', top: 'men', name: 'Shirts', kinds: ['shirt'], g: 'Men', sizes: SZ.top },
    { id: 'men-jeans', top: 'men', name: 'Jeans', kinds: ['jeans'], g: 'Men', sizes: SZ.jeansM },
    { id: 'men-trousers', top: 'men', name: 'Trousers', kinds: ['trousers'], g: 'Men', sizes: SZ.jeansM },
    { id: 'men-jackets', top: 'men', name: 'Jackets', kinds: ['jacket'], g: 'Men', sizes: SZ.top },
    { id: 'men-kurtas', top: 'men', name: 'Kurtas', kinds: ['kurta'], g: 'Men', sizes: SZ.top },
    { id: 'men-sneakers', top: 'men', name: 'Sneakers', kinds: ['sneaker'], g: 'Men', sizes: SZ.shoeM },
    { id: 'men-watches', top: 'men', name: 'Watches', kinds: ['watch'], g: 'Men', sizes: SZ.free },

    { id: 'women-dresses', top: 'women', name: 'Dresses', kinds: ['dress'], g: 'Women', sizes: SZ.topW },
    { id: 'women-kurtas', top: 'women', name: 'Kurtas & Suits', kinds: ['kurta'], g: 'Women', sizes: SZ.topW },
    { id: 'women-tops', top: 'women', name: 'Tops', kinds: ['tshirt', 'polo'], g: 'Women', sizes: SZ.topW },
    { id: 'women-jeans', top: 'women', name: 'Jeans', kinds: ['jeans'], g: 'Women', sizes: SZ.jeansW },
    { id: 'women-sarees', top: 'women', name: 'Sarees', kinds: ['saree'], g: 'Women', sizes: SZ.saree },
    { id: 'women-handbags', top: 'women', name: 'Handbags', kinds: ['bag'], g: 'Women', sizes: SZ.free },
    { id: 'women-heels', top: 'women', name: 'Heels', kinds: ['heel'], g: 'Women', sizes: SZ.shoeW },
    { id: 'women-watches', top: 'women', name: 'Watches', kinds: ['watch'], g: 'Women', sizes: SZ.free },

    { id: 'kids-tshirts', top: 'kids', name: 'Boys T-Shirts', kinds: ['tshirt'], g: 'Boys', sizes: SZ.kids },
    { id: 'kids-frocks', top: 'kids', name: 'Girls Frocks', kinds: ['frock'], g: 'Girls', sizes: SZ.kids },
    { id: 'kids-sneakers', top: 'kids', name: 'Kids Shoes', kinds: ['sneaker'], g: 'Kids', sizes: SZ.shoeK },

    { id: 'home-bedsheets', top: 'home', name: 'Bedsheets', kinds: ['bedsheet'], g: '', sizes: SZ.bed },
    { id: 'home-cushions', top: 'home', name: 'Cushion Covers', kinds: ['cushion'], g: '', sizes: SZ.free },

    { id: 'beauty-lipstick', top: 'beauty', name: 'Lipsticks', kinds: ['lipstick'], g: '', sizes: SZ.lip },
    { id: 'beauty-perfume', top: 'beauty', name: 'Perfumes', kinds: ['perfume'], g: '', sizes: SZ.perfume },
    { id: 'beauty-skincare', top: 'beauty', name: 'Skincare', kinds: ['serum'], g: '', sizes: SZ.serum }
  ];

  /* The store starts empty. Real products are added by a seller
     (seller/login.html -> Add product) or pushed into this array from your own data. */
  var products = [];   // stays empty: real products come from sellers (store.js)

  /* No coupons are defined. Add objects like
     { code: 'SAVE10', title: '10% off', desc: 'On orders above ₹999', type: 'pct', value: 10, cap: 300, min: 999 } */
  /* Each coupon: code, title, desc, type 'flat' (rupees off) or 'pct' (percent off), value, min (minimum
     order), cap (max rupees for pct). store.js evalCoupon() applies them; cart.js/product.js show them. */
  var COUPONS = [];

  var STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Jammu & Kashmir', 'Chandigarh', 'Puducherry'];

  /* Expose everything on one global so other scripts can read it (there is no module system on purpose,
     so the site also works when you just double-click index.html). */
  w.BSData = {
    STATES: STATES,
    TOP: TOP, CATS: CATS, COLORS: COLORS, products: products, COUPONS: COUPONS, SIZES: SZ, PAT_WORD: PAT_WORD,
    FREE_SHIPPING_MIN: 799, SHIPPING_FEE: 79, COD_FEE: 0
  };
})(window);
