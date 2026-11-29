const CACHE_PREFIX = 'laprevs-';
const NETWORK_TIMEOUT_MS = 3000;

let activeCacheName = null;
let activeVersao = null;

function resolveScopedUrl(relativePath) {
  return new URL(relativePath, self.registration.scope).href;
}

async function broadcastStatus(payload) {
  try {
    const clientsList = await self.clients.matchAll({
      includeUncontrolled: true,
      type: 'window'
    });
    for (const client of clientsList) {
      client.postMessage({ type: 'OFFLINE_STATUS', ...payload });
    }
  } catch (error) {
    // Ignora falhas de mensageria com abas fechadas
  }
}

async function readVersionFromCachesOrNetwork() {
  if (activeCacheName && activeVersao) {
    return { cacheName: activeCacheName, versao: activeVersao };
  }

  try {
    const resp = await fetch(resolveScopedUrl('precache.json'), { cache: 'no-store' });
    if (resp && resp.status === 200) {
      const data = await resp.json();
      if (data && typeof data.versao === 'string' && data.versao.trim()) {
        activeVersao = data.versao.trim();
        activeCacheName = `${CACHE_PREFIX}${activeVersao}`;
        return { cacheName: activeCacheName, versao: activeVersao };
      }
    }
  } catch (error) {
    // Segue para busca nos caches existentes
  }

  const keys = await caches.keys();
  const matching = keys.filter((k) => k.startsWith(CACHE_PREFIX));
  if (matching.length > 0) {
    const name = matching[matching.length - 1];
    activeCacheName = name;
    activeVersao = name.slice(CACHE_PREFIX.length);
    return { cacheName: activeCacheName, versao: activeVersao };
  }

  return { cacheName: null, versao: null };
}

self.addEventListener('install', (event) => {
  self.skipWaiting();

  event.waitUntil(
    (async () => {
      await broadcastStatus({ status: 'preparando', versao: null });
      try {
        const precacheUrl = resolveScopedUrl('precache.json');
        const precacheResp = await fetch(precacheUrl, { cache: 'no-store' });
        if (!precacheResp || precacheResp.status !== 200) {
          throw new Error('Falha ao carregar precache.json');
        }

        const data = await precacheResp.clone().json();
        const versao = typeof data?.versao === 'string' ? data.versao.trim() : '';
        const arquivos = Array.isArray(data?.arquivos) ? data.arquivos : [];
        if (!versao || arquivos.length === 0) {
          throw new Error('precache.json inválido');
        }

        const cacheName = `${CACHE_PREFIX}${versao}`;
        const cache = await caches.open(cacheName);
        await cache.put(precacheUrl, precacheResp);

        for (const relPath of arquivos) {
          if (typeof relPath !== 'string' || !relPath.trim() || relPath.startsWith('/')) {
            continue;
          }
          const fileUrl = resolveScopedUrl(relPath);
          const fileResp = await fetch(fileUrl, { cache: 'no-cache' });
          if (!fileResp || fileResp.status !== 200) {
            throw new Error(`Falha ao cachear ${relPath}`);
          }
          await cache.put(fileUrl, fileResp);
        }

        activeCacheName = cacheName;
        activeVersao = versao;
        await broadcastStatus({ status: 'pronto', versao });
      } catch (error) {
        await broadcastStatus({ status: 'erro', versao: null });
        throw error;
      }
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const { cacheName, versao } = await readVersionFromCachesOrNetwork();
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== cacheName)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
      if (versao) {
        await broadcastStatus({ status: 'pronto', versao });
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'GET_OFFLINE_STATUS') return;
  event.waitUntil(
    (async () => {
      const { versao } = await readVersionFromCachesOrNetwork();
      if (event.source && typeof event.source.postMessage === 'function') {
        event.source.postMessage({
          type: 'OFFLINE_STATUS',
          status: versao ? 'pronto' : 'preparando',
          versao
        });
      }
    })()
  );
});

async function fetchWithTimeout(request, timeoutMs) {
  let timeoutId;
  const canAbort = request.mode !== 'navigate' && typeof AbortController !== 'undefined';
  const controller = canAbort ? new AbortController() : null;

  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      if (controller) {
        controller.abort();
      }
      reject(new Error('Tempo limite de rede excedido'));
    }, timeoutMs);
  });

  const networkPromise = controller
    ? fetch(request, { signal: controller.signal })
    : fetch(request);

  try {
    const response = await Promise.race([networkPromise, timeoutPromise]);
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

async function handleSameOriginGet(request) {
  try {
    const networkResponse = await fetchWithTimeout(request, NETWORK_TIMEOUT_MS);
    if (networkResponse && networkResponse.status === 200) {
      const { cacheName } = await readVersionFromCachesOrNetwork();
      if (cacheName) {
        const cache = await caches.open(cacheName);
        await cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    }

    // Não guarda respostas diferentes de 200; em erro de servidor/página tenta cache
    const cached = await caches.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const indexFallback = await caches.match(resolveScopedUrl('index.html'));
      if (indexFallback) return indexFallback;
    }
    return networkResponse;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;

    if (request.mode === 'navigate') {
      const indexFallback = await caches.match(resolveScopedUrl('index.html'));
      if (indexFallback) return indexFallback;
    }

    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  event.respondWith(handleSameOriginGet(event.request));
});
