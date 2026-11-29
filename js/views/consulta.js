import { getCartoesConsulta } from '../content.js';
import { escapeHtml } from '../ui.js';

function renderCardsHtml(cartoes) {
  if (!cartoes.length) {
    return `
      <div class="card empty-state">
        <p style="margin-bottom: 0;">Nenhum cartão encontrado para o filtro aplicado.</p>
      </div>
    `;
  }

  return `
    <div class="grid-cards">
      ${cartoes
        .map(
          (cartao) => `
          <article class="card stack-md">
            <div>
              <span class="badge badge-a-fazer">${escapeHtml(cartao.categoria)}</span>
              <h2 style="margin-top: 0.625rem;">${escapeHtml(cartao.titulo)}</h2>
              <p class="muted">${escapeHtml(cartao.resumo)}</p>
            </div>
            <ul style="margin-bottom: 0;">
              ${(cartao.itens || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
            </ul>
          </article>
        `
        )
        .join('')}
    </div>
  `;
}

export async function renderConsulta() {
  const cartoes = await getCartoesConsulta();
  const categorias = Array.from(new Set(cartoes.map((c) => c.categoria).filter(Boolean)));

  return {
    title: 'Consulta rápida — LAPREVS Capacitação',
    html: `
      <div class="stack-lg">
        <header>
          <h1>Consulta rápida</h1>
          <p class="muted">
            Cartões práticos para conferência rápida durante os atendimentos.
          </p>
        </header>

        <section class="card filter-bar" aria-label="Filtros da consulta">
          <div style="flex: 1;">
            <label for="consulta-busca" class="sr-only">Buscar cartões de consulta</label>
            <input
              id="consulta-busca"
              class="input-field"
              type="search"
              placeholder="Buscar por palavra-chave..."
              autocomplete="off"
            />
          </div>
          <div class="chip-row" role="group" aria-label="Filtrar por categoria">
            <button type="button" class="chip-btn" data-categoria="todas" aria-pressed="true">
              Todas
            </button>
            ${categorias
              .map(
                (cat) => `
                <button
                  type="button"
                  class="chip-btn"
                  data-categoria="${escapeHtml(cat)}"
                  aria-pressed="false"
                >
                  ${escapeHtml(cat)}
                </button>
              `
              )
              .join('')}
          </div>
        </section>

        <section id="consulta-resultados" aria-live="polite">
          ${renderCardsHtml(cartoes)}
        </section>
      </div>
    `,
    onMount(root) {
      const searchInput = root.querySelector('#consulta-busca');
      const chips = Array.from(root.querySelectorAll('.chip-btn'));
      const resultsEl = root.querySelector('#consulta-resultados');
      let activeCategory = 'todas';

      const applyFilters = () => {
        const term = (searchInput?.value || '').trim().toLowerCase();
        const filtered = cartoes.filter((c) => {
          const matchesCategory = activeCategory === 'todas' || c.categoria === activeCategory;
          if (!matchesCategory) return false;
          if (!term) return true;
          const haystack = [c.titulo, c.resumo, c.categoria, ...(c.itens || [])]
            .join(' ')
            .toLowerCase();
          return haystack.includes(term);
        });
        if (resultsEl) {
          resultsEl.innerHTML = renderCardsHtml(filtered);
        }
      };

      if (searchInput) {
        searchInput.addEventListener('input', applyFilters);
      }

      chips.forEach((chip) => {
        chip.addEventListener('click', () => {
          activeCategory = chip.dataset.categoria || 'todas';
          chips.forEach((c) =>
            c.setAttribute('aria-pressed', c === chip ? 'true' : 'false')
          );
          applyFilters();
        });
      });
    }
  };
}
