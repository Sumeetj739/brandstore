/* ============================================================
 * auth.js - LOGIN / SIGN UP for shoppers, sellers and the admin (one script, three pages)
 * ------------------------------------------------------------
 * LOADED BY : login.html (role user), seller/login.html (role seller), admin/login.html (role admin)
 *             The role comes from <body data-role="...">, written by tools/build.py.
 * NEEDS     : BS.auth (store.js), BSUI (ui.js)
 * DATA      : accounts are read/written only through BS.auth.register() / BS.auth.login()
 * FLOW
 *   1. If someone is already logged in with this role -> jump to the 'next' page (safeNext()).
 *   2. render() draws the form into #authRoot. Tabs switch between 'login' and 'signup' mode.
 *        - shopper: name, email, optional mobile, password + confirm password
 *        - seller : also store name, mobile, city, optional GSTIN. The account starts as PENDING.
 *        - admin  : only while NO admin exists a 'Set up administrator' form is shown; afterwards
 *                   only 'Sign in'. Nobody else can become admin.
 *   3. On submit every field is validated. Rules: valid email, password 8+ chars with a letter and a
 *      number, CONFIRM PASSWORD must equal the password, seller mobile 10 digits, GSTIN format if typed.
 *      Errors appear under the field via BSUI.fieldError(); nothing is saved while errors exist.
 *   4. Valid -> BS.auth.register(...) or BS.auth.login(...) (both return Promises).
 *      Success -> redirect: shopper index.html, seller/admin dashboard (or the ?next= page).
 *      Failure -> the error text appears above the button.
 * ============================================================ */
