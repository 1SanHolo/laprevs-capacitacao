import { findLessonContext, getLicaoById } from '../content.js';
import { getModuleProgress } from '../progress.js';
import {
  getProgress,
  getQuizBestScore,
  saveQuizScore,
  toggleLessonCompleted
} from '../storage.js';
import {
  appendFormattedText,
  createProgressBarElement,
  el,
  getTrilhaStyleVars,
  renderErrorState
} from '../ui.js';

function formatIsoDateBR(isoDate) {
  if (typeof isoDate !== 'string' || !isoDate.trim()) return '';
  const trimmed = isoDate.trim();
  const dateOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    return `${d}/${m}/${y}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  return new Intl.DateTimeFormat('pt-BR').format(parsed);
}

function isValidYoutubeId(videoId) {
  return typeof videoId === 'string' && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId.trim());
}

function buildVideoSection(licao) {
  const rawId = typeof licao?.videoId === 'string' ? licao.videoId.trim() : '';

  if (!rawId || !isValidYoutubeId(rawId)) {
    return el(
      'div',
      {
        className: 'video-placeholder-banner',
        role: 'region',
        'aria-label': 'Área do vídeo'
      },
      [el('p', { className: 'video-placeholder-label', textContent: 'Vídeo em produção' })]
    );
  }

  const videoId = rawId;
  const box = el('div', {
    className: 'video-box',
    role: 'region',
    'aria-label': `Vídeo da lição: ${licao.titulo}`
  });

  const thumbImg = el('img', {
    className: 'video-thumb-img',
    src: `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`,
    alt: `Miniatura do vídeo: ${licao.titulo}`
  });

  const playBadge = el('span', {
    className: 'video-play-badge',
    textContent: '▶ Assistir vídeo'
  });

  const playBtn = el(
    'button',
    {
      type: 'button',
      className: 'video-thumb-btn',
      'aria-label': `Reproduzir vídeo: ${licao.titulo}`
    },
    [thumbImg, playBadge]
  );

  thumbImg.addEventListener('error', () => {
    box.replaceChildren(
      el('p', {
        className: 'video-placeholder-label',
        textContent: 'Vídeo indisponível sem internet. Leia o resumo abaixo.'
      })
    );
  });

  playBtn.addEventListener('click', () => {
    const iframe = el('iframe', {
      src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1`,
      title: `Vídeo: ${licao.titulo}`,
      allow: 'autoplay; encrypted-media; fullscreen',
      allowfullscreen: true
    });
    box.replaceChildren(iframe);
  });

  box.appendChild(playBtn);
  return box;
}

function buildResumoSection(resumo) {
  if (!Array.isArray(resumo) || resumo.length === 0) return null;

  const section = el('section', { 'aria-labelledby': 'resumo-titulo' }, [
    el('h2', { id: 'resumo-titulo', textContent: 'Resumo' })
  ]);

  let hasContent = false;

  for (const bloco of resumo) {
    if (typeof bloco === 'string') {
      if (!bloco.trim()) continue;
      const p = el('p');
      appendFormattedText(p, bloco);
      section.appendChild(p);
      hasContent = true;
      continue;
    }

    if (!bloco || typeof bloco !== 'object') continue;

    if (bloco.tipo === 'lista') {
      const rawItens = Array.isArray(bloco.conteudo)
        ? bloco.conteudo
        : typeof bloco.conteudo === 'string'
          ? [bloco.conteudo]
          : [];
      const itens = rawItens.filter((item) => String(item ?? '').trim() !== '');
      if (itens.length === 0) continue;
      const ul = el('ul');
      for (const item of itens) {
        const li = el('li');
        appendFormattedText(li, item);
        ul.appendChild(li);
      }
      section.appendChild(ul);
      hasContent = true;
    } else {
      const text = String(bloco.conteudo ?? '');
      if (!text.trim()) continue;
      const p = el('p');
      appendFormattedText(p, text);
      section.appendChild(p);
      hasContent = true;
    }
  }

  return hasContent ? section : null;
}

function buildPegadinhasSection(pegadinhas) {
  if (!Array.isArray(pegadinhas) || pegadinhas.length === 0) return null;

  const itens = pegadinhas.filter((item) => String(item ?? '').trim() !== '');
  if (itens.length === 0) return null;

  const ul = el('ul', { style: 'margin-bottom: 0;' });
  for (const item of itens) {
    const li = el('li');
    appendFormattedText(li, item);
    ul.appendChild(li);
  }

  return el(
    'section',
    {
      className: 'pegadinhas-box',
      'aria-labelledby': 'pegadinhas-titulo'
    },
    [el('h2', { id: 'pegadinhas-titulo', textContent: 'Pegadinhas' }), ul]
  );
}

