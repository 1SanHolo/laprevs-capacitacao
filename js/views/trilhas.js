import { getTrilhas } from '../content.js';
import { getTrilhaProgress } from '../progress.js';
import { getHighlightedTrilhaIds, getTrilhaIdForProjeto } from '../projetos.js';
import { getProfile, getProgress } from '../storage.js';
import {
  escapeHtml,
  getTrilhaStyleVars,
  renderProgressBar,
  renderStatusBadge
} from '../ui.js';

function renderTrilhaCard(trilha, completedSet, priorityTrilhaId) {
  const stats = getTrilhaProgress(trilha, completedSet);
  const totalModulos = (trilha.modulos || []).length;
  const isPrioritaria = priorityTrilhaId && trilha.id === priorityTrilhaId;

  return `
    <article class="card card-trilha" style="${getTrilhaStyleVars(trilha)}">
      <div>
        <div class="card-header-row">
          <div style="display: flex; flex-wrap: wrap; gap: 0.4rem;">
            <span class="badge badge-trilha">${totalModulos} módulos</span>
            ${isPrioritaria ? '<span class="badge badge-em-andamento">Prioritária</span>' : ''}
          </div>
          ${renderStatusBadge(stats.status, stats.label)}
        </div>
        <h2 style="margin-top: 0.75rem;">${escapeHtml(trilha.titulo)}</h2>
        <p class="muted">${escapeHtml(trilha.descricao)}</p>
      </div>
      <div class="stack-md">
        ${renderProgressBar(stats, `Progresso na trilha ${trilha.titulo}`)}
        <a class="btn btn-primary" href="#/trilha/${encodeURIComponent(trilha.id)}">
          Abrir trilha
        </a>
      </div>
    </article>
  `;
}

export async function renderTrilhas() {
  const trilhas = await getTrilhas();
  const profile = getProfile();
  const completedSet = new Set(getProgress().completedLessons);
  const highlightedIds = getHighlightedTrilhaIds(profile);
  const priorityTrilhaId = profile?.projetoPrioritario
    ? getTrilhaIdForProjeto(profile.projetoPrioritario)
    : null;

  const destacadas = trilhas
    .filter((t) => highlightedIds.has(t.id))
    .sort((a, b) => {
      if (a.id === 'nucleo-comum') return -1;
      if (b.id === 'nucleo-comum') return 1;
      if (priorityTrilhaId) {
        if (a.id === priorityTrilhaId) return -1;
        if (b.id === priorityTrilhaId) return 1;
      }
      return 0;
    });

  const outras = trilhas.filter((t) => !highlightedIds.has(t.id));

  const destacadasHtml = destacadas
    .map((trilha) => renderTrilhaCard(trilha, completedSet, priorityTrilhaId))
    .join('');

  const outrasHtml = outras.length
    ? `
      <details class="other-trilhas-details">
        <summary class="other-trilhas-summary">
          <span>Explorar outras trilhas (${outras.length})</span>
          <span aria-hidden="true">▾</span>
        </summary>
        <div class="other-trilhas-body">
          <div class="grid-cards">
            ${outras.map((trilha) => renderTrilhaCard(trilha, completedSet, null)).join('')}
          </div>
        </div>
      </details>
    `
    : '';

  return {
    title: 'Trilhas — LAPREVS Capacitação',
    html: `
      <div class="stack-lg">
        <header>
          <h1>Trilhas de capacitação</h1>
          <p class="muted">
            O Núcleo comum e as trilhas ligadas aos seus projetos ficam em destaque.
            Todas as trilhas permanecem abertas para estudo.
          </p>
        </header>

        <section class="grid-cards grid-cards--3" aria-label="Trilhas em destaque">
          ${destacadasHtml}
        </section>

        ${outrasHtml}
      </div>
    `
  };
}
