/* Digital Clock: service worker, update prompt and install prompt. */
(function () {
  'use strict';

  var DISMISS_KEY = 'digital-clock:install-dismissed';
  var DISMISS_DAYS = 14;
  var SHOW_AFTER_MS = 20000;

  function $(id) { return document.getElementById(id); }
  function say(message, actionLabel, onAction) {
    document.dispatchEvent(new CustomEvent('dc:toast', { detail: { message: message, actionLabel: actionLabel, onAction: onAction } }));
  }

  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }
  function isIos() {
    var ua = window.navigator.userAgent || '';
    return /iphone|ipad|ipod/i.test(ua) || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  }
  function isIosSafari() {
    var ua = window.navigator.userAgent || '';
    return isIos() && /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua);
  }
  function recentlyDismissed() {
    try {
      var stamp = parseInt(window.localStorage.getItem(DISMISS_KEY), 10);
      return stamp && Date.now() - stamp < DISMISS_DAYS * 86400000;
    } catch (e) { return false; }
  }
  function rememberDismiss() {
    try { window.localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) { /* storage blocked */ }
  }

  /* ---------- Service worker and update flow ---------- */
  if ('serviceWorker' in navigator) {
    var userAskedForUpdate = false;

    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './' }).then(function (registration) {
        function offerUpdate(worker) {
          say('A new version is ready.', 'Refresh', function () {
            userAskedForUpdate = true;
            worker.postMessage({ type: 'SKIP_WAITING' });
          });
        }
        if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration.waiting);
        registration.addEventListener('updatefound', function () {
          var incoming = registration.installing;
          if (!incoming) return;
          incoming.addEventListener('statechange', function () {
            if (incoming.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(incoming);
          });
        });
        window.setInterval(function () { registration.update().catch(function () { /* offline */ }); }, 3600000);
      }).catch(function () { /* the clock still works without offline support */ });
    });

    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (userAskedForUpdate) window.location.reload();
    });
  }

  /* ---------- Install prompt ---------- */
  var deferredPrompt = null;
  var banner, bannerInstall, bannerDismiss, installButton, iosDialog;

  function showBannerLater() {
    if (isStandalone() || recentlyDismissed()) return;
    window.setTimeout(function () {
      if (isStandalone() || recentlyDismissed()) return;
      if (deferredPrompt || isIosSafari()) banner.hidden = false;
    }, SHOW_AFTER_MS);
  }

  function runInstall() {
    if (deferredPrompt) {
      var promptEvent = deferredPrompt;
      deferredPrompt = null;
      banner.hidden = true;
      promptEvent.prompt();
      promptEvent.userChoice.then(function (choice) {
        if (choice.outcome !== 'accepted') rememberDismiss();
        installButton.hidden = true;
      });
    } else if (isIosSafari()) {
      banner.hidden = true;
      if (typeof iosDialog.showModal === 'function') iosDialog.showModal();
    }
  }

  function initInstall() {
    banner = $('install-banner');
    bannerInstall = $('banner-install');
    bannerDismiss = $('banner-dismiss');
    installButton = $('btn-install');
    iosDialog = $('ios-dialog');

    if (isStandalone()) return;

    if (isIosSafari()) {
      installButton.hidden = false;
      bannerInstall.textContent = 'Show me how';
      showBannerLater();
    }

    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      deferredPrompt = event;
      installButton.hidden = false;
      showBannerLater();
    });

    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      banner.hidden = true;
      installButton.hidden = true;
      say('Digital Clock is installed.');
    });

    installButton.addEventListener('click', runInstall);
    bannerInstall.addEventListener('click', runInstall);
    bannerDismiss.addEventListener('click', function () { banner.hidden = true; rememberDismiss(); });
    $('ios-close').addEventListener('click', function () { iosDialog.close(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initInstall);
  else initInstall();
})();
