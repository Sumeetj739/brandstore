/* ============================================================
 * forms.js - shared "delivery address" form, used on two pages
 * ------------------------------------------------------------
 * LOADED BY : checkout.html and account.html (listed BEFORE their page script, see build.py)
 * NEEDS     : BS.util.esc (store.js) and BSData.STATES (data.js)
 * DATA      : holds no data. It only builds HTML and reads values back from a <form>.
 *             Saving is done by the calling page with BS.addrs.* (store.js, key bs:addrs).
 * FLOW      : 1. page calls BSForms.addressForm(existingAddressOrNothing) -> HTML string
 *             2. page puts that string into the DOM and listens for the form's submit
 *             3. on submit the page calls BSForms.readAddress(form) -> plain object
 *             4. page validates it and saves it with BS.addrs.save(...)
 *             5. addressCard() draws a saved address in lists (radio button on checkout)
 * Exposes one global: window.BSForms (see the last line).
 * ============================================================ */
(function (w) {
  'use strict';
  var esc = BS.util.esc; // esc() turns < > & " into safe text so user input can never run as HTML (XSS)
  // f() = tiny helper that builds ONE labelled text input. col = Bootstrap grid width class.
  function f(name, label, val, attrs, col) {
    return '<div class="' + (col || 'col-md-6') + '"><label class="form-label" for="af-' + name + '">' + label + '</label><input class="form-control" id="af-' + name + '" name="' + name + '" value="' + esc(val || '') + '" ' + (attrs || '') + '><div class="invalid-feedback"></div></div>';
  }
  // Returns the HTML of the whole form. Pass an address object to edit it, nothing for a blank form.
  // The hidden input named "id" carries the address id when editing (empty = new address).
  function addressForm(a) {
    a = a || {};
    return '<form id="addrForm" class="row g-3" novalidate><input type="hidden" name="id" value="' + esc(a.id || '') + '">' +
      f('name', 'Full name', a.name, 'autocomplete="name" maxlength="60"') +
      f('phone', 'Mobile number', a.phone, 'inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="10-digit mobile number"') +
      f('pin', 'PIN code', a.pin, 'inputmode="numeric" maxlength="6" autocomplete="postal-code"', 'col-md-4') +
      f('city', 'City / District', a.city, 'autocomplete="address-level2" maxlength="40"', 'col-md-4') +
      '<div class="col-md-4"><label class="form-label" for="af-state">State</label><select class="form-select" id="af-state" name="state" autocomplete="address-level1"><option value="">Select state</option>' + BSData.STATES.map(function (s) { return '<option' + (a.state === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select><div class="invalid-feedback"></div></div>' +
      f('line1', 'Address (house no., building, street, area)', a.line1, 'autocomplete="address-line1" maxlength="120"', 'col-12') +
      f('landmark', 'Landmark (optional)', a.landmark, 'maxlength="60"', 'col-md-6') +
      '<div class="col-md-6"><span class="form-label d-block">Address type</span><div class="d-flex gap-3 pt-1"><label class="form-check"><input class="form-check-input" type="radio" name="type" value="Home"' + (a.type !== 'Work' ? ' checked' : '') + '> <span class="form-check-label">Home</span></label><label class="form-check"><input class="form-check-input" type="radio" name="type" value="Work"' + (a.type === 'Work' ? ' checked' : '') + '> <span class="form-check-label">Work</span></label></div></div>' +
      '<div class="col-12"><label class="form-check"><input class="form-check-input" type="checkbox" name="isDefault"' + (a.isDefault ? ' checked' : '') + '> <span class="form-check-label">Make this my default address</span></label></div>' +
      '<div class="col-12 d-flex gap-2"><button type="submit" class="btn btn-brand">Save address</button><button type="button" class="btn btn-outline-dark" data-cancel>Cancel</button></div></form>';
  }
  // Reads every field of the submitted form into a plain object. Everything is trim()med.
  // id is undefined for a new address, so the store knows to create one instead of updating.
  function readAddress(form) {
    var g = function (n) { return (form.elements[n].value || '').trim(); };
    return { id: g('id') || undefined, name: g('name'), phone: g('phone'), pin: g('pin'), city: g('city'), state: g('state'), line1: g('line1'), landmark: g('landmark'),
      type: (form.querySelector('input[name=type]:checked') || {}).value || 'Home', isDefault: form.elements.isDefault.checked };
  }
  // Draws one saved address as a clickable card.
  // opts.radio = show a radio button (checkout), opts.selected = highlight it,
  // opts.actions = show Edit/Remove buttons (the page listens for data-edit / data-del clicks).
  function addressCard(a, opts) {
    opts = opts || {};
    return '<label class="addr ' + (opts.selected ? 'on' : '') + '" data-id="' + esc(a.id) + '">' + (opts.radio ? '<input type="radio" name="addr" value="' + esc(a.id) + '"' + (opts.selected ? ' checked' : '') + '>' : '') +
      '<div class="flex-grow-1"><div class="addr-t">' + esc(a.name) + ' <span class="tag-pill">' + esc(a.type || 'Home') + '</span>' + (a.isDefault ? ' <span class="tag-pill">Default</span>' : '') + '</div>' +
      '<p>' + esc(a.line1) + (a.landmark ? ', ' + esc(a.landmark) : '') + '</p><p>' + esc(a.city) + ', ' + esc(a.state) + ' - ' + esc(a.pin) + '</p><p>Mobile: <b>' + esc(a.phone) + '</b></p>' +
      (opts.actions ? '<div class="addr-acts"><button type="button" data-edit="' + esc(a.id) + '">Edit</button><button type="button" data-del="' + esc(a.id) + '">Remove</button></div>' : '') + '</div></label>';
  }
  // Optional helper: keeps only digits 0-9 while the user types (phone, PIN code).
  function digits(form, names) { names.forEach(function (n) { var el = form.elements[n]; if (el) el.addEventListener('input', function () { el.value = el.value.replace(/\D/g, ''); }); }); }
  // Make the helpers public: pages call them as BSForms.addressForm(...), etc.
  w.BSForms = { addressForm: addressForm, readAddress: readAddress, addressCard: addressCard, digits: digits };
})(window);
