/**
 * Gerenciamento do modo offline (PWA): registro do Service Worker,
 * faixa de status offline, persistência de armazenamento e versão do conteúdo.
 */

let offlineState = {
  status: 'verificando',
  versao: null
};

const listeners = new Set();
let initialized = false;

function notifyListeners() {
  for (const fn of listeners) {
    try {
      fn({ ...offlineState });
    } catch (error) {
      // Ignora erro em listener individual
    }
  }
  syncFooterVersion();
}

function setOfflineState(next) {
  offlineState = {
    status: next.status || offlineState.status,
    versao: typeof next.versao === 'string' && next.versao.trim() ? next.versao.trim() : offlineState.versao
  };
  notifyListeners();
}

function syncFooterVersion() {
  const footerVersionEl = document.getElementById('app-version');
  if (!footerVersionEl) return;
  if (offlineState.versao) {
    footerVersionEl.textContent = `Versão: ${offlineState.versao}`;
    footerVersionEl.hidden = false;
  } else {
    footerVersionEl.hidden = true;
    footerVersionEl.textContent = '';
  }
}

function syncOnlineBanner() {
  const banner = document.getElementById('offline-banner');
  if (!banner) return;
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (isOffline) {
    banner.textContent = 'Você está offline. O que você fizer fica salvo neste aparelho.';
    banner.hidden = false;
  } else {
    banner.hidden = true;
    banner.textContent = '';
  }
}

async function fetchPrecacheVersionFallback() {
  try {
    const resp = await fetch('precache.json', { cache: 'no-cache' });
    if (resp && resp.status === 200) {
      const data = await resp.json();
      if (data && typeof data.versao === 'string' && data.versao.trim()) {
        return data.versao.trim();
      }
    }
  } catch (error) {
    // Sem rede ou precache indisponível
  }
  return null;
}

async function requestPersistentStorage() {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      await navigator.storage.persist();
    }
  } catch (error) {
    // Ignora caso navegador bloqueie ou não suporte persist()
  }
}

export function getOfflineState() {
  return { ...offlineState };
}

export function formatOfflineStatusText(state = offlineState) {
  switch (state.status) {
    case 'preparando':
      return 'Preparando uso offline…';
    case 'pronto':
      return state.versao
        ? `Pronto para uso offline · versão ${state.versao}`
        : 'Pronto para uso offline';
    case 'indisponivel':
      return 'Indisponível neste navegador';
    case 'erro':
      return 'Não foi possível preparar o uso offline';
    case 'verificando':
    default:
      return 'Verificando';
  }
}

export function subscribeOfflineState(callback) {
  if (typeof callback !== 'function') return () => {};
  listeners.add(callback);
  callback({ ...offlineState });
  return () => {
    listeners.delete(callback);
  };
}

export async function initOffline() {
  if (initialized) return;
  initialized = true;

  syncOnlineBanner();
  window.addEventListener('online', syncOnlineBanner);
  window.addEventListener('offline', syncOnlineBanner);

  requestPersistentStorage();

  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    const fallbackVer = await fetchPrecacheVersionFallback();
    setOfflineState({ status: 'indisponivel', versao: fallbackVer });
    return;
  }

  try {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'OFFLINE_STATUS') {
        setOfflineState({
          status: event.data.status,
          versao: event.data.versao || offlineState.versao
        });
      }
    });

    const registration = await navigator.serviceWorker.register('./service-worker.js', {
      scope: './'
    });

    const trackWorker = (worker) => {
      if (!worker) return;
      worker.addEventListener('statechange', async () => {
        if (worker.state === 'installing') {
          setOfflineState({ status: 'preparando' });
        } else if (worker.state === 'activated') {
          const ver = offlineState.versao || (await fetchPrecacheVersionFallback());
          setOfflineState({ status: 'pronto', versao: ver });
        } else if (worker.state === 'redundant' && offlineState.status !== 'pronto') {
          setOfflineState({ status: 'erro' });
        }
      });
    };

    if (registration.installing) {
      setOfflineState({ status: 'preparando' });
      trackWorker(registration.installing);
    }

    registration.addEventListener('updatefound', () => {
      if (registration.installing) {
        setOfflineState({ status: 'preparando' });
        trackWorker(registration.installing);
      }
    });

    if (registration.active) {
      try {
        registration.active.postMessage({ type: 'GET_OFFLINE_STATUS' });
      } catch (error) {
        // Ignora se postMessage não estiver disponível
      }
      if (registration.active.state === 'activated') {
        const ver = offlineState.versao || (await fetchPrecacheVersionFallback());
        setOfflineState({ status: 'pronto', versao: ver });
      }
    } else {
      navigator.serviceWorker.ready
        .then(async (readyReg) => {
          if (readyReg?.active) {
            try {
              readyReg.active.postMessage({ type: 'GET_OFFLINE_STATUS' });
            } catch (error) {
              // Ignora
            }
          }
          if (offlineState.status === 'verificando' || offlineState.status === 'preparando') {
            const ver = offlineState.versao || (await fetchPrecacheVersionFallback());
            setOfflineState({ status: 'pronto', versao: ver });
          }
        })
        .catch(() => {
          setOfflineState({ status: 'indisponivel' });
        });
    }
  } catch (error) {
    const fallbackVer = await fetchPrecacheVersionFallback();
    setOfflineState({ status: 'indisponivel', versao: fallbackVer });
  }
}
