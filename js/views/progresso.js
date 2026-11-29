import { getTrilhas } from '../content.js';
import { getModuleProgress, getOverallProgress, getTrilhaProgress } from '../progress.js';
import { getProgress } from '../storage.js';
import {
  escapeHtml,
  getTrilhaStyleVars,
  renderProgressBar,
  renderStatusBadge
} from '../ui.js';

export async function renderProgresso() {
  const trilhas = await getTrilhas();
  const completedSet = new Set(getProgress().completedLessons);
  const overall = getOverallProgress(trilhas);

  const trilhasHtml = trilhas
    .map((trilha) => {
      const trilhaStats = getTrilhaProgress(trilha, completedSet);
      const trilhaStyle = getTrilhaStyleVars(trilha);
      const modulosHtml = (trilha.modulos || [])
        .map((modulo) => {
          const modStats = getModuleProgress(modulo, completedSet);
          return `
            <div class="card" style="padding: 1rem;">
              <div class="card-header-row" style="margin-bottom: 0.5rem;">
                <a href="#/modulo/${encodeURIComponent(trilha.id)}/${encodeURIComponent(modulo.id)}" style="font-weight: 700;">
                  ${escapeHtml(modulo.titulo)}
                </a>
                ${renderStatusBadge(modStats.status, modStats.label)}
              </div>
              ${renderProgressBar(modStats, `Progresso em ${modulo.titulo}`)}
            </div>
          `;
        })
        .join('');

      return `
        <section class="card card-trilha stack-md" style="${trilhaStyle}">
          <div class="card-header-row">
            <div>
              <h2 style="margin-bottom: 0.25rem;">
                <a href="#/trilha/${encodeURIComponent(trilha.id)}">${escapeHtml(trilha.titulo)}</a>
              </h2>
            </div>
            ${renderStatusBadge(trilhaStats.status, trilhaStats.label)}
          </div>
          ${renderProgressBar(trilhaStats, `Progresso na trilha ${trilha.titulo}`)}
          <div class="grid-cards">
            ${modulosHtml}
          </div>
        </section>
      `;
    })
    .join('');

  return {
    title: 'Progresso — LAPREVS Capacitação',
    html: `
      <div class="stack-lg">
        <header>
          <h1>Meu progresso</h1>
          <p class="muted">
            Acompanhe suas lições concluídas por trilha e por módulo.
          </p>
        </header>

        <section class="card">
          <div class="card-header-row">
            <h2>Resumo geral</h2>
            ${renderStatusBadge(overall.status, overall.label)}
          </div>
          ${renderProgressBar(overall, 'Progresso geral')}
        </section>

        <div class="stack-lg">
          ${trilhasHtml}
        </div>
      </div>
    `
  };
}
