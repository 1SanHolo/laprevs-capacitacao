import { bindProfileForm, renderProfileFields } from '../components/profileForm.js';
import { getEventos, getTrilhas } from '../content.js';
import { getOverallProgress, getTrilhaProgress } from '../progress.js';
import { getTrilhaIdForProjeto } from '../projetos.js';
import {
  getProfile,
  getProgress,
  saveProfile,
  setProjectFromEvent,
  skipWelcome
} from '../storage.js';
import {
  escapeHtml,
  getTrilhaStyleVars,
  renderProgressBar,
  renderStatusBadge
} from '../ui.js';

function parseLocalDate(isoDate) {
  const [year, month, day] = String(isoDate).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatLocalDateBR(isoDate) {
  const date = parseLocalDate(isoDate);
  return new Intl.DateTimeFormat('pt-BR').format(date);
}

function getCountdownInfo(dataInicio, dataFim) {
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startLocal = parseLocalDate(dataInicio);
  const endLocal = parseLocalDate(dataFim);

  if (todayLocal < startLocal) {
    const diffDays = Math.round((startLocal - todayLocal) / 86400000);
    return {
      label: diffDays === 1 ? 'Falta 1 dia' : `Faltam ${diffDays} dias`,
      modifier: 'badge-countdown'
    };
  }

  if (todayLocal <= endLocal) {
    return {
      label: 'Acontecendo agora',
      modifier: 'badge-countdown--agora'
    };
  }

  return {
    label: 'Encerrado',
    modifier: 'badge-countdown--encerrado'
  };
}

function renderWelcomeHtml() {
  return `
    <div class="stack-lg">
      <section class="hero-banner">
        <span class="hero-eyebrow">LAPREVS · UFMS</span>
        <h1>Boas-vindas à capacitação</h1>
        <p>
          Responda rápido para organizarmos suas trilhas de estudo para os Itinerantes da Justiça Federal.
        </p>
      </section>

      <section class="card">
        <form id="boas-vindas-form" class="stack-lg" novalidate>
          ${renderProfileFields({ idPrefix: 'boas-vindas' })}

          <p id="boas-vindas-feedback" class="muted" aria-live="polite" style="margin: 0;"></p>

          <div class="btn-group" style="align-items: center;">
            <button type="submit" class="btn btn-primary">Continuar</button>
            <a href="#/" id="boas-vindas-pular" class="btn-link">Pular por enquanto</a>
          </div>
        </form>
      </section>
    </div>
  `;
}

function renderEventosSection(eventos, trilhasById) {
  if (!eventos.length) return '';

  const cards = eventos
    .map((evento) => {
      const countdown = getCountdownInfo(evento.dataInicio, evento.dataFim);
      const trilhaId = getTrilhaIdForProjeto(evento.projeto);
      const trilha = trilhasById.get(trilhaId);
      const trilhaStyle = getTrilhaStyleVars(trilha);
      const periodo = `${formatLocalDateBR(evento.dataInicio)} a ${formatLocalDateBR(evento.dataFim)}`;

      return `
        <article class="card event-card" style="${trilhaStyle}">
          <div class="stack-md">
            <div class="card-header-row">
              <span class="badge badge-trilha">${escapeHtml(evento.titulo)}</span>
              <span class="badge ${escapeHtml(countdown.modifier)}">${escapeHtml(countdown.label)}</span>
            </div>
            <div>
              <h3 style="margin-bottom: 0.4rem;">${escapeHtml(evento.titulo)}</h3>
              <div class="event-meta">
                <span><strong>Local:</strong> ${escapeHtml(evento.local)}</span>
                <span><strong>Datas:</strong> ${escapeHtml(periodo)}</span>
              </div>
            </div>
          </div>
          <div>
            <button
              type="button"
              class="btn btn-primary"
              data-evento-projeto="${escapeHtml(evento.projeto)}"
            >
              Estudar para este Itinerante
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  return `
    <section aria-labelledby="eventos-titulo" class="stack-md">
      <h2 id="eventos-titulo" style="margin: 0;">Próximos Itinerantes</h2>
      <div class="grid-cards">
        ${cards}
      </div>
    </section>
  `;
}

async function renderDashboardHtml() {
  const [trilhas, eventos] = await Promise.all([getTrilhas(), getEventos()]);
  const trilhasById = new Map(trilhas.map((t) => [t.id, t]));
  const completedSet = new Set(getProgress().completedLessons);
  const overall = getOverallProgress(trilhas);

  const trilhasCards = trilhas
    .map((trilha) => {
      const stats = getTrilhaProgress(trilha, completedSet);
      return `
        <article class="card card-trilha" style="${getTrilhaStyleVars(trilha)}">
          <div>
            <div class="card-header-row">
              <span class="badge badge-trilha">${escapeHtml(trilha.titulo)}</span>
              ${renderStatusBadge(stats.status, stats.label)}
            </div>
            <h3 style="margin-top: 0.75rem;">${escapeHtml(trilha.titulo)}</h3>
            <p class="muted">${escapeHtml(trilha.descricao)}</p>
          </div>
          <div class="stack-md">
            ${renderProgressBar(stats, `Progresso em ${trilha.titulo}`)}
            <a class="btn btn-secondary" href="#/trilha/${encodeURIComponent(trilha.id)}">
              Acessar trilha
            </a>
          </div>
        </article>
      `;
    })
    .join('');

  return `
    <div class="stack-lg">
      <section class="hero-banner">
        <span class="hero-eyebrow">LAPREVS · UFMS</span>
        <h1>Capacitação para Itinerantes da Justiça Federal</h1>
        <p>
          Ambiente de estudos da Liga Acadêmica de Prática Jurídica em Seguridade Social
          para preparação dos atendimentos itinerantes.
        </p>
        <div class="btn-group">
          <a class="btn btn-secondary" href="#/trilhas">Explorar trilhas</a>
          <a class="btn btn-secondary" href="#/consulta">Consulta rápida</a>
          <a class="btn btn-secondary" href="#/simulados">Simulados</a>
        </div>
      </section>

      ${renderEventosSection(eventos, trilhasById)}

      <section class="card" aria-labelledby="resumo-geral-titulo">
        <div class="card-header-row">
          <h2 id="resumo-geral-titulo">Seu progresso geral</h2>
          ${renderStatusBadge(overall.status, overall.label)}
        </div>
        ${renderProgressBar(overall, 'Progresso geral na capacitação')}
      </section>

      <section aria-labelledby="trilhas-inicio-titulo" class="stack-md">
        <div class="card-header-row">
          <h2 id="trilhas-inicio-titulo" style="margin: 0;">Trilhas de aprendizagem</h2>
          <a href="#/trilhas">Ver todas as trilhas</a>
        </div>
        <div class="grid-cards grid-cards--3">
          ${trilhasCards}
        </div>
      </section>
    </div>
  `;
}

function bindDashboardActions(root) {
  const eventButtons = root.querySelectorAll('[data-evento-projeto]');
  eventButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const projetoId = btn.dataset.eventoProjeto;
      setProjectFromEvent(projetoId);
      const trilhaId = getTrilhaIdForProjeto(projetoId);
      window.location.hash = `#/trilha/${encodeURIComponent(trilhaId)}`;
    });
  });
}

export async function renderHome() {
  const profile = getProfile();

  if (!profile) {
    return {
      title: 'Boas-vindas — LAPREVS Capacitação',
      html: renderWelcomeHtml(),
      onMount(root) {
        const form = root.querySelector('#boas-vindas-form');
        const skipLink = root.querySelector('#boas-vindas-pular');

        const showDashboard = async () => {
          document.title = 'Início — LAPREVS Capacitação';
          root.innerHTML = await renderDashboardHtml();
          bindDashboardActions(root);
          window.scrollTo(0, 0);
        };

        bindProfileForm(form, {
          idPrefix: 'boas-vindas',
          requireFields: true,
          onSubmit(data) {
            saveProfile(data);
            showDashboard();
          }
        });

        if (skipLink) {
          skipLink.addEventListener('click', (event) => {
            event.preventDefault();
            skipWelcome();
            showDashboard();
          });
        }
      }
    };
  }

  return {
    title: 'Início — LAPREVS Capacitação',
    html: await renderDashboardHtml(),
    onMount: bindDashboardActions
  };
}
