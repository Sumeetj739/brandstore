/* ============================================================
 * config.js - YOUR BUSINESS DETAILS (the only file a shop owner must edit)
 * LOADED BY : every page, before ui.js
 * USED BY   : contact.js (Customer care box), ui.js (footer social icons), store.js (delivery estimate)
 * Empty values are simply not shown on the site.
 * ============================================================ */
(function (w) {
  'use strict';
  w.BSConfig = {
    name: 'Brandstore',
    phone: '',            // e.g. '+91 98xxxxxxxx'
    email: '',            // e.g. 'support@yourdomain.com'
    address: '',          // registered / return address
    hours: '',            // e.g. 'Mon - Sat, 10 AM - 7 PM IST'
    deliveryDays: '3-7',  // shown as the delivery estimate
    social: { facebook: '', instagram: '', twitter: '', youtube: '' }
  };
})(window);
