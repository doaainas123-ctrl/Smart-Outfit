var input = document.getElementById('app');
var status = document.getElementById('status');
soAppUrl().then(function (url) { input.value = url; });
document.getElementById('save').addEventListener('click', function () {
  var value = input.value.trim() || SO_DEFAULT_APP;
  try { new URL(value); } catch (e) { status.textContent = 'Not a valid address'; status.style.color = '#b3261e'; return; }
  chrome.storage.sync.set({ appUrl: value }).then(function () {
    status.style.color = '#2f7a52'; status.textContent = 'Saved ✓';
    setTimeout(function () { status.textContent = ''; }, 2000);
  });
});