/**
 * Smart Outfit extension — background.
 *  - Toolbar icon: try the product on this page (if the page has none,
 *    Smart Outfit's server reads the page link instead).
 *  - Right-click any image → "Try this on with Smart Outfit": for sites
 *    without product data (social media, blogs).
 */
importScripts('shared.js');

function openTry(product) {
  soAppUrl().then(function (app) { chrome.tabs.create({ url: soTryLink(app, product) }); });
}

chrome.runtime.onInstalled.addListener(function () {
  chrome.contextMenus.create({ id: 'smart-outfit-image', title: 'Try this on with Smart Outfit', contexts: ['image'] });
});

chrome.contextMenus.onClicked.addListener(function (info) {
  if (info.menuItemId === 'smart-outfit-image') openTry({ url: info.pageUrl, image: info.srcUrl });
});

chrome.action.onClicked.addListener(function (tab) {
  if (!tab.id || !/^https?:/.test(tab.url || '')) return;
  chrome.tabs.sendMessage(tab.id, { type: 'smart-outfit:product' })
    .then(function (product) { openTry(product || { url: tab.url }); })
    .catch(function () { openTry({ url: tab.url }); });   // page opened before the extension was installed
});