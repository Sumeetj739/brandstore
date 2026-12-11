/*!
 * ============================================================
 * art.js - draws simple SVG pictures (T-shirt, shoe, bag...) with code
 * ------------------------------------------------------------
 * LOADED BY : every page (it is in the common script list in build.py)
 * NEEDS     : nothing (plain JavaScript, no other file)
 * DATA      : input = kind + colour + pattern; output = a "data:image/svg+xml" string you can
 *             put in <img src>. Results are cached in memory (Map) so the same picture is made once.
 * FLOW      : 1. caller runs BSArt.uri('tshirt', { color, pattern, seed, view })
 *             2. uri() builds a cache key and returns the cached picture if it has one
 *             3. otherwise render() (or watch() for watches) builds the SVG text:
 *                background gradient -> garment shape -> pattern -> shine -> outline -> details
 *             4. the SVG text is URL-encoded into a data: URI, cached, and returned
 * TODAY'S USE: product photos are NOT generated any more (a seller must upload real photos).
 *             This file is now only a fallback picture when an image fails to load
 *             (ui.js) and for old orders whose product was deleted (orders.js, order.js).
 * ============================================================
 *
 * Original description:
 * Brandstore product artwork generator.
 * Draws clean vector product shots (as SVG data-URIs) so every product has an
 * image that never breaks, loads instantly and works offline.
 * Usage: BSArt.uri('tshirt', { color:'#1f2f55', pattern:'stripes', view:0 })
 */
