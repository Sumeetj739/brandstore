/* ============================================================
 * seller-form.js - ADD / EDIT PRODUCT form for sellers
 * ------------------------------------------------------------
 * LOADED BY : seller/product-form.html (and ?id=<product id> to edit)
 * NEEDS     : BS.seller, BS.catalog, BSData (categories, colours), BSUI
 * DATA      : writes with BS.seller.save(sellerId, data, id). Photos are resized in the browser and stored as data: URLs
 * FLOW
 *   1. Guard: seller only, and only an APPROVED seller sees the form (otherwise a 'Verification pending' message).
 *   2. Editing: the product is looked up in the seller's own list; adding starts from an empty object.
 *   3. The form is built from BSData: Category dropdown from CATS, Colour from COLORS, Pattern from PAT_WORD.
 *   4. Photos (max 4): each file is checked (type, 8 MB), drawn on a 640x800 canvas and saved as a smaller JPEG so it fits in localStorage.
 *   5. Submit -> BS.seller.validate() returns { field: message } -> fieldError() -> BS.seller.save() -> back to the dashboard.
 *      save() refuses again if the seller is not approved (a second check, never trust only the screen).
 * ============================================================ */
(function () {
  'use strict';
  var U = BS.util, esc = U.esc, I = BSUI.icon, root = document.getElementById('sfRoot');
  var me = BS.auth.require('seller', '../'); if (!me) return;
  var id = U.qs().id, p = id ? BS.seller.mine(me.id).filter(function (x) { return x.id === id; })[0] : null;
  var st = BS.seller.status(me.id);
  if (st.status !== 'approved') { root.innerHTML = BSUI.empty('info', st.status === 'pending' ? 'Verification pending' : 'Seller account ' + st.status, st.status === 'pending' ? 'Your account is being reviewed. You can add products as soon as it is approved.' : (st.note || 'Please contact support.'), '<a class="btn btn-brand" href="dashboard.html">Back to dashboard</a>'); return; }
  if (id && (!p || p.seller !== me.id)) { root.innerHTML = BSUI.empty('info', 'Product not found', 'You can only edit products you have listed.', '<a class="btn btn-brand" href="dashboard.html">Back to dashboard</a>'); return; }
  p = p || { sizes: [], images: [] };
  var images = (p.images || []).slice(), MAXIMG = 4;
  document.getElementById('sfTitle').textContent = id ? 'Edit product' : 'Add new product';

  /* opt()/field(): tiny helpers that build <option> and input markup (values are escaped). */
  function opt(v, t, sel) { return '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(t) + '</option>'; }
  function field(n, l, v, a, col) { return '<div class="' + (col || 'col-md-6') + '"><label class="form-label" for="f-' + n + '">' + l + '</label><input class="form-control" id="f-' + n + '" name="' + n + '" value="' + esc(v == null ? '' : v) + '" ' + (a || '') + '><div class="invalid-feedback"></div></div>'; }
  var groups = BS.catalog.top.map(function (t) { return '<optgroup label="' + esc(t.name) + '">' + BS.catalog.cats.filter(function (c) { return c.top === t.id; }).map(function (c) { return opt(c.id, c.name, p.cat === c.id); }).join('') + '</optgroup>'; }).join('');
  root.innerHTML = '<form id="pf" class="row g-3" novalidate>' +
    field('brand', 'Brand', p.brand, 'maxlength="40"') + '<div class="col-md-6"><label class="form-label" for="f-cat">Category</label><select class="form-select" id="f-cat" name="cat"><option value="">Select category</option>' + groups + '</select><div class="invalid-feedback"></div></div>' +
    field('name', 'Product name', p.name, 'maxlength="120" placeholder="e.g. Men Navy Blue Slim Fit Casual Shirt"', 'col-12') +
    field('mrp', 'MRP (₹)', p.mrp, 'type="number" min="1" step="1" inputmode="numeric"', 'col-md-3') + field('price', 'Selling price (₹)', p.price, 'type="number" min="1" step="1" inputmode="numeric"', 'col-md-3') + field('stock', 'Stock quantity', p.stock == null ? 10 : p.stock, 'type="number" min="0" step="1" inputmode="numeric"', 'col-md-3') +
    '<div class="col-md-3"><label class="form-label" for="f-color">Colour</label><select class="form-select" id="f-color" name="color"><option value="">Select</option>' + Object.keys(BSData.COLORS).map(function (c) { return opt(c, c, p.color === c); }).join('') + '</select><div class="invalid-feedback"></div></div>' +
    '<div class="col-md-6"><label class="form-label" for="f-pattern">Pattern</label><select class="form-select" id="f-pattern" name="pattern">' + Object.keys(BSData.PAT_WORD).map(function (k) { return opt(k, BSData.PAT_WORD[k], (p.pattern || 'solid') === k); }).join('') + '</select></div>' + field('fabric', 'Fabric / material (optional)', p.fabric, 'maxlength="60"') +
    '<div class="col-12"><label class="form-label" for="f-sizes">Sizes <span class="text-muted fw-normal">(comma separated - leave blank for category defaults)</span></label><input class="form-control" id="f-sizes" name="sizes" value="' + esc((p.sizes || []).join(', ')) + '" placeholder="S, M, L, XL"></div>' +
    '<div class="col-12"><label class="form-label" for="f-description">Description</label><textarea class="form-control" id="f-description" name="description" rows="4" maxlength="800">' + esc(p.description || '') + '</textarea><div class="invalid-feedback"></div></div>' +
    '<div class="col-12"><span class="form-label d-block">Product images <span class="text-muted fw-normal">(up to ' + MAXIMG + '; add at least one photo so customers can see the product)</span></span><label class="img-drop d-block" id="drop" for="f-img">' + I('upload') + ' Click to upload or drop images here<br><small>JPG, PNG or WebP</small></label><input id="f-img" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden><div class="thumbs" id="thumbs"></div></div>' +
    '<div class="col-12 text-danger small" id="sfErr" role="alert"></div><div class="col-12 d-flex gap-2"><button class="btn btn-brand" type="submit">' + (id ? 'Save changes' : 'Publish product') + '</button><a class="btn btn-outline-dark" href="dashboard.html">Cancel</a></div></form>';

  var thumbs = document.getElementById('thumbs');
  function drawThumbs() { thumbs.innerHTML = images.map(function (u, i) { return '<div><img src="' + u + '" alt="Uploaded image ' + (i + 1) + '"><button type="button" data-rm="' + i + '" aria-label="Remove image ' + (i + 1) + '">&times;</button></div>'; }).join(''); }
  drawThumbs();
  thumbs.addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) { images.splice(+b.dataset.rm, 1); drawThumbs(); } });

  /* shrink(): validates one image and returns a Promise of a resized JPEG data URL. */
  function shrink(file) {
    return new Promise(function (res, rej) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return rej(new Error('Only JPG, PNG or WebP images are allowed.'));
      if (file.size > 8 * 1024 * 1024) return rej(new Error('Image is too large (max 8 MB).'));
      var r = new FileReader();
      r.onerror = function () { rej(new Error('Could not read the image.')); };
      r.onload = function () {
        var im = new Image(); im.onerror = function () { rej(new Error('Invalid image file.')); };
        im.onload = function () {
          var W = 640, H = 800, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
          x.fillStyle = '#f5f5f6'; x.fillRect(0, 0, W, H);
          var s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
          res(c.toDataURL('image/jpeg', .8));
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  /* addFiles(): handles both the file picker and drag-and-drop, respecting the 4-image limit. */
  function addFiles(files) {
    var arr = Array.prototype.slice.call(files).slice(0, MAXIMG - images.length), er = document.getElementById('sfErr'); er.textContent = '';
    if (!arr.length) { er.textContent = 'You can upload up to ' + MAXIMG + ' images.'; return; }
    Promise.all(arr.map(shrink)).then(function (u) { images = images.concat(u); drawThumbs(); }).catch(function (x) { er.textContent = x.message; });
  }
  document.getElementById('f-img').addEventListener('change', function (e) { addFiles(e.target.files); e.target.value = ''; });
  var drop = document.getElementById('drop');
  ['dragover', 'dragenter'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.remove('over'); if (n === 'drop') addFiles(e.dataTransfer.files); }); });

  /* Submit: collect values -> validate -> save. Errors never reach storage. */
  document.getElementById('pf').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, g = function (n) { return f.elements[n].value.trim(); };
    var d = { brand: g('brand'), cat: g('cat'), name: g('name'), mrp: +g('mrp'), price: +g('price'), stock: g('stock') === '' ? NaN : +g('stock'), color: g('color'), pattern: g('pattern'), fabric: g('fabric'), description: g('description'),
      sizes: g('sizes') ? g('sizes').split(',').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 12) : [], images: images };
    var er = BS.seller.validate(d); BSUI.fieldError(f, er); if (Object.keys(er).length) return;
    try { BS.seller.save(me.id, d, id || null); BSUI.toast(id ? 'Product updated' : 'Product published'); setTimeout(function () { location.href = 'dashboard.html'; }, 500); }
    catch (x) { document.getElementById('sfErr').textContent = x.message; }
  });
})();
