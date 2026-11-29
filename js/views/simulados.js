import { getCasosSimulado } from '../content.js';
import { escapeHtml } from '../ui.js';

export async function renderSimulados() {
  const casos = await getCasosSimulado();

  const contentHtml =
    casos.length === 0
      ? `
        <section class="card empty-state">
          <h2>Nenhum caso de simulado cadastrado ainda</h2>
          <p>
            A pasta <code>casos/</code> está preparada para receber os casos em formato JSON.
            Consulte o guia de contribuição para saber como adicionar novos simulados.
          </p>
          <div class="btn-group" style="justify-content: center;">
            <a class="btn btn-secondary" href="#/trilhas">Voltar às trilhas</a>
          </div>
        </section>
      `
      : `
        <section class="grid-cards" aria-label="Lista de casos de simulado">
          ${casos
            .map(
              (caso) => `
              <article class="card stack-md">
                <h2>${escapeHtml(caso.titulo || 'Caso de exemplo')}</h2>
                <p class="muted">${escapeHtml(caso.descricao || '')}</p>
              </article>
            `
            )
            .join('')}
        </section>
      `;

  return {
    title: 'Simulados — LAPREVS Capacitação',
    html: `
      <div class="stack-lg">
        <header>
          <h1>Simulados</h1>
          <p class="muted">
            Prática orientada a partir de casos simulados armazenados na pasta <code>casos/</code>.
          </p>
        </header>
        ${contentHtml}
      </div>
    `
  };
}