(function (w) {
  'use strict';

  var cache = new Map(); // key -> finished data URI, so each picture is only drawn once

  /* ---------- colour helpers ----------
     Colours are hex strings like '#1f2f55'. These helpers convert and blend them. */
  // '#1f2f55' -> [31, 47, 85]  (red, green, blue numbers 0-255)
  function rgb(h) {
    h = String(h || '#888').replace('#', '');
    if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  // [31, 47, 85] -> '#1f2f55'  (also clamps each number into 0-255)
  function hex(r) {
    return '#' + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }
  // Blend colour a towards colour b. t = 0 gives a, t = 1 gives b, 0.5 is halfway.
  function mix(a, b, t) {
    var A = rgb(a), B = rgb(b);
    return hex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
  }
  // Brightness 0 (black) to 1 (white). Used to pick a readable background for pale colours.
  function lum(h) { var c = rgb(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
  // dark() = mix with black, light() = mix with white. Used for shadows and highlights.
  function dark(h, t) { return mix(h, '#000000', t); }
  function light(h, t) { return mix(h, '#ffffff', t); }

  /* ---------- garment shapes (400 x 500 canvas) ----------
     Each entry: d = the outline as an SVG path, extra(colour) = SVG text for details (collar,
     buttons, seams). Optional flags: noClip (details may leave the outline), s = scale,
     cy = scale centre, y = move up/down, fill = fixed colour, noPattern = never draw a pattern. */
  var SHAPES = {
    tshirt: {
      d: 'M122 92 L170 70 Q200 104 230 70 L278 92 L350 160 L308 206 L274 178 L274 420 L126 420 L126 178 L92 206 L50 160 Z',
      extra: function (c) {
        return '<path d="M170 70 Q200 104 230 70 L226 78 Q200 114 174 78 Z" fill="' + dark(c, .22) + '"/>' +
          '<path d="M126 178 L148 104 M274 178 L252 104" stroke="' + dark(c, .18) + '" stroke-width="2" fill="none"/>' +
          '<path d="M126 404 H274" stroke="' + dark(c, .18) + '" stroke-width="2" stroke-dasharray="5 4"/>';
      }
    },
    polo: {
      d: 'M122 92 L170 70 Q200 96 230 70 L278 92 L350 160 L308 206 L274 178 L274 420 L126 420 L126 178 L92 206 L50 160 Z',
      extra: function (c) {
        return '<path d="M170 70 L200 112 L186 124 L158 88 Z M230 70 L200 112 L214 124 L242 88 Z" fill="' + light(c, .25) + '" stroke="' + dark(c, .2) + '" stroke-width="1.5"/>' +
          '<path d="M200 112 V190" stroke="' + dark(c, .25) + '" stroke-width="2"/>' +
          '<circle cx="200" cy="140" r="3.5" fill="' + dark(c, .35) + '"/><circle cx="200" cy="164" r="3.5" fill="' + dark(c, .35) + '"/>' +
          '<path d="M52 160 L92 206 M348 160 L308 206" stroke="' + dark(c, .3) + '" stroke-width="4"/>';
      }
    },
    shirt: {
      d: 'M130 82 L172 64 L200 96 L228 64 L270 82 L352 130 L372 360 L328 366 L304 210 L272 200 L272 440 L128 440 L128 200 L96 210 L72 366 L28 360 L48 130 Z',
      extra: function (c) {
        var s = '<path d="M172 64 L200 102 L184 124 L158 92 Z M228 64 L200 102 L216 124 L242 92 Z" fill="' + light(c, .3) + '" stroke="' + dark(c, .22) + '" stroke-width="1.5"/>' +
          '<path d="M200 102 V440" stroke="' + dark(c, .22) + '" stroke-width="2"/>' +
          '<rect x="222" y="176" width="36" height="40" rx="3" fill="none" stroke="' + dark(c, .22) + '" stroke-width="2"/>' +
          '<path d="M72 366 L28 360 M328 366 L372 360" stroke="' + dark(c, .28) + '" stroke-width="5"/>';
        for (var y = 140; y < 430; y += 42) s += '<circle cx="200" cy="' + y + '" r="3.5" fill="' + dark(c, .38) + '"/>';
        return s;
      }
    },
    jacket: {
      d: 'M126 80 L174 62 L200 90 L226 62 L274 80 L354 140 L366 384 L318 390 L300 228 L276 220 L276 424 L124 424 L124 220 L100 228 L82 390 L34 384 L46 140 Z',
      extra: function (c) {
        var s = '<path d="M174 62 L200 96 L224 62 L238 70 L200 120 L162 70 Z" fill="' + dark(c, .18) + '"/>' +
          '<path d="M200 120 V424" stroke="' + light(c, .5) + '" stroke-width="3" stroke-dasharray="3 3"/>' +
          '<path d="M124 404 H276" stroke="' + dark(c, .3) + '" stroke-width="22"/>' +
          '<path d="M82 390 L34 384 M318 390 L366 384" stroke="' + dark(c, .3) + '" stroke-width="12"/>' +
          '<path d="M140 270 H178 M222 270 H260" stroke="' + dark(c, .3) + '" stroke-width="3"/>';
        return s;
      }
    },
    dress: {
      d: 'M158 56 L176 56 Q200 100 224 56 L242 56 L258 178 Q300 310 346 458 Q200 484 54 458 Q100 310 142 178 Z',
      extra: function (c) {
        return '<path d="M144 178 L256 178 L252 198 L148 198 Z" fill="' + dark(c, .2) + '"/>' +
          '<path d="M176 56 Q200 100 224 56" fill="none" stroke="' + dark(c, .25) + '" stroke-width="2"/>' +
          '<path d="M200 198 L170 462 M200 198 L230 462 M200 198 L120 460 M200 198 L280 460" stroke="' + dark(c, .12) + '" stroke-width="2" fill="none"/>';
      }
    },
    frock: {
      d: 'M150 70 Q200 112 250 70 L282 98 L264 172 Q336 300 356 462 Q200 490 44 462 Q64 300 136 172 L118 98 Z',
      extra: function (c) {
        return '<path d="M136 172 L264 172 L262 192 L138 192 Z" fill="' + light(c, .35) + '"/>' +
          '<path d="M200 182 l-26 -20 l12 22 l-12 22 l26 -20 l26 20 l-12 -22 l12 -22 z" fill="' + dark(c, .25) + '"/>' +
          '<path d="M80 420 Q200 446 320 420" fill="none" stroke="' + light(c, .4) + '" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"/>';
      }
    },
    kurta: {
      d: 'M138 68 Q200 120 262 68 L336 126 L326 226 L278 200 L290 458 L214 458 L200 384 L186 458 L110 458 L122 200 L74 226 L64 126 Z',
      extra: function (c) {
        return '<path d="M200 106 V230" stroke="' + dark(c, .3) + '" stroke-width="3"/>' +
          '<path d="M178 96 Q200 134 222 96" fill="none" stroke="#d4af37" stroke-width="4"/>' +
          '<path d="M110 440 H290" stroke="#d4af37" stroke-width="8" stroke-opacity=".9"/>' +
          '<path d="M74 226 L122 200 M326 226 L278 200" stroke="#d4af37" stroke-width="5"/>' +
          '<circle cx="200" cy="150" r="3" fill="#d4af37"/><circle cx="200" cy="178" r="3" fill="#d4af37"/><circle cx="200" cy="206" r="3" fill="#d4af37"/>';
      }
    },
    jeans: {
      d: 'M112 60 L288 60 L302 162 L340 456 L254 456 L200 224 L146 456 L60 456 L98 162 Z',
      extra: function (c) {
        return '<path d="M112 60 H288 V86 H112 Z" fill="' + dark(c, .2) + '"/>' +
          '<path d="M200 86 V224" stroke="' + light(c, .45) + '" stroke-width="2" stroke-dasharray="4 3"/>' +
          '<path d="M118 92 Q136 140 170 118 M282 92 Q264 140 230 118" fill="none" stroke="' + light(c, .5) + '" stroke-width="2" stroke-dasharray="4 3"/>' +
          '<rect x="120" y="64" width="12" height="18" fill="' + light(c, .25) + '"/><rect x="262" y="64" width="12" height="18" fill="' + light(c, .25) + '"/>' +
          '<path d="M64 440 H146 M254 440 H336" stroke="' + light(c, .4) + '" stroke-width="2" stroke-dasharray="4 3"/>';
      }
    },
    trousers: {
      d: 'M118 60 L282 60 L296 162 L318 456 L240 456 L200 236 L160 456 L82 456 L104 162 Z',
      extra: function (c) {
        return '<path d="M118 60 H282 V82 H118 Z" fill="' + dark(c, .2) + '"/>' +
          '<path d="M200 82 V236 M132 190 L106 456 M268 190 L294 456" stroke="' + dark(c, .18) + '" stroke-width="2" fill="none"/>' +
          '<path d="M124 96 L156 118 M276 96 L244 118" stroke="' + dark(c, .3) + '" stroke-width="3"/>';
      }
    },
    saree: {
      d: 'M70 50 L330 50 L350 470 L50 470 Z',
      extra: function (c) {
        var g = '#d4af37';
        var s = '<path d="M50 440 H350 V470 H50 Z" fill="' + dark(c, .25) + '"/><path d="M50 432 H350 M50 448 H350" stroke="' + g + '" stroke-width="3"/>' +
          '<path d="M262 50 L282 470 L350 470 L330 50 Z" fill="' + dark(c, .28) + '" opacity=".85"/>' +
          '<path d="M262 50 L282 470" stroke="' + g + '" stroke-width="4"/>';
        for (var x = 90; x < 250; x += 26) s += '<path d="M' + x + ' 60 Q' + (x + 14) + ' 250 ' + (x - 6) + ' 440" stroke="' + dark(c, .14) + '" stroke-width="3" fill="none"/>';
        for (var y = 330; y < 430; y += 20) s += '<path d="M290 ' + y + ' l12 -10 l12 10 l-12 10 z" fill="' + g + '"/>';
        return s;
      }
    },
    sneaker: {
      d: 'M52 318 L52 262 Q56 226 96 218 L142 212 Q170 178 212 190 L250 224 Q334 236 356 286 L360 318 Z',
      extra: function (c) {
        var s = '<path d="M40 318 H366 V346 Q366 362 350 362 H56 Q40 362 40 346 Z" fill="#f5f5f2" stroke="#d6d6d0" stroke-width="2"/>' +
          '<path d="M40 330 H366" stroke="' + dark(c, .1) + '" stroke-width="3"/>' +
          '<path d="M52 300 Q90 280 118 300" fill="none" stroke="' + light(c, .55) + '" stroke-width="3"/>' +
          '<path d="M96 218 Q130 250 118 318" fill="none" stroke="' + dark(c, .25) + '" stroke-width="3"/>' +
          '<path d="M210 262 Q290 262 330 300" fill="none" stroke="' + light(c, .65) + '" stroke-width="10" stroke-linecap="round"/>';
        for (var i = 0; i < 4; i++) s += '<path d="M' + (160 + i * 22) + ' ' + (204 + i * 12) + ' l18 10" stroke="#fff" stroke-width="5" stroke-linecap="round"/>';
        return s;
      },
      noClip: true, s: 1.2, cy: 290, y: 20
    },
    heel: {
      d: 'M90 190 L124 188 Q150 240 214 252 Q300 262 354 304 Q364 320 346 326 L112 328 Q90 324 88 296 Z',
      extra: function (c) {
        return '<path d="M96 326 L128 328 L116 458 L103 458 Z" fill="#c9b37e" stroke="' + dark('#c9b37e', .3) + '" stroke-width="2"/>' +
          '<path d="M112 328 H346" stroke="' + dark(c, .45) + '" stroke-width="7" stroke-linecap="round"/>' +
          '<path d="M124 188 Q150 240 214 252" fill="none" stroke="' + light(c, .5) + '" stroke-width="3"/>' +
          '<path d="M230 262 Q300 276 340 310" fill="none" stroke="' + light(c, .55) + '" stroke-width="3" stroke-linecap="round" opacity=".8"/>';
      },
      noClip: true, s: 1.05, cy: 322
    },
    bag: {
      noClip: true,
      d: 'M78 196 H322 L344 442 Q344 458 328 458 H72 Q56 458 56 442 Z',
      extra: function (c) {
        return '<path d="M140 196 Q140 92 200 92 Q260 92 260 196" fill="none" stroke="' + dark(c, .35) + '" stroke-width="14" stroke-linecap="round"/>' +
          '<path d="M78 196 H322 L326 236 H74 Z" fill="' + dark(c, .12) + '"/>' +
          '<circle cx="200" cy="262" r="11" fill="#d4af37" stroke="' + dark('#d4af37', .3) + '" stroke-width="2"/>' +
          '<path d="M72 440 H328" stroke="' + dark(c, .22) + '" stroke-width="2" stroke-dasharray="6 5"/>';
      }
    },
    lipstick: {
      d: 'M160 296 H240 V458 H160 Z',
      fill: '#2b2b30',
      extra: function (c) {
        return '<path d="M160 280 H240 V300 H160 Z" fill="#d4af37"/>' +
          '<path d="M168 280 V206 L200 172 L232 206 V280 Z" fill="' + c + '"/>' +
          '<path d="M168 206 L200 172 L200 280 H168 Z" fill="#fff" opacity=".16"/>' +
          '<path d="M172 330 V440" stroke="#fff" stroke-opacity=".2" stroke-width="4"/>';
      },
      noPattern: true, noClip: true, s: 1.25, cy: 360, y: -14
    },
    perfume: {
      d: 'M120 206 H280 V442 Q280 458 264 458 H136 Q120 458 120 442 Z',
      extra: function (c) {
        return '<path d="M178 150 H222 V206 H178 Z" fill="#c9b37e"/>' +
          '<path d="M164 90 H236 V150 H164 Z" fill="#2b2b30"/>' +
          '<rect x="146" y="290" width="108" height="86" rx="4" fill="#fff" opacity=".92"/>' +
          '<path d="M162 316 H238 M162 336 H222 M162 354 H210" stroke="#777" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M134 222 V430" stroke="#fff" stroke-opacity=".35" stroke-width="6"/>';
      },
      noPattern: true, noClip: true, s: 1.2, cy: 300, y: -14
    },
    serum: {
      d: 'M142 232 H258 V442 Q258 458 242 458 H158 Q142 458 142 442 Z',
      extra: function (c) {
        return '<path d="M176 190 H224 V232 H176 Z" fill="#2b2b30"/>' +
          '<path d="M184 188 Q200 60 216 188 Z" fill="#3a3a40"/>' +
          '<rect x="156" y="300" width="88" height="80" rx="4" fill="#fff" opacity=".92"/>' +
          '<path d="M170 326 H230 M170 344 H214 M170 360 H222" stroke="#888" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M152 246 V440" stroke="#fff" stroke-opacity=".4" stroke-width="6"/>';
      },
      noPattern: true, noClip: true, s: 1.2, cy: 300, y: -14
    },
    bedsheet: {
      d: 'M46 110 H354 L372 430 H28 Z',
      extra: function (c) {
        return '<path d="M46 110 H354 L358 182 H42 Z" fill="' + light(c, .35) + '"/>' +
          '<rect x="70" y="64" width="110" height="64" rx="16" fill="' + light(c, .55) + '" stroke="' + dark(c, .12) + '" stroke-width="2"/>' +
          '<rect x="220" y="64" width="110" height="64" rx="16" fill="' + light(c, .55) + '" stroke="' + dark(c, .12) + '" stroke-width="2"/>' +
          '<path d="M42 182 H358" stroke="' + dark(c, .12) + '" stroke-width="2"/>';
      },
      y: 14
    },
    cushion: {
      d: 'M70 110 Q200 82 330 110 Q352 220 330 350 Q200 380 70 350 Q48 220 70 110 Z',
      extra: function (c) {
        return '<circle cx="200" cy="230" r="9" fill="' + dark(c, .3) + '"/>' +
          '<path d="M200 230 L76 112 M200 230 L324 112 M200 230 L76 348 M200 230 L324 348" stroke="' + dark(c, .14) + '" stroke-width="2.5" fill="none"/>';
      }
    }
  };

  /* ---------- patterns ----------
     Returns an SVG <pattern> (stripes, checks, dots...) that render() lays over the garment.
     id must be unique per picture so two pictures on one page do not clash. */
  function pattern(id, kind, c, seed) {
    var d = dark(c, .16), l = light(c, .35), s = '';
    switch (kind) {
      case 'stripes':
        s = '<pattern id="' + id + '" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="none"/><rect width="7" height="18" fill="' + l + '" opacity=".7"/></pattern>'; break;
      case 'hstripes':
        s = '<pattern id="' + id + '" width="20" height="20" patternUnits="userSpaceOnUse"><rect y="0" width="20" height="8" fill="' + l + '" opacity=".75"/></pattern>'; break;
      case 'checks':
        s = '<pattern id="' + id + '" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="none"/><path d="M0 17 H34 M17 0 V34" stroke="' + l + '" stroke-width="8" opacity=".55"/><path d="M0 4 H34 M4 0 V34" stroke="' + d + '" stroke-width="2" opacity=".6"/></pattern>'; break;
      case 'dots':
        s = '<pattern id="' + id + '" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="3.2" fill="' + l + '"/><circle cx="21" cy="21" r="3.2" fill="' + l + '"/></pattern>'; break;
      case 'floral':
        s = '<pattern id="' + id + '" width="60" height="60" patternUnits="userSpaceOnUse"><g fill="' + l + '" opacity=".85"><circle cx="15" cy="15" r="5"/><circle cx="9" cy="10" r="4"/><circle cx="21" cy="10" r="4"/><circle cx="9" cy="20" r="4"/><circle cx="21" cy="20" r="4"/><circle cx="45" cy="44" r="5"/><circle cx="39" cy="39" r="4"/><circle cx="51" cy="39" r="4"/><circle cx="39" cy="49" r="4"/><circle cx="51" cy="49" r="4"/></g><g fill="' + d + '" opacity=".55"><circle cx="15" cy="15" r="2.4"/><circle cx="45" cy="44" r="2.4"/><path d="M45 8 q8 6 0 14 q-8 -8 0 -14 M12 40 q8 6 0 14 q-8 -8 0 -14"/></g></pattern>'; break;
      case 'print':
        s = '<pattern id="' + id + '" width="70" height="70" patternUnits="userSpaceOnUse" patternTransform="rotate(' + (seed % 40) + ')"><path d="M0 35 L35 0 L70 35 L35 70 Z" fill="none" stroke="' + l + '" stroke-width="5" opacity=".7"/><circle cx="35" cy="35" r="7" fill="' + d + '" opacity=".5"/></pattern>'; break;
      case 'ikat':
        s = '<pattern id="' + id + '" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M0 24 L12 12 L24 24 L12 36Z M24 24 L36 12 L48 24 L36 36Z" fill="' + l + '" opacity=".7"/><path d="M0 0 H48 M0 48 H48" stroke="' + d + '" stroke-width="3" opacity=".5"/></pattern>'; break;
    }
    return s;
  }

  /* ---------- background ----------
     Picks two gradient colours. view 0-3 are different 'photos' of the same product
     (front, zoomed, tilted, detail) - each view uses a slightly different background. */
  function bgColors(c, view, seed) {
    var L = lum(c);
    var base = L > .72 ? ['#e3e8f0', '#cfd8e6'] : [light(c, .86), light(c, .72)];
    if (L > .72 && seed % 2) base = ['#f1e6dc', '#e5d3c3'];
    if (view === 1) base = [base[1], base[0]];
    if (view === 2) base = ['#f2f2f0', '#e2e2de'];
    if (view === 3) base = [mix(base[0], '#ffd9a8', .35), mix(base[1], '#ffd9a8', .2)];
    return base;
  }

  /* ---------- render ----------
     Builds the whole SVG text for one product picture.
     kind = key of SHAPES, o = { color, pattern, seed, view }. seed makes pictures differ slightly. */
  function render(kind, o) {
    o = o || {};
    var shape = SHAPES[kind] || SHAPES.tshirt;
    var c = o.color || '#3b78c4';
    var seed = o.seed || 0;
    var view = o.view || 0;
    var id = 'a' + Math.abs(hash(kind + c + (o.pattern || '') + seed + view)).toString(36);
    var bg = bgColors(c, view, seed);
    var pat = (!shape.noPattern && o.pattern && o.pattern !== 'solid') ? pattern(id + 'p', o.pattern, c, seed) : '';
    var fill = shape.fill || ('url(#' + id + 'g)');
    var ty = shape.y || 0;
    var sc = shape.s || 1, cy = shape.cy || 250;
    // tf = the transform (move/scale/rotate) of the garment. Views 1-3 zoom, tilt or shrink it.
    var tf = 'translate(0,' + ty + ') translate(200,' + cy + ') scale(' + sc + ') translate(-200,' + (-cy) + ')';
    if (view === 1) tf = 'translate(200,260) scale(1.34) translate(-200,-250) translate(0,' + (ty - 10) + ')';
    if (view === 2) tf = 'translate(200,250) rotate(-7) scale(.92) translate(-200,-250) translate(0,' + ty + ')';
    if (view === 3) tf = 'translate(200,250) scale(.8) translate(-200,-250) translate(-30,' + (ty - 10) + ')';

    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice">' +
      '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + bg[0] + '"/><stop offset="1" stop-color="' + bg[1] + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + light(c, .08) + '"/><stop offset=".5" stop-color="' + c + '"/><stop offset="1" stop-color="' + dark(c, .14) + '"/></linearGradient>' +
      '<linearGradient id="' + id + 's" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><path d="' + shape.d + '"/></clipPath>' + pat +
      '</defs>' +
      '<rect width="400" height="500" fill="url(#' + id + 'b)"/>' +
      '<ellipse cx="200" cy="' + (472 + ty / 2) + '" rx="' + (kind === 'bedsheet' || kind === 'cushion' ? 0 : 118) + '" ry="9" fill="#000" opacity=".12"/>' +
      '<g transform="' + tf + '">' +
      '<path d="' + shape.d + '" fill="' + fill + '"/>' +
      (pat ? '<rect x="0" y="0" width="400" height="500" fill="url(#' + id + 'p)" clip-path="url(#' + id + 'c)"/>' : '') +
      '<path d="' + shape.d + '" fill="url(#' + id + 's)"/>' +
      '<path d="' + shape.d + '" fill="none" stroke="' + dark(c, .28) + '" stroke-width="2" stroke-linejoin="round"/>' +
      (shape.noClip ? '<g>' : '<g clip-path="url(#' + id + 'c)">') + shape.extra(c) + '</g>' +
      '</g>' +
      (view === 3 ? '<circle cx="318" cy="392" r="48" fill="url(#' + id + 'g)" stroke="#fff" stroke-width="6"/>' + (pat ? '<circle cx="318" cy="392" r="48" fill="url(#' + id + 'p)"/>' : '') + '<circle cx="318" cy="392" r="48" fill="none" stroke="#fff" stroke-width="6"/>' : '') +
      '</svg>';
    return svg;
  }

  /* ---------- watches get their own renderer ----------
     A watch is round with a strap, so it does not fit the SHAPES table. */
  function watch(o) {
    var c = o.color || '#1f2328', view = o.view || 0, seed = o.seed || 0;
    var metal = seed % 2 ? '#c9b37e' : '#c8ccd2';
    var dial = seed % 3 === 0 ? '#14161a' : (seed % 3 === 1 ? '#f4f1ea' : mix(c, '#000', .25));
    var hand = lum(dial) > .5 ? '#222' : '#f2f2f2';
    var bg = bgColors(c, view, seed);
    var id = 'w' + Math.abs(hash('w' + c + seed + view)).toString(36);
    var marks = '';
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI / 6, r1 = i % 3 ? 74 : 68, r2 = 80;
      marks += '<line x1="' + (200 + Math.sin(a) * r1) + '" y1="' + (250 - Math.cos(a) * r1) + '" x2="' + (200 + Math.sin(a) * r2) + '" y2="' + (250 - Math.cos(a) * r2) + '" stroke="' + hand + '" stroke-width="' + (i % 3 ? 2 : 4) + '"/>';
    }
    var scale = view === 1 ? 1.25 : view === 3 ? .85 : 1;
    var rot = view === 2 ? -10 : 0;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + id + 'b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + bg[0] + '"/><stop offset="1" stop-color="' + bg[1] + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + light(metal, .4) + '"/><stop offset="1" stop-color="' + dark(metal, .2) + '"/></linearGradient></defs>' +
      '<rect width="400" height="500" fill="url(#' + id + 'b)"/>' +
      '<g transform="translate(200,250) rotate(' + rot + ') scale(' + scale + ') translate(-200,-250)">' +
      '<path d="M160 10 H240 L252 150 H148 Z" fill="' + c + '"/><path d="M148 350 H252 L240 490 H160 Z" fill="' + dark(c, .12) + '"/>' +
      '<g stroke="' + dark(c, .3) + '" stroke-width="2" opacity=".6"><path d="M170 50 H230 M170 90 H230 M170 130 H230 M170 370 H230 M170 410 H230"/></g>' +
      '<rect x="296" y="238" width="16" height="24" rx="4" fill="url(#' + id + 'm)"/>' +
      '<circle cx="200" cy="250" r="108" fill="url(#' + id + 'm)"/><circle cx="200" cy="250" r="94" fill="' + dark(metal, .25) + '"/><circle cx="200" cy="250" r="88" fill="' + dial + '"/>' + marks +
      '<line x1="200" y1="250" x2="200" y2="190" stroke="' + hand + '" stroke-width="5" stroke-linecap="round"/><line x1="200" y1="250" x2="244" y2="268" stroke="' + hand + '" stroke-width="4" stroke-linecap="round"/><line x1="200" y1="250" x2="178" y2="292" stroke="#e24c3b" stroke-width="2"/>' +
      '<circle cx="200" cy="250" r="6" fill="' + hand + '"/><path d="M130 190 Q160 150 215 168" stroke="#fff" stroke-opacity=".25" stroke-width="10" fill="none" stroke-linecap="round"/></g></svg>';
  }

  // Turns any text into a number. Used to build short unique ids for the SVG gradients.
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h << 5) - h + s.charCodeAt(i); h |= 0; } return h; }

  // THE PUBLIC FUNCTION. Returns a data URI for <img src="...">. Same inputs = same cached result.
  function uri(kind, o) {
    o = o || {};
    var key = kind + '|' + (o.color || '') + '|' + (o.pattern || '') + '|' + (o.seed || 0) + '|' + (o.view || 0);
    if (cache.has(key)) return cache.get(key);
    var svg = kind === 'watch' ? watch(o) : render(kind, o);
    var u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    cache.set(key, u);
    return u;
  }

  // Public API: BSArt.uri(...) to draw, BSArt.kinds = list of drawable kinds.
  w.BSArt = { uri: uri, kinds: Object.keys(SHAPES).concat(['watch']) };
})(window);