function buildTranscricaoSection(transcricao) {
  if (typeof transcricao !== 'string' || !transcricao.trim()) return null;

  const body = el('div', { className: 'transcript-body' });
  const paragraphs = transcricao.split(/\n{2,}/);
  paragraphs.forEach((part, idx) => {
    const p = el('p', {
      style: idx === 0 ? 'margin-top: 0.875rem; margin-bottom: 0.75rem;' : 'margin-bottom: 0.75rem;'
    });
    appendFormattedText(p, part.trim());
    body.appendChild(p);
  });
  if (body.lastElementChild) {
    body.lastElementChild.style.marginBottom = '0';
  }

  return el('details', { className: 'transcript-details' }, [
    el('summary', { className: 'transcript-summary' }, [
      el('span', { textContent: 'Transcrição da lição' }),
      el('span', { 'aria-hidden': 'true', textContent: '▾' })
    ]),
    body
  ]);
}

function getValidQuizQuestions(licao) {
  if (!Array.isArray(licao?.quiz)) return [];
  return licao.quiz.filter(
    (q) =>
      q &&
      typeof q.enunciado === 'string' &&
      q.enunciado.trim() !== '' &&
      Array.isArray(q.opcoes) &&
      q.opcoes.length > 0
  );
}

function buildQuizSection(licao, onBestScoreUpdate) {
  const questions = getValidQuizQuestions(licao);
  if (questions.length === 0) return null;

  const quizHeader = el('div', { className: 'quiz-header' }, [
    el('h2', { id: 'mini-quiz-titulo', style: 'margin: 0;', textContent: 'Mini-quiz' })
  ]);
  const bestScoreBadge = el('span', { className: 'badge badge-a-fazer' });
  const syncBestBadge = (best) => {
    if (best) {
      bestScoreBadge.textContent = `Melhor nota: ${best.score}/${best.total}`;
      if (!bestScoreBadge.isConnected) {
        quizHeader.appendChild(bestScoreBadge);
      }
    } else {
      bestScoreBadge.remove();
    }
  };
  syncBestBadge(getQuizBestScore(licao.id));

  const body = el('div', { className: 'stack-md' });
  const resultLiveRegion = el('div', {
    className: 'sr-only',
    role: 'status',
    'aria-live': 'polite'
  });

  const section = el(
    'section',
    {
      className: 'quiz-section stack-md',
      'aria-labelledby': 'mini-quiz-titulo'
    },
    [quizHeader, body, resultLiveRegion]
  );

  let currentIndex = 0;
  let score = 0;

  const renderResult = () => {
    const total = questions.length;
    const savedBest = saveQuizScore(licao.id, score, total);
    syncBestBadge(savedBest);
    if (typeof onBestScoreUpdate === 'function') {
      onBestScoreUpdate(savedBest);
    }

    const resultText = `Resultado: você acertou ${score} de ${total} questões.`;
    const resultHeading = el('p', {
      className: 'quiz-question-text',
      tabindex: '-1',
      textContent: resultText
    });

    const resultBox = el(
      'div',
      {
        className: 'stack-md'
      },
      [
        resultHeading,
        savedBest
          ? el('p', {
              className: 'muted',
              style: 'margin: 0;',
              textContent: `Melhor nota salva nesta lição: ${savedBest.score}/${savedBest.total}.`
            })
          : null,
        el('div', { className: 'btn-group' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-secondary',
            textContent: 'Refazer',
            onClick: () => {
              currentIndex = 0;
              score = 0;
              renderQuestion(true);
            }
          })
        ])
      ]
    );

    body.replaceChildren(resultBox);
    resultLiveRegion.textContent = resultText;
    resultHeading.focus({ preventScroll: true });
  };

  const renderQuestion = (shouldFocus = false) => {
    resultLiveRegion.textContent = '';
    const q = questions[currentIndex];
    const total = questions.length;
    const opcoes = Array.isArray(q.opcoes) ? q.opcoes : [];
    const corretaIndex = Number(q.correta);

    const counter = el('p', {
      className: 'quiz-progress-text',
      style: 'margin: 0;',
      tabindex: '-1',
      textContent: `Questão ${currentIndex + 1} de ${total}`
    });

    const enunciado = el('p', { className: 'quiz-question-text' });
    appendFormattedText(enunciado, q.enunciado || '');

    const optionsWrap = el('div', {
      className: 'quiz-options',
      role: 'group',
      'aria-label': `Opções da questão ${currentIndex + 1}`
    });

    const feedbackRegion = el('div', {
      'aria-live': 'polite',
      role: 'status'
    });

    const nextActionWrap = el('div', { className: 'btn-group' });
    let answered = false;

    const optionButtons = opcoes.map((opcaoText, optIndex) => {
      const letter = String.fromCharCode(65 + optIndex);
      const labelSpan = el('span');
      labelSpan.appendChild(document.createTextNode(`${letter}) `));
      appendFormattedText(labelSpan, opcaoText);

      const statusTag = el('span', { className: 'sr-only' });

      const btn = el(
        'button',
        {
          type: 'button',
          className: 'quiz-option-btn'
        },
        [labelSpan, statusTag]
      );

      btn.addEventListener('keydown', (event) => {
        if (answered) return;
        let targetIndex = -1;
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
          targetIndex = (optIndex + 1) % optionButtons.length;
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
          targetIndex = (optIndex - 1 + optionButtons.length) % optionButtons.length;
        } else if (event.key === 'Home') {
          targetIndex = 0;
        } else if (event.key === 'End') {
          targetIndex = optionButtons.length - 1;
        }
        if (targetIndex !== -1) {
          event.preventDefault();
          optionButtons[targetIndex].focus();
        }
      });

      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;

        const isRight = optIndex === corretaIndex;
        if (isRight) {
          score += 1;
        }

        optionButtons.forEach((otherBtn, idx) => {
          otherBtn.disabled = true;
          if (idx === corretaIndex) {
            otherBtn.classList.add('is-correct');
            otherBtn.lastChild.textContent = 'Correta';
            otherBtn.lastChild.className = 'badge badge-concluido';
          } else if (idx === optIndex && !isRight) {
            otherBtn.classList.add('is-wrong');
            otherBtn.lastChild.textContent = 'Incorreta';
            otherBtn.lastChild.className = 'badge badge-a-fazer';
          }
        });

        const feedbackCard = el('div', {
          className: `quiz-feedback ${isRight ? 'is-correct' : 'is-wrong'}`
        });
        const feedbackTitle = el('strong', {
          textContent: isRight ? 'Correto! ' : 'Resposta incorreta. '
        });
        feedbackCard.appendChild(feedbackTitle);
        if (q.explicacao) {
          appendFormattedText(feedbackCard, q.explicacao);
        }
        feedbackRegion.replaceChildren(feedbackCard);

        const isLast = currentIndex >= total - 1;
        const nextBtn = el('button', {
          type: 'button',
          className: 'btn btn-primary',
          textContent: isLast ? 'Ver resultado' : 'Próxima questão',
          onClick: () => {
            if (isLast) {
              renderResult();
            } else {
              currentIndex += 1;
              renderQuestion(true);
            }
          }
        });
        nextActionWrap.replaceChildren(nextBtn);
      });

      optionsWrap.appendChild(btn);
      return btn;
    });

    body.replaceChildren(counter, enunciado, optionsWrap, feedbackRegion, nextActionWrap);
    if (shouldFocus) {
      counter.focus({ preventScroll: true });
    }
  };

  renderQuestion(false);
  return section;
}

