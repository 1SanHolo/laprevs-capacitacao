import { initOffline } from './offline.js';
import { getNavSection, registerRoute, startRouter } from './router.js';
import { renderErrorState } from './ui.js';
import { renderHome } from './views/home.js';
import { renderTrilhas } from './views/trilhas.js';
import { renderTrilha } from './views/trilha.js';
import { renderModulo } from './views/modulo.js';
import { renderLicao } from './views/licao.js';
import { renderConsulta, renderConsultaDetalhe } from './views/consulta.js';
import { renderSimuladoExecucao, renderSimulados } from './views/simulados.js';
import { renderProgresso } from './views/progresso.js';
import { renderPerfil } from './views/perfil.js';

registerRoute('/', renderHome);
registerRoute('/trilhas', renderTrilhas);
registerRoute('/trilha/:id', renderTrilha);
registerRoute('/modulo/:trilha/:modulo', renderModulo);
registerRoute('/licao/:id', renderLicao);
registerRoute('/consulta', renderConsulta);
registerRoute('/consulta/:id', renderConsultaDetalhe);
registerRoute('/simulados', renderSimulados);
registerRoute('/simulado/:id', renderSimuladoExecucao);
registerRoute('/progresso', renderProgresso);
registerRoute('/perfil', renderPerfil);

const appMain = document.getElementById('app');

function updateActiveNavLinks(currentPath) {
  const activeSection = getNavSection(currentPath);
  const navLinks = document.querySelectorAll('[data-nav-section]');
  navLinks.forEach((link) => {
    const isMatch = link.dataset.navSection === activeSection;
    if (isMatch) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

let navigationToken = 0;

initOffline();

startRouter(async (path, matched) => {
  const currentToken = ++navigationToken;
  updateActiveNavLinks(path);

  if (!appMain) return;

  if (!matched) {
    document.title = 'Página não encontrada — LAPREVS Capacitação';
    appMain.innerHTML = renderErrorState(`A rota "${path}" não existe.`);
    window.scrollTo(0, 0);
    return;
  }

  try {
    const viewResult = await matched.handler(matched.params);
    if (currentToken !== navigationToken) return;

    document.title = viewResult.title || 'LAPREVS Capacitação';
    if (viewResult.element) {
      appMain.replaceChildren(viewResult.element);
    } else {
      appMain.innerHTML = viewResult.html;
    }

    if (typeof viewResult.onMount === 'function') {
      viewResult.onMount(appMain);
    }

    window.scrollTo(0, 0);
  } catch (error) {
    if (currentToken !== navigationToken) return;
    document.title = 'Erro — LAPREVS Capacitação';
    appMain.innerHTML = renderErrorState(error?.message);
  }
});
