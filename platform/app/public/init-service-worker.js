// Fork: registers the service worker that keeps downloaded image frames on disk
// (src/service-worker.js), sized by imagingPlatform.viewer.diskCache. With enabled: false it is
// unregistered and the cache deleted. Service workers need https (or localhost); on plain http
// the viewer works as before, from memory only.
(function () {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    return;
  }
  const diskCache =
    (window.config &&
      window.config.imagingPlatform &&
      window.config.imagingPlatform.viewer &&
      window.config.imagingPlatform.viewer.diskCache) ||
    {};
  const base = window.PUBLIC_URL || '/';

  if (diskCache.enabled === false) {
    navigator.serviceWorker.getRegistrations().then(function (registrations) {
      registrations.forEach(function (registration) {
        registration.unregister();
      });
    });
    window.caches && window.caches.delete('axialscope-images');
    return;
  }

  const params = new URLSearchParams({
    maxAgeDays: String(diskCache.maxAgeDays || 7),
    maxImages: String(diskCache.maxImages || 20000),
  });
  navigator.serviceWorker
    .register(base + 'sw.js?' + params.toString(), { scope: base })
    .catch(function (error) {
      console.warn('Image disk cache unavailable', error);
    });
})();
