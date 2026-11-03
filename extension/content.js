/**
 * Smart Outfit extension — runs on every web page, quietly.
 *
 * 1. Looks for a product on the page, the same way the Smart Outfit server
 *    reads a pasted link: schema.org Product in JSON-LD, else Open Graph /
 *    product meta tags. Nothing is sent anywhere while it looks.
 * 2. On a product page it shows a floating "Try on with Smart Outfit" button
 *    (bottom corner — it works on any shop without knowing its layout).
 * 3. Clicking it opens Smart Outfit with the product (try link).
 * Shops that change page without reloading (single-page apps) are re-checked
 * when the address changes. Pages that already have the shop's own Smart
 * Outfit button are left alone.
 */
(function () {
    'use strict';
    if (window.top !== window) return;   // not inside frames / ads
  
    var asArray = function (v) { return Array.isArray(v) ? v : v == null ? [] : [v]; };
    var text = function (v) { return typeof v === 'string' ? v.trim() : v && typeof v.name === 'string' ? v.name.trim() : ''; };
    var absolute = function (v) { try { return v ? new URL(v, location.href).href : ''; } catch (e) { return ''; } };
  
    function jsonLdProduct() {
      var found = null;
      function walk(node, depth) {
        if (found || !node || typeof node !== 'object' || depth > 6) return;
        if (Array.isArray(node)) { node.forEach(function (n) { walk(n, depth + 1); }); return; }
        var types = asArray(node['@type']).map(String);
        if (types.indexOf('Product') >= 0 || types.indexOf('ProductGroup') >= 0) { found = node; return; }
        ['@graph', 'mainEntity', 'itemListElement', 'item'].forEach(function (k) { walk(node[k], depth + 1); });
      }
      document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
        try { walk(JSON.parse(s.textContent), 0); } catch (e) { /* broken block */ }
      });
      return found;
    }
  
    function meta(key) {
      var el = document.querySelector('meta[property="' + key + '"], meta[name="' + key + '"], meta[itemprop="' + key + '"]');
      return el ? (el.getAttribute('content') || '').trim() : '';
    }
  
    /** The product on this page, or null. */
    function findProduct() {
      var p = jsonLdProduct();
      if (p) {
        var img = asArray(p.image)[0];
        var offer = asArray(p.offers)[0] || {};
        return {
          url: location.href,
          name: text(p.name),
          image: absolute(typeof img === 'string' ? img : img && (img.url || img.contentUrl)),
          brand: text(asArray(p.brand)[0]) || meta('og:site_name'),
          price: String(offer.price || offer.lowPrice || ''),
          currency: String(offer.priceCurrency || ''),
          category: ''
        };
      }
      var isProduct = /product/i.test(meta('og:type')) || meta('product:price:amount') || meta('og:price:amount');
      if (!isProduct) return null;
      return {
        url: location.href,
        name: meta('og:title'),
        image: absolute(meta('og:image')),
        brand: meta('og:site_name') || meta('product:brand'),
        price: meta('product:price:amount') || meta('og:price:amount'),
        currency: meta('product:price:currency') || meta('og:price:currency'),
        category: ''
      };
    }
  
    /* ------------------------------------------------ the floating button */
    var host = null;
    var dismissed = {};   // pages where the shopper closed the button
  
    function removeButton() { if (host) { host.remove(); host = null; } }
  
    function showButton() {
      if (host || dismissed[location.href]) return;
      var ar = (document.documentElement.lang || '').slice(0, 2) === 'ar';
      host = document.createElement('smart-outfit-try-on');
      var root = host.attachShadow({ mode: 'closed' });   // the shop's CSS cannot touch it
      root.innerHTML =
        '<style>' +
        ':host{all:initial;position:fixed;z-index:2147483647;bottom:22px;' + (ar ? 'left' : 'right') + ':22px}' +
        '.wrap{display:flex;align-items:center;gap:6px;font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;direction:' + (ar ? 'rtl' : 'ltr') + '}' +
        'button{all:unset;cursor:pointer}' +
        '.try{display:inline-flex;align-items:center;gap:8px;padding:12px 18px;border-radius:999px;background:#7d5411;color:#fffaf2;box-shadow:0 6px 22px rgba(0,0,0,.22)}' +
        '.try:hover,.try:focus-visible{background:#5f3f0c}' +
        '.x{width:26px;height:26px;border-radius:50%;background:#fffaf2;color:#7d5411;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.18);font-size:16px}' +
        'svg{width:18px;height:18px}' +
        '</style>' +
        '<div class="wrap"><button class="try" type="button">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="4" r="2"/><path d="M12 6v3M8 9h8l-1 7H9z M10 16v5M14 16v5M8 21h8"/></svg>' +
        '<span></span></button><button class="x" type="button" aria-label="Close">×</button></div>';
      root.querySelector('span').textContent = ar ? 'جرّبها مع Smart Outfit' : 'Try on with Smart Outfit';
      root.querySelector('.try').addEventListener('click', function () {
        var product = findProduct() || { url: location.href };
        soAppUrl().then(function (app) { window.open(soTryLink(app, product), '_blank', 'noopener'); });
      });
      root.querySelector('.x').addEventListener('click', function () { dismissed[location.href] = true; removeButton(); });
      document.documentElement.appendChild(host);
    }
  
    function check() {
      if (document.querySelector('[data-smart-outfit]')) { removeButton(); return; }   // the shop has our button already
      if (findProduct()) showButton(); else removeButton();
    }
  
    // First look, then again for shops that add their product data a bit later.
    check();
    [1000, 3000, 6000].forEach(function (ms) { setTimeout(check, ms); });
  
    // Single-page shops: re-check when the address changes.
    var lastUrl = location.href;
    setInterval(function () {
      if (location.href !== lastUrl) { lastUrl = location.href; removeButton(); check(); setTimeout(check, 1500); }
    }, 800);
  
    // The toolbar icon asks for this page's product (background.js).
    chrome.runtime.onMessage.addListener(function (message, _sender, reply) {
      if (message && message.type === 'smart-outfit:product') reply(findProduct());
    });
  })();