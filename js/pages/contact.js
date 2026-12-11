/* ============================================================
 * contact.js - "Contact us" page: shows business details + handles the message form
 * ------------------------------------------------------------
 * LOADED BY : contact.html
 * NEEDS     : BSConfig (config.js), BS.util.esc, BS.auth.validEmail, BS.message (store.js), BSUI.fieldError (ui.js)
 * DATA      : reads phone/email/address/hours from BSConfig (js/config.js - you edit that file).
 *             writes each submitted message with BS.message() into localStorage key bs:messages.
 *             (Nothing is emailed: with no server, messages stay in this browser only.)
 * FLOW      : 1. page loads -> fill #careBox from BSConfig (empty values are skipped)
 *             2. user fills #contactForm and clicks Send
 *             3. submit handler checks every field -> BSUI.fieldError() shows red messages and we stop
 *             4. valid -> BS.message() saves it, the form hides and the thank-you box #cOk shows
 * ============================================================ */
(function () {
  'use strict';
  // c = the business details object from js/config.js (empty object if config.js is missing)
  var box = document.getElementById('careBox'), c = w_cfg();
  function w_cfg() { return window.BSConfig || {}; }
  // Build the "Customer care" card. Each line is added ONLY if that value is filled in config.js.
  // e() = esc(): makes the text safe to put inside HTML.
  if (box) {
    var e = BS.util.esc, h = '<h2 class="h6 fw-bold">Customer care</h2>';
    if (c.phone) h += '<p class="mb-1">Phone: <a class="text-brand fw-600" href="tel:' + e(c.phone.replace(/[^+\d]/g, '')) + '">' + e(c.phone) + '</a></p>';
    if (c.email) h += '<p class="mb-1">Email: <a class="text-brand fw-600" href="mailto:' + e(c.email) + '">' + e(c.email) + '</a></p>';
    if (c.hours) h += '<p class="mb-3">Hours: ' + e(c.hours) + '</p>';
    if (c.address) h += '<h2 class="h6 fw-bold">Address</h2><p class="mb-0">' + e(c.address).replace(/\n/g, '<br>') + '</p>';
    if (!c.phone && !c.email && !c.address) h += '<p class="mb-0">Send us a message using the form and we will get back to you.</p>';
    box.innerHTML = h;
  }
  var f = document.getElementById('contactForm'); if (!f) return; // not on this page? stop quietly
  f.addEventListener('submit', function (e) {
    e.preventDefault(); // stop the browser's normal form submit (it would reload the page)
    var er = {};      // er collects error messages: { fieldName: 'message' }
    if (f.name.value.trim().length < 2) er.name = 'Please enter your name';
    if (!BS.auth.validEmail(f.email.value.trim())) er.email = 'Please enter a valid email';
    if (!f.topic.value) er.topic = 'Please choose a topic';
    if (f.message.value.trim().length < 15) er.message = 'Please write at least 15 characters';
    BSUI.fieldError(f, er); if (Object.keys(er).length) return; // shows errors under the fields; stop if any
    BS.message({ name: f.name.value.trim(), email: f.email.value.trim(), topic: f.topic.value, message: f.message.value.trim() });
    f.reset(); document.getElementById('cOk').hidden = false; f.hidden = true;
  });
})();
