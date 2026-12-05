/**
 * Fork: keeps downloaded image frames on disk (Cache Storage), so a study opened again, a
 * prior, or a series downloaded in the background loads from disk instead of the network.
 * Frames are immutable by UID, so the cache never goes stale; entries expire by age and count
 * (set by init-service-worker.js from imagingPlatform.viewer.diskCache).
 * Cache name `axialscope-images`: deleting it (same origin, e.g. on logout) empties the cache.
 * Workbox is bundled from node_modules (was loaded from a Google CDN).
 */
import { clientsClaim } from 'workbox-core';
import { registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';

// InjectManifest needs this injection point; the app itself is not precached (it would add a
// large first download on slow links, and the browser's HTTP cache already holds it).
void self.__WB_MANIFEST;

self.skipWaiting();
clientsClaim();

const params = new URL(self.location.href).searchParams;
const DAY_SECONDS = 24 * 60 * 60;

registerRoute(
  ({ request, url }) => request.method === 'GET' && url.pathname.includes('/frames/'),
  new CacheFirst({
    cacheName: 'axialscope-images',
    // Keyed by URL alone: the viewer and the background download send different Accept headers.
    matchOptions: { ignoreVary: true },
    plugins: [
      // Not partial (206) or failed responses.
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({
        maxEntries: Number(params.get('maxImages')) || 20000,
        maxAgeSeconds: (Number(params.get('maxAgeDays')) || 7) * DAY_SECONDS,
        purgeOnQuotaError: true,
      }),
    ],
  })
);