function buildSidebarList(modulo, currentId, completedSet) {
  const ol = el('ol', { className: 'lesson-list', id: 'lesson-sidebar-list' });
  (modulo.licoes || []).forEach((item, idx) => {
    const active = item.id === currentId;
    const done = completedSet.has(item.id);
    const link = el(
      'a',
      {
        className: `lesson-item-link ${active ? 'is-active' : ''}`,
        href: `#/licao/${encodeURIComponent(item.id)}`,
        'aria-current': active ? 'page' : null
      },
      [
        el('span', { className: 'lesson-item-title' }, [
          el('span', {
            className: `lesson-check ${done ? 'is-done' : ''}`,
            'aria-hidden': 'true',
            textContent: done ? '✓' : String(idx + 1)
          }),
          el('span', { textContent: item.titulo })
        ])
      ]
    );
    ol.appendChild(el('li', {}, [link]));
  });
  return ol;
}

export async function renderLicao(params) {
  const context = await findLessonContext(params.id);
  if (!context) {
    return {
      title: 'Lição não encontrada — LAPREVS',
      html: renderErrorState('A lição solicitada não foi encontrada.')
    };
  }

  const licao = await getLicaoById(params.id);
  const { trilha, modulo, prevLicao, nextLicao } = context;
  const trilhaStyle = getTrilhaStyleVars(trilha);
  const completedSet = new Set(getProgress().completedLessons);
  const completed = completedSet.has(licao.id);
  const modStats = getModuleProgress(modulo, completedSet);

  const root = el('div', { className: 'stack-md', style: trilhaStyle });

  // Breadcrumb
  const breadcrumb = el('nav', { className: 'breadcrumb', 'aria-label': 'Caminho de navegação' }, [
    el('a', { href: '#/trilhas', textContent: 'Trilhas' }),
    el('span', { 'aria-hidden': 'true', textContent: '/' }),
    el('a', { href: `#/trilha/${encodeURIComponent(trilha.id)}`, textContent: trilha.titulo }),
    el('span', { 'aria-hidden': 'true', textContent: '/' }),
    el('a', {
      href: `#/modulo/${encodeURIComponent(trilha.id)}/${encodeURIComponent(modulo.id)}`,
      textContent: modulo.titulo
    }),
    el('span', { 'aria-hidden': 'true', textContent: '/' }),
    el('span', { 'aria-current': 'page', textContent: licao.titulo })
  ]);
  root.appendChild(breadcrumb);

  // Barra mobile com botão "Lições"
  const toggleSidebarBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary',
    id: 'toggle-lessons-btn',
    'aria-expanded': 'false',
    'aria-controls': 'lesson-sidebar-panel',
    textContent: 'Lições'
  });

  root.appendChild(
    el('div', { className: 'lesson-mobile-bar' }, [
      toggleSidebarBtn,
      el('span', { className: 'badge badge-trilha', textContent: trilha.titulo })
    ])
  );

  // Sidebar de lições do módulo
  const closeSidebarBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary lesson-sidebar-close',
    id: 'close-lessons-btn',
    'aria-label': 'Fechar lista de lições',
    textContent: 'Fechar'
  });

  const modProgressContainer = el('div', {
    id: 'lesson-module-progress',
    style: 'margin-bottom: 0.875rem;'
  }, [createProgressBarElement(modStats, `Progresso no módulo ${modulo.titulo}`)]);

  let sidebarListEl = buildSidebarList(modulo, licao.id, completedSet);

  const sidebar = el(
    'aside',
    {
      id: 'lesson-sidebar-panel',
      className: 'lesson-sidebar',
      'aria-label': 'Lições do módulo'
    },
    [
      el('div', { className: 'lesson-sidebar-header' }, [
        el('h2', { style: 'margin: 0; font-size: 1.05rem;', textContent: modulo.titulo }),
        closeSidebarBtn
      ]),
      modProgressContainer,
      sidebarListEl
    ]
  );

  const setSidebarOpen = (open) => {
    sidebar.classList.toggle('is-open', open);
    toggleSidebarBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      closeSidebarBtn.focus();
    } else {
      toggleSidebarBtn.focus();
    }
  };

  toggleSidebarBtn.addEventListener('click', () => {
    setSidebarOpen(!sidebar.classList.contains('is-open'));
  });
  closeSidebarBtn.addEventListener('click', () => setSidebarOpen(false));

  // Conteúdo principal da lição (rolagem única na ordem especificada)
  const article = el('article', { className: 'card stack-lg' });

  // 1) Cabeçalho (título, fonte, selo "Em revisão" se status === "rascunho", data da revisão)
  const headerBadges = el('div', { style: 'display: flex; flex-wrap: wrap; gap: 0.4rem;' }, [
    el('span', { className: 'badge badge-trilha', textContent: trilha.titulo }),
    licao.duracao
      ? el('span', { className: 'badge badge-a-fazer', textContent: licao.duracao })
      : null,
    licao.status === 'rascunho'
      ? el('span', { className: 'badge badge-em-andamento', textContent: 'Em revisão' })
      : null
  ]);

  const hasQuiz = getValidQuizQuestions(licao).length > 0;
  const headerTopRow = el('div', { className: 'card-header-row' }, [headerBadges]);
  const headerQuizBadge = el('span', { className: 'badge badge-concluido' });
  const syncHeaderQuizBadge = (best) => {
    if (best && hasQuiz) {
      headerQuizBadge.textContent = `Quiz: ${best.score}/${best.total}`;
      if (!headerQuizBadge.isConnected) {
        headerTopRow.appendChild(headerQuizBadge);
      }
    } else {
      headerQuizBadge.remove();
    }
  };
  syncHeaderQuizBadge(getQuizBestScore(licao.id));

  const metaList = el('div', { className: 'lesson-meta-list' });
  if (typeof licao.fonte === 'string' && licao.fonte.trim()) {
    const fonteSpan = el('span');
    fonteSpan.appendChild(el('strong', { textContent: 'Fonte: ' }));
    appendFormattedText(fonteSpan, licao.fonte.trim());
    metaList.appendChild(fonteSpan);
  }
  if (typeof licao.revisadoEm === 'string' && licao.revisadoEm.trim()) {
    const revSpan = el('span');
    revSpan.appendChild(el('strong', { textContent: 'Revisão: ' }));
    revSpan.appendChild(document.createTextNode(formatIsoDateBR(licao.revisadoEm)));
    metaList.appendChild(revSpan);
  }

  const lessonHeader = el('header', { className: 'stack-md' }, [
    headerTopRow,
    el('h1', { style: 'margin-bottom: 0;', textContent: licao.titulo }),
    metaList.childNodes.length > 0 ? metaList : null
  ]);
  article.appendChild(lessonHeader);

  // 2) Vídeo
  article.appendChild(buildVideoSection(licao));

  // 3) Resumo
  const resumoSection = buildResumoSection(licao.resumo);
  if (resumoSection) article.appendChild(resumoSection);

  // 4) Caixa "Pegadinhas"
  const pegadinhasSection = buildPegadinhasSection(licao.pegadinhas);
  if (pegadinhasSection) article.appendChild(pegadinhasSection);

  // 5) Transcrição recolhível
  const transcricaoSection = buildTranscricaoSection(licao.transcricao);
  if (transcricaoSection) article.appendChild(transcricaoSection);

  // 6) Mini-quiz
  const quizSection = buildQuizSection(licao, (best) => {
    syncHeaderQuizBadge(best);
  });
  if (quizSection) article.appendChild(quizSection);

  // 7) Botões Anterior / Próxima
  const navFooter = el('nav', { className: 'lesson-nav-footer', 'aria-label': 'Navegação entre lições' }, [
    prevLicao
      ? el('a', {
          className: 'btn btn-secondary',
          href: `#/licao/${encodeURIComponent(prevLicao.id)}`,
          textContent: '← Anterior'
        })
      : el('span', {
          className: 'btn btn-secondary',
          'aria-disabled': 'true',
          textContent: '← Anterior'
        }),
    nextLicao
      ? el('a', {
          className: 'btn btn-primary',
          href: `#/licao/${encodeURIComponent(nextLicao.id)}`,
          textContent: 'Próxima →'
        })
      : el('a', {
          className: 'btn btn-secondary',
          href: `#/modulo/${encodeURIComponent(trilha.id)}/${encodeURIComponent(modulo.id)}`,
          textContent: 'Voltar ao módulo'
        })
  ]);
  article.appendChild(navFooter);

  // 8) Botão "Marcar como concluída"
  const liveRegion = el('span', {
    id: 'lesson-status-live',
    className: 'sr-only',
    'aria-live': 'polite'
  });

  const completeBtn = el('button', {
    type: 'button',
    id: 'toggle-complete-btn',
    className: `btn ${completed ? 'btn-success' : 'btn-primary'}`,
    'aria-pressed': completed ? 'true' : 'false',
    textContent: completed ? '✓ Lição concluída' : 'Marcar como concluída'
  });

  completeBtn.addEventListener('click', () => {
    const { completed: nowDone } = toggleLessonCompleted(licao.id);
    completeBtn.setAttribute('aria-pressed', nowDone ? 'true' : 'false');
    completeBtn.className = `btn ${nowDone ? 'btn-success' : 'btn-primary'}`;
    completeBtn.textContent = nowDone ? '✓ Lição concluída' : 'Marcar como concluída';
    liveRegion.textContent = nowDone
      ? 'Lição marcada como concluída.'
      : 'Lição desmarcada como concluída.';

    const updatedSet = new Set(getProgress().completedLessons);
    const nextListEl = buildSidebarList(modulo, licao.id, updatedSet);
    sidebarListEl.replaceWith(nextListEl);
    sidebarListEl = nextListEl;

    const updatedStats = getModuleProgress(modulo, updatedSet);
    modProgressContainer.replaceChildren(
      createProgressBarElement(updatedStats, `Progresso no módulo ${modulo.titulo}`)
    );
  });

  article.appendChild(el('div', { className: 'btn-group' }, [completeBtn, liveRegion]));

  root.appendChild(el('div', { className: 'lesson-layout' }, [sidebar, article]));

  return {
    title: `${licao.titulo} — ${modulo.titulo} — LAPREVS`,
    element: root
  };
}