(function () {
  'use strict';
  var U = BS.util, I = BSUI.icon, esc = U.esc;
  var role = document.body.getAttribute('data-role') || 'user', isSeller = role === 'seller', isAdmin = role === 'admin';
  var base = (isSeller || isAdmin) ? '../' : '';
  var root = document.getElementById('authRoot');
  var mode = (location.hash === '#signup') ? 'signup' : 'login';
  if (isAdmin) mode = BS.auth.adminExists() ? 'login' : 'signup';

  /* safeNext(): reads ?next=page from the URL but ONLY allows plain relative pages. This blocks 'open redirect'
     attacks (a link that sends you to another website right after login). */
  function safeNext() {
    var n = U.qs().next || '';
    if (!n || /^[a-z]+:|^\/\/|^\\|\.\./i.test(n) || !/^[\w\-./?=&%#,+]+$/.test(n)) return (isSeller || isAdmin) ? 'dashboard.html' : 'index.html';
    return n;
  }
  var cur = BS.auth.current();
  if (cur && cur.role === role) { location.replace(safeNext()); return; }

  /* strength(): 0-4 score that fills the coloured bar under the password box. */
  function strength(p) { var s = 0; if (p.length >= 8) s++; if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return s; }
  /* pwField(): HTML for one password input with a show/hide eye button (used for password AND confirm). */
  function pwField(id, label, ac) {
    return '<div class="mb-3"><label class="form-label" for="' + id + '">' + label + '</label><div class="pw-wrap"><input class="form-control pe-5" id="' + id + '" name="' + id + '" type="password" autocomplete="' + ac + '" maxlength="64"><button type="button" data-eye aria-label="Show password">' + I('eye') + '</button></div><div class="invalid-feedback"></div></div>';
  }
  /* render(): rebuilds the whole form for the current role + mode. It runs again every time the tab changes. */
  function render() {
    var title = isAdmin ? (mode === 'signup' ? 'Set up administrator' : 'Admin sign in') : isSeller ? 'Seller Hub' : (mode === 'login' ? 'Login' : 'Create account');
    var sub = isAdmin ? (mode === 'signup' ? 'Create the first administrator account for this store' : 'Verify sellers and manage the marketplace') : isSeller ? 'Sell your products to millions of shoppers' : (mode === 'login' ? 'Get access to your orders, wishlist and recommendations' : 'Join Brandstore for exclusive offers and faster checkout');
    root.innerHTML = '<div class="auth-wrap"><div class="auth-top"><img src="' + base + 'img/logo-mark.png" alt="" width="56" height="56"><h1>' + title + '</h1><p>' + sub + '</p></div>' +
      (isAdmin ? '' : '<div class="auth-tabs" role="tablist"><button type="button" role="tab" class="' + (mode === 'login' ? 'on' : '') + '" data-mode="login">Login</button><button type="button" role="tab" class="' + (mode === 'signup' ? 'on' : '') + '" data-mode="signup">Sign up</button></div>') +
      '<div class="auth-body"><form id="authForm" novalidate>' +
      (mode === 'signup' ? '<div class="mb-3"><label class="form-label" for="name">Full name</label><input class="form-control" id="name" name="name" autocomplete="name" maxlength="60"><div class="invalid-feedback"></div></div>' + (isSeller ? '<div class="mb-3"><label class="form-label" for="store">Store / business name</label><input class="form-control" id="store" name="store" maxlength="60"><div class="invalid-feedback"></div></div>' : '') : '') +
      (mode === 'signup' && isSeller ? '<div class="mb-3"><label class="form-label" for="phone">Mobile number</label><input class="form-control" id="phone" name="phone" inputmode="numeric" maxlength="10" autocomplete="tel-national"><div class="invalid-feedback"></div></div><div class="mb-3"><label class="form-label" for="city">City</label><input class="form-control" id="city" name="city" maxlength="40" autocomplete="address-level2"><div class="invalid-feedback"></div></div><div class="mb-3"><label class="form-label" for="gstin">GSTIN <span class="text-muted fw-normal">(optional)</span></label><input class="form-control" id="gstin" name="gstin" maxlength="15" autocapitalize="characters"><div class="invalid-feedback"></div></div>' : '') +
      '<div class="mb-3"><label class="form-label" for="email">Email address</label><input class="form-control" id="email" name="email" type="email" autocomplete="email" maxlength="80"><div class="invalid-feedback"></div></div>' +
      (mode === 'signup' && !isSeller && !isAdmin ? '<div class="mb-3"><label class="form-label" for="phone">Mobile number <span class="text-muted fw-normal">(optional)</span></label><input class="form-control" id="phone" name="phone" inputmode="numeric" maxlength="10" autocomplete="tel-national"><div class="invalid-feedback"></div></div>' : '') +
      pwField('password', 'Password', mode === 'login' ? 'current-password' : 'new-password') +
      (mode === 'signup' ? '<div class="pw-meter" aria-hidden="true"><i id="pwBar"></i></div><div class="form-text mb-3">Use 8+ characters with letters and numbers.</div>' + pwField('confirm', 'Confirm password', 'new-password') : '<div class="d-flex justify-content-between align-items-center mb-3"><label class="form-check mb-0"><input class="form-check-input" type="checkbox" name="remember" checked> <span class="form-check-label">Keep me signed in</span></label></div>') +
      '<div class="text-danger small mb-2" id="authErr" role="alert"></div><button class="btn btn-brand w-100 btn-lg-x" type="submit">' + (mode === 'login' ? 'Login' : 'Create account') + '</button>' +
      (mode === 'login' && !isAdmin ? '<p class="small text-center mt-3 mb-0">New here? <a href="#signup" class="text-brand" data-mode="signup">Create ' + (isSeller ? 'a seller' : 'an') + ' account</a></p>' : '') +
      (mode === 'signup' && isSeller ? '<p class="small text-muted mt-3 mb-0">New seller accounts are reviewed before products can be listed.</p>' : '') +
      (mode === 'signup' && !isAdmin ? '<p class="small text-muted mt-3 mb-0">By creating an account you agree to our <a class="text-brand" href="' + base + 'terms.html">Terms of Use</a> and <a class="text-brand" href="' + base + 'privacy.html">Privacy Policy</a>.</p>' : '') +
      '</form>' +
      (isAdmin ? '' : isSeller ? '<p class="small text-center mt-3 mb-0"><a class="text-brand" href="../login.html">Shopping instead? Go to customer login</a></p>' : '<p class="small text-center mt-3 mb-0"><a class="text-brand" href="seller/login.html">Want to sell on Brandstore?</a></p>') + '</div></div>';
    var f = document.getElementById('authForm'), ph = f.elements.phone; if (ph) ph.addEventListener('input', function () { ph.value = ph.value.replace(/\D/g, ''); });
    var pw = f.elements.password, bar = document.getElementById('pwBar');
    if (bar) pw.addEventListener('input', function () { var s = strength(pw.value); bar.style.width = (s * 25) + '%'; bar.style.background = ['#ef4d36', '#ef4d36', '#f5a623', '#03a685', '#03a685'][s]; });
    f.elements.email.focus();
  }
  /* Click handler (delegated): tab switch [data-mode] and the show/hide password eye [data-eye]. */
  root.addEventListener('click', function (e) {
    var m = e.target.closest('[data-mode]'); if (m) { mode = m.dataset.mode; history.replaceState(null, '', location.pathname + location.search + (mode === 'signup' ? '#signup' : '')); render(); return; }
    var eye = e.target.closest('[data-eye]'); if (eye) { var inp = eye.parentNode.querySelector('input'); inp.type = inp.type === 'password' ? 'text' : 'password'; eye.setAttribute('aria-label', inp.type === 'password' ? 'Show password' : 'Hide password'); return; }
  });
  /* Submit handler: validate -> register/login -> redirect (see FLOW in the header). */
  root.addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, btn = f.querySelector('[type=submit]'), err = document.getElementById('authErr'), v = function (n) { return f.elements[n] ? f.elements[n].value.trim() : ''; };
    err.textContent = ''; var errs = {};
    if (!BS.auth.validEmail(v('email'))) errs.email = 'Enter a valid email address';
    if (!f.elements.password.value) errs.password = 'Enter your password';
    if (mode === 'signup') {
      if (v('name').length < 2) errs.name = 'Enter your full name';
      if (isSeller && v('store').length < 2) errs.store = 'Enter your store name';
      if (f.elements.confirm.value !== f.elements.password.value) errs.confirm = 'Passwords do not match';
      if (!f.elements.confirm.value) errs.confirm = 'Re-enter your password to confirm it';
      if (!BS.auth.strong(f.elements.password.value)) errs.password = 'Use 8+ characters with at least one letter and one number';
      if ((v('phone') || isSeller) && !/^[6-9]\d{9}$/.test(v('phone'))) errs.phone = 'Enter a valid 10-digit mobile number';
      if (isSeller && v('city').length < 2) errs.city = 'Enter your city';
      if (isSeller && v('gstin') && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(v('gstin').toUpperCase())) errs.gstin = 'Enter a valid 15-character GSTIN or leave it blank';
    }
    BSUI.fieldError(f, errs); if (Object.keys(errs).length) return;
    BSUI.loading(btn, true, mode === 'login' ? 'Logging in...' : 'Creating account...');
    var p = mode === 'login' ? BS.auth.login(role, v('email'), f.elements.password.value, f.elements.remember ? f.elements.remember.checked : true)
      : BS.auth.register(role, { name: v('name'), email: v('email'), phone: v('phone'), password: f.elements.password.value, store: v('store'), city: v('city'), gstin: v('gstin') });
    p.then(function () { location.href = safeNext(); }).catch(function (x) { BSUI.loading(btn, false); err.textContent = x.message; });
  });
  render();
})();
