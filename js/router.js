/**
 * Roteador baseado em hash (#/rota) sem recarregamento de página.
 */

const routes = [];

export function registerRoute(pattern, handler) {
  const paramNames = [];
  const regexSource = pattern
    .replace(/\/:([^/]+)/g, (_, name) => {
      paramNames.push(name);
      return '/([^/]+)';
    })
    .replace(/\//g, '\\/');

  const regex = new RegExp(`^${regexSource}$`);
  routes.push({ regex, paramNames, handler });
}

export function parseHashRoute(hash = window.location.hash) {
  const cleaned = (hash || '').replace(/^#/, '');
  if (!cleaned || cleaned === '') return '/';
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export function matchRoute(path) {
  for (const route of routes) {
    const match = path.match(route.regex);
    if (match) {
      const params = {};
      route.paramNames.forEach((name, index) => {
        params[name] = decodeURIComponent(match[index + 1]);
      });
      return { handler: route.handler, params };
    }
  }
  return null;
}

export function getNavSection(path) {
  if (path === '/') return 'inicio';
  if (
    path.startsWith('/trilhas') ||
    path.startsWith('/trilha/') ||
    path.startsWith('/modulo/') ||
    path.startsWith('/licao/')
  ) {
    return 'trilhas';
  }
  if (path.startsWith('/consulta')) return 'consulta';
  if (path.startsWith('/simulados') || path.startsWith('/simulado/')) return 'simulados';
  if (path.startsWith('/progresso')) return 'progresso';
  if (path.startsWith('/perfil')) return 'perfil';
  return '';
}

export function startRouter(onResolve) {
  const handle = () => {
    const path = parseHashRoute();
    const matched = matchRoute(path);
    onResolve(path, matched);
  };

  window.addEventListener('hashchange', handle);
  handle();
}
