import { getTrilhaById } from '../content.js';
import { getModuleProgress, getTrilhaProgress } from '../progress.js';
import { getProgress } from '../storage.js';
import {
  escapeHtml,
  getTrilhaStyleVars,
  renderErrorState,
  renderProgressBar,
  renderStatusBadge
} from '../ui.js';

export async function renderTrilha(params) {
  const trilha = await getTrilhaById(params.id);
  if (!trilha) {
    return {
      title: 'Trilha não encontrada — LAPREVS',
      html: renderErrorState('A trilha solicitada não foi encontrada.')
    };
  }

  const completedSet = new Set(getProgress().completedLessons);
  const trilhaStats = getTrilhaProgress(trilha, completedSet);
  const trilhaStyle = getTrilhaStyleVars(trilha);

  const modulosHtml = (trilha.modulos || [])
    .map((modulo, idx) => {
      const modStats = getModuleProgress(modulo, completedSet);
      const firstLesson = (modulo.licoes || [])[0];
      const nextLesson =
        (modulo.licoes || []).find((l) => !completedSet.has(l.id)) || firstLesson;

      return `
        <article class="card card-trilha" style="${trilhaStyle}">
          <div class="stack-md">
            <div class="card-header-row">
              <span class="badge badge-trilha">Módulo ${idx + 1}</span>
              ${renderStatusBadge(modStats.status, modStats.label)}
            </div>
            <div>
              <h2>${escapeHtml(modulo.titulo)}</h2>
              <p class="muted">${escapeHtml(modulo.descricao)}</p>
            </div>
            ${renderProgressBar(modStats, `Progresso em ${modulo.titulo}`)}
            <div class="btn-group">
              <a
                class="btn btn-primary"
                href="#/modulo/${encodeURIComponent(trilha.id)}/${encodeURIComponent(modulo.id)}"
              >
                Ver lições do módulo
              </a>
              ${
                nextLesson
                  ? `<a class="btn btn-secondary" href="#/licao/${encodeURIComponent(nextLesson.id)}">
                      ${modStats.completed > 0 && modStats.completed < modStats.total ? 'Continuar' : 'Abrir lição'}
                    </a>`
                  : ''
              }
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  return {
    title: `${trilha.titulo} — LAPREVS Capacitação`,
    html: `
      <div class="stack-lg" style="${trilhaStyle}">
        <nav class="breadcrumb" aria-label="Caminho de navegação">
          <a href="#/">Início</a>
          <span aria-hidden="true">/</span>
          <a href="#/trilhas">Trilhas</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(trilha.titulo)}</span>
        </nav>

        <section class="card card-trilha">
          <div class="stack-md">
            <div class="card-header-row">
              <span class="badge badge-trilha">Trilha</span>
              ${renderStatusBadge(trilhaStats.status, trilhaStats.label)}
            </div>
            <div>
              <h1>${escapeHtml(trilha.titulo)}</h1>
              <p class="muted">${escapeHtml(trilha.descricao)}</p>
            </div>
            ${renderProgressBar(trilhaStats, `Progresso total da trilha ${trilha.titulo}`)}
          </div>
        </section>

        <section aria-labelledby="modulos-titulo" class="stack-md">
          <h2 id="modulos-titulo">Módulos desta trilha</h2>
          <div class="grid-cards">
            ${modulosHtml}
          </div>
        </section>
      </div>
    `
  };
}
