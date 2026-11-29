import { getModulo } from '../content.js';
import { getModuleProgress } from '../progress.js';
import { getAllQuizBestScores, getProgress } from '../storage.js';
import {
  createProgressBarElement,
  createStatusBadge,
  el,
  getTrilhaStyleVars,
  renderErrorState
} from '../ui.js';

export async function renderModulo(params) {
  const result = await getModulo(params.trilha, params.modulo);
  if (!result) {
    return {
      title: 'Módulo não encontrado — LAPREVS',
      html: renderErrorState('O módulo solicitado não foi encontrado.')
    };
  }

  const { trilha, modulo } = result;
  const completedSet = new Set(getProgress().completedLessons);
  const quizScores = getAllQuizBestScores();
  const modStats = getModuleProgress(modulo, completedSet);
  const trilhaStyle = getTrilhaStyleVars(trilha);

  const root = el('div', { className: 'stack-lg', style: trilhaStyle });

  root.appendChild(
    el('nav', { className: 'breadcrumb', 'aria-label': 'Caminho de navegação' }, [
      el('a', { href: '#/', textContent: 'Início' }),
      el('span', { 'aria-hidden': 'true', textContent: '/' }),
      el('a', { href: '#/trilhas', textContent: 'Trilhas' }),
      el('span', { 'aria-hidden': 'true', textContent: '/' }),
      el('a', { href: `#/trilha/${encodeURIComponent(trilha.id)}`, textContent: trilha.titulo }),
      el('span', { 'aria-hidden': 'true', textContent: '/' }),
      el('span', { 'aria-current': 'page', textContent: modulo.titulo })
    ])
  );

  root.appendChild(
    el('section', { className: 'card card-trilha' }, [
      el('div', { className: 'stack-md' }, [
        el('div', { className: 'card-header-row' }, [
          el('span', { className: 'badge badge-trilha', textContent: trilha.titulo }),
          createStatusBadge(modStats.status, modStats.label)
        ]),
        el('div', {}, [
          el('h1', { textContent: modulo.titulo }),
          el('p', { className: 'muted', textContent: modulo.descricao })
        ]),
        createProgressBarElement(modStats, `Progresso em ${modulo.titulo}`)
      ])
    ])
  );

  const lessonList = el('ol', { className: 'lesson-list' });
  (modulo.licoes || []).forEach((licao, index) => {
    const done = completedSet.has(licao.id);
    const quizBest = quizScores[licao.id];

    const titleWrap = el('span', {}, [
      el('strong', { textContent: licao.titulo }),
      licao.duracao ? el('br') : null,
      licao.duracao ? el('small', { className: 'muted', textContent: licao.duracao }) : null
    ]);

    const badgesWrap = el('span', { className: 'lesson-item-badges' }, [
      quizBest
        ? el('span', {
            className: 'badge badge-em-andamento',
            textContent: `Quiz: ${quizBest.score}/${quizBest.total}`
          })
        : null,
      el('span', {
        className: `badge ${done ? 'badge-concluido' : 'badge-a-fazer'}`,
        textContent: done ? 'Concluída' : 'Abrir'
      })
    ]);

    const link = el(
      'a',
      {
        className: 'lesson-item-link',
        href: `#/licao/${encodeURIComponent(licao.id)}`
      },
      [
        el('span', { className: 'lesson-item-title' }, [
          el('span', {
            className: `lesson-check ${done ? 'is-done' : ''}`,
            'aria-hidden': 'true',
            textContent: done ? '✓' : String(index + 1)
          }),
          titleWrap
        ]),
        badgesWrap
      ]
    );

    lessonList.appendChild(el('li', {}, [link]));
  });

  root.appendChild(
    el('section', { className: 'card stack-md', 'aria-labelledby': 'lista-licoes-titulo' }, [
      el('h2', { id: 'lista-licoes-titulo', textContent: 'Lições do módulo' }),
      lessonList
    ])
  );

  return {
    title: `${modulo.titulo} — ${trilha.titulo} — LAPREVS`,
    element: root
  };
}
