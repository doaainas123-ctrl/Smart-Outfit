/**
 * Shared by content.js and background.js.
 *  - where Smart Outfit lives (set on the options page)
 *  - the try link (the same format a partner shop button would use later),
 *    so the app needs nothing new: <app>/#try=1&url=…&image=…&name=…
 */
/* exported SO_DEFAULT_APP, soAppUrl, soTryLink */
var SO_DEFAULT_APP = 'http://localhost:5173/';

/** The Smart Outfit address, always ending with '/'. */
function soAppUrl() {
  return chrome.storage.sync.get({ appUrl: SO_DEFAULT_APP }).then(function (stored) {
    var url = String(stored.appUrl || SO_DEFAULT_APP).trim();
    return url.endsWith('/') ? url : url + '/';
  });
}

/** Build the try link for a product { url, image, name, brand, price, currency, category }. */
function soTryLink(app, product) {
  var params = new URLSearchParams();
  params.set('try', '1');
  ['url', 'image', 'name', 'brand', 'price', 'currency', 'category'].forEach(function (key) {
    if (product[key]) params.set(key, String(product[key]).slice(0, 1500));
  });
  params.set('ref', 'extension');
  // After '#': the details are never sent to a server.
  return app + '#' + params.toString();
}