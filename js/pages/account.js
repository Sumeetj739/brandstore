/* ============================================================
 * account.js - MY ACCOUNT: profile, saved addresses, change password
 * ------------------------------------------------------------
 * LOADED BY : account.html
 * NEEDS     : BS.auth, BS.addrs, BSForms, BSUI
 * DATA      : profile -> BS.auth.update(); addresses -> BS.addrs (bs:addrs); password -> BS.auth.changePassword() (needs the current password)
 * FLOW
 *   1. Guard: only logged-in shoppers (BS.auth.require('user')).
 *   2. The active tab comes from the URL hash (#profile, #addresses, #password) so links can open a tab.
 *   3. render() = nav() (tab buttons) + panel() (the chosen tab's form). Forms are validated, then saved, then render() again.
 * ============================================================ */
(function () {
  'use strict';
  var U = BS.util, esc = U.esc, I = BSUI.icon, root = document.getElementById('accRoot');
  var user = BS.auth.require('user'); if (!user) return;
  /* tab/editing/adding: the small 'state' of this page. Changing state + calling render() is how the UI updates. */
  var tab = (location.hash || '#profile').slice(1), editing = null, adding = false;
  if (['profile', 'addresses', 'password'].indexOf(tab) < 0) tab = 'profile';

  /* nav(): the tab buttons. */
  function nav() {
    var items = [['profile', 'user', 'Profile'], ['addresses', 'pin', 'Addresses'], ['password', 'lock', 'Change password']];
    return '<nav class="acc-nav" aria-label="Account">' + items.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + I(t[1]) + ' ' + t[2] + '</button>'; }).join('') + '<a href="orders.html">' + I('box') + ' My orders</a><a href="wishlist.html">' + I('heart') + ' Wishlist</a><button type="button" data-logout>' + I('logout') + ' Logout</button></nav>';
  }
  /* panel(): HTML of the selected tab. The change-password tab has Current / New / Confirm new password. */
  function panel() {
    user = BS.auth.current();
    if (tab === 'profile') return '<div class="card-b"><div class="cb-h">Profile details</div><div class="cb-p"><form id="profForm" class="row g-3" novalidate><div class="col-md-6"><label class="form-label" for="pn">Full name</label><input class="form-control" id="pn" name="name" value="' + esc(user.name) + '" maxlength="60"><div class="invalid-feedback"></div></div><div class="col-md-6"><label class="form-label" for="pm">Mobile</label><input class="form-control" id="pm" name="phone" value="' + esc(user.phone || '') + '" inputmode="numeric" maxlength="10"><div class="invalid-feedback"></div></div><div class="col-12"><label class="form-label" for="pe">Email</label><input class="form-control" id="pe" value="' + esc(user.email) + '" disabled></div><div class="col-12"><button class="btn btn-brand" type="submit">Save changes</button></div></form></div></div>';
    if (tab === 'addresses') {
      var list = BS.addrs.list(user.id);
      if (adding || editing) return '<div class="card-b"><div class="cb-h">' + (editing ? 'Edit address' : 'Add new address') + '</div><div class="cb-p">' + BSForms.addressForm(editing ? list.filter(function (a) { return a.id === editing; })[0] : { name: user.name, phone: user.phone }) + '</div></div>';
      return '<div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h6 fw-bold mb-0">Saved addresses</h2><button class="btn btn-outline-brand btn-sm" type="button" id="addNew">' + I('plus') + ' Add new</button></div>' + (list.length ? '<div class="d-grid gap-3">' + list.map(function (a) { return BSForms.addressCard(a, { actions: true }); }).join('') + '</div>' : BSUI.empty('pin', 'No saved addresses', 'Add an address for faster checkout.'));
    }
    return '<div class="card-b"><div class="cb-h">Change password</div><div class="cb-p"><form id="pwForm" class="row g-3" novalidate style="max-width:420px"><div class="col-12"><label class="form-label" for="op">Current password</label><input class="form-control" type="password" id="op" name="op" autocomplete="current-password"><div class="invalid-feedback"></div></div><div class="col-12"><label class="form-label" for="np">New password</label><input class="form-control" type="password" id="np" name="np" autocomplete="new-password"><div class="invalid-feedback"></div></div><div class="col-12"><label class="form-label" for="cp">Confirm new password</label><input class="form-control" type="password" id="cp" name="cp" autocomplete="new-password"><div class="invalid-feedback"></div></div><div class="col-12"><button class="btn btn-brand" type="submit">Update password</button></div></form></div></div>';
  }
  /* render(): draws nav + panel, and keeps the mobile-number box digits-only. */
  function render() {
    root.innerHTML = '<div class="acc-grid">' + nav() + '<div>' + panel() + '</div></div>';
    var af = document.getElementById('addrForm'); if (af) BSForms.digits(af, ['phone', 'pin']);
    var pm = document.getElementById('pm'); if (pm) pm.addEventListener('input', function () { pm.value = pm.value.replace(/\D/g, ''); });
  }
  /* Click handler: tab switching, logout, address edit/delete/add buttons. */
  root.addEventListener('click', function (e) {
    var t = e.target, el;
    if ((el = t.closest('[data-tab]'))) { tab = el.dataset.tab; adding = false; editing = null; history.replaceState(null, '', '#' + tab); render(); return; }
    if (t.closest('#addNew')) { adding = true; render(); return; }
    if (t.closest('[data-cancel]')) { adding = false; editing = null; render(); return; }
    if ((el = t.closest('[data-edit]'))) { e.preventDefault(); editing = el.dataset.edit; render(); return; }
    if ((el = t.closest('[data-del]'))) { e.preventDefault(); var id = el.dataset.del; BSUI.confirm('Remove address?', 'This address will be deleted.', 'Remove').then(function (ok) { if (ok) { BS.addrs.remove(user.id, id); render(); } }); }
  });
  /* Submit handler: one branch per form id (profForm, addrForm, pwForm). Always validate before saving. */
  root.addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, fid = f.getAttribute('id');
    if (fid === 'profForm') {
      var er = {}; if (f.name.value.trim().length < 2) er.name = 'Enter your full name'; if (f.phone.value && !/^[6-9]\d{9}$/.test(f.phone.value)) er.phone = 'Enter a valid 10-digit mobile number';
      BSUI.fieldError(f, er); if (Object.keys(er).length) return; BS.auth.update({ name: f.name.value, phone: f.phone.value }); BSUI.toast('Profile updated'); render();
    } else if (fid === 'addrForm') {
      var a = BSForms.readAddress(f), ae = BS.addrs.validate(a); if (Object.keys(ae).length) { BSUI.fieldError(f, ae); return; }
      BS.addrs.save(user.id, a); adding = false; editing = null; BSUI.toast('Address saved'); render();
    } else if (fid === 'pwForm') {
      var pe = {}; if (!f.op.value) pe.op = 'Enter your current password'; if (!BS.auth.strong(f.np.value)) pe.np = 'Use 8+ characters with a letter and a number'; if (f.np.value !== f.cp.value) pe.cp = 'Passwords do not match';
      BSUI.fieldError(f, pe); if (Object.keys(pe).length) return;
      BS.auth.changePassword(f.op.value, f.np.value).then(function () { BSUI.toast('Password updated'); f.reset(); }).catch(function (x) { BSUI.fieldError(f, { op: x.message }); });
    }
  });
  render();
})();
