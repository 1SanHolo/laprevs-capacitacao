import { getCasoSimuladoById, getCasosSimulado } from '../content.js';
import {
  getAllSimuladoProgress,
  getProfile,
  getSimuladoProgress,
  saveSimuladoAttempt
} from '../storage.js';
import {
  appendFormattedText,
  el,
  formatIsoDateBR,
  renderErrorState
} from '../ui.js';

const PROJETO_FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'caminho-do-acordo', label: 'Caminho do Acordo' },
  { id: 'jefi', label: 'JEFI' },
  { id: 'pop-rua', label: 'Pop Rua' }
];

const PROJETO_LABELS = {
  'caminho-do-acordo': 'Caminho do Acordo',
  jefi: 'JEFI',
  'pop-rua': 'Pop Rua'
};

const NIVEL_FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: '1', label: 'Nível 1' },
  { id: '2', label: 'Nível 2' },
  { id: '3', label: 'Nível 3' }
];

const ETAPA_LABELS = {
  cacaErros: 'Caça-erros',
  montarPasta: 'Montar pasta',
  multipla: 'Múltipla escolha'
};

function normalizeProjetos(projeto) {
  if (Array.isArray(projeto)) {
    return projeto.filter((p) => typeof p === 'string' && p.trim() !== '');
  }
  if (typeof projeto === 'string' && projeto.trim() !== '') {
    return [projeto.trim()];
  }
  return [];
}

function createProjetoBadges(projeto) {
  const list = normalizeProjetos(projeto);
  return list.map((id) =>
    el('span', {
      className: 'badge badge-trilha',
      textContent: PROJETO_LABELS[id] || id
    })
  );
}

function buildReferenciaLink(referencia) {
  if (!referencia || typeof referencia !== 'object') return null;
  const id = typeof referencia.id === 'string' ? referencia.id.trim() : '';
  if (!id) return null;

  let href = '';
  if (referencia.tipo === 'licao') {
    href = `#/licao/${encodeURIComponent(id)}`;
  } else if (referencia.tipo === 'consulta') {
    href = `#/consulta/${encodeURIComponent(id)}`;
  } else {
    return null;
  }

  return el('a', {
    className: 'btn btn-secondary',
    href,
    textContent: 'Revisar o conteúdo'
  });
}

function createDocumentCard(doc, { interactive = false, onFieldToggle = null } = {}) {
  const fieldsContainer = interactive
    ? el('div', { className: 'simulado-doc-fields', role: 'group', 'aria-label': `Campos de ${doc.titulo || 'documento'}` })
    : el('dl', { className: 'simulado-doc-dl' });

  const fieldButtons = new Map();

  for (const campo of doc.campos || []) {
    if (!campo || !campo.id) continue;

    if (interactive) {
      const statusBadge = el('span', { className: 'simulado-campo-status sr-only' });
      const btn = el(
        'button',
        {
          type: 'button',
          className: 'simulado-campo-btn',
          'aria-pressed': 'false'
        },
        [
          el('span', { className: 'simulado-campo-text' }, [
            el('span', { className: 'simulado-campo-rotulo', textContent: campo.rotulo || campo.id }),
            el('span', { className: 'simulado-campo-valor' })
          ]),
          statusBadge
        ]
      );
      appendFormattedText(btn.querySelector('.simulado-campo-valor'), campo.valor ?? '');

      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        const nextPressed = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', nextPressed ? 'true' : 'false');
        btn.classList.toggle('is-selected', nextPressed);
        if (typeof onFieldToggle === 'function') {
          onFieldToggle(campo.id, nextPressed);
        }
      });

      fieldButtons.set(campo.id, { btn, statusBadge, campo });
      fieldsContainer.appendChild(btn);
    } else {
      const dd = el('dd', { className: 'simulado-doc-dd' });
      appendFormattedText(dd, campo.valor ?? '');
      fieldsContainer.appendChild(
        el('div', { className: 'simulado-doc-row' }, [
          el('dt', { className: 'simulado-doc-dt', textContent: campo.rotulo || campo.id }),
          dd
        ])
      );
    }
  }

  const card = el('article', { className: 'simulado-doc-card stack-md' }, [
    el('div', { className: 'simulado-doc-header' }, [
      el('span', {
        className: 'simulado-ficticio-selo',
        textContent: 'DOCUMENTO FICTÍCIO · USO EDUCACIONAL'
      }),
      doc.tipo ? el('span', { className: 'badge badge-a-fazer', textContent: doc.tipo }) : null
    ]),
    el('h3', { className: 'simulado-doc-title', textContent: doc.titulo || 'Documento fictício' }),
    fieldsContainer
  ]);

  return { card, fieldButtons };
}

function buildLibraryCards(casos, progressMap, onResetFilters) {
  if (!casos.length) {
    return el('section', { className: 'card empty-state stack-md' }, [
      el('div', {}, [
        el('h2', { style: 'margin-bottom: 0.35rem;', textContent: 'Nenhum caso encontrado' }),
        el('p', {
          className: 'muted',
          style: 'margin-bottom: 0;',
          textContent: onResetFilters
            ? 'Nenhum caso corresponde aos filtros selecionados.'
            : 'A pasta casos/ ainda não possui casos registrados.'
        })
      ]),
      onResetFilters
        ? el('div', { className: 'btn-group', style: 'justify-content: center;' }, [
            el('button', {
              type: 'button',
              className: 'btn btn-secondary',
              textContent: 'Mostrar todos os casos',
              onClick: onResetFilters
            })
          ])
        : el('div', { className: 'btn-group', style: 'justify-content: center;' }, [
            el('a', { className: 'btn btn-secondary', href: '#/trilhas', textContent: 'Voltar às trilhas' })
          ])
    ]);
  }

  const grid = el('section', { className: 'grid-cards', 'aria-label': 'Lista de casos de simulado' });

  for (const caso of casos) {
    const progress = progressMap[caso.id];
    const periciaLabel = caso.exigePericia ? 'Exige perícia: Sim' : 'Exige perícia: Não';

    const badgesTop = el('div', { className: 'consulta-badges' }, [
      ...createProjetoBadges(caso.projeto),
      Number.isFinite(Number(caso.nivel))
        ? el('span', { className: 'badge badge-a-fazer', textContent: `Nível ${caso.nivel}` })
        : null,
      caso.status === 'rascunho'
        ? el('span', { className: 'badge badge-em-andamento', textContent: 'Em revisão' })
        : null
    ]);

    const metaRow = el('div', { className: 'consulta-badges' }, [
      el('span', { className: 'badge badge-a-fazer', textContent: periciaLabel }),
      caso.beneficio
        ? el('span', { className: 'badge badge-a-fazer', textContent: caso.beneficio })
        : null,
      progress && Number.isFinite(progress.melhorNota)
        ? el('span', {
            className: 'badge badge-concluido',
            textContent: `Melhor nota: ${progress.melhorNota}%`
          })
        : null
    ]);

    const card = el('article', { className: 'card consulta-card' }, [
      el('div', { className: 'stack-md' }, [
        badgesTop,
        el('div', {}, [
          el('h2', { className: 'consulta-card-title', textContent: caso.titulo || caso.id }),
          caso.descricao
            ? el('p', { className: 'muted consulta-card-resumo', textContent: caso.descricao })
            : null
        ]),
        metaRow
      ]),
      el('a', {
        className: 'btn btn-primary consulta-card-link',
        href: `#/simulado/${encodeURIComponent(caso.id)}`,
        textContent: 'Iniciar simulado →'
      })
    ]);

    grid.appendChild(card);
  }

  return grid;
}

export async function renderSimulados() {
  const casos = await getCasosSimulado();
  const progressMap = getAllSimuladoProgress();
  const profilePriority = getProfile()?.projetoPrioritario || null;

  let activeProjeto = profilePriority || 'todos';
  let activeNivel = 'todos';
  let activeBeneficio = 'todos';

  const beneficios = Array.from(
    new Set(
      casos
        .map((c) => (typeof c.beneficio === 'string' ? c.beneficio.trim() : ''))
        .filter(Boolean)
    )
  );

  const root = el('div', { className: 'stack-lg' });

  root.appendChild(
    el('header', {}, [
      el('h1', { textContent: 'Simulados' }),
      el('p', {
        className: 'muted',
        textContent:
          'Análise prática de documentos fictícios e montagem de pastas para atendimento.'
      })
    ])
  );

  const resultsRegion = el('div', { 'aria-live': 'polite' });

  const createChipGroup = (label, options, getActive, onSelect) => {
    const buttons = new Map();
    const row = el('div', { className: 'chip-row', role: 'group', 'aria-label': `Filtrar por ${label}` });
    for (const opt of options) {
      const btn = el('button', {
        type: 'button',
        className: 'chip-btn',
        'aria-pressed': opt.id === getActive() ? 'true' : 'false',
        textContent: opt.label,
        onClick: () => {
          onSelect(opt.id);
          syncAllChips();
          applyFilters();
        }
      });
      buttons.set(opt.id, btn);
      row.appendChild(btn);
    }
    return {
      groupEl: el('div', { className: 'consulta-filter-group' }, [
        el('span', { className: 'consulta-filter-label', textContent: label }),
        row
      ]),
      sync: () => {
        const current = getActive();
        for (const [id, btn] of buttons.entries()) {
          btn.setAttribute('aria-pressed', id === current ? 'true' : 'false');
        }
      }
    };
  };

  let projetoGroup;
  let nivelGroup;
  let beneficioGroup = null;

  const syncAllChips = () => {
    projetoGroup.sync();
    nivelGroup.sync();
    if (beneficioGroup) beneficioGroup.sync();
  };

  const applyFilters = () => {
    const filtered = casos.filter((caso) => {
      if (activeProjeto !== 'todos') {
        const projetos = normalizeProjetos(caso.projeto);
        if (!projetos.includes(activeProjeto)) return false;
      }
      if (activeNivel !== 'todos') {
        if (String(caso.nivel ?? '') !== activeNivel) return false;
      }
      if (activeBeneficio !== 'todos') {
        if ((caso.beneficio || '').trim() !== activeBeneficio) return false;
      }
      return true;
    });

    const hasActiveFilter =
      activeProjeto !== 'todos' || activeNivel !== 'todos' || activeBeneficio !== 'todos';

    const resetFilters =
      casos.length > 0 && hasActiveFilter
        ? () => {
            activeProjeto = 'todos';
            activeNivel = 'todos';
            activeBeneficio = 'todos';
            syncAllChips();
            applyFilters();
          }
        : null;

    resultsRegion.replaceChildren(buildLibraryCards(filtered, progressMap, resetFilters));
  };

  projetoGroup = createChipGroup(
    'Projeto',
    PROJETO_FILTERS,
    () => activeProjeto,
    (val) => {
      activeProjeto = val;
    }
  );

  nivelGroup = createChipGroup(
    'Nível',
    NIVEL_FILTERS,
    () => activeNivel,
    (val) => {
      activeNivel = val;
    }
  );

  const filterChildren = [projetoGroup.groupEl, nivelGroup.groupEl];

  if (beneficios.length > 0) {
    const beneficioOptions = [
      { id: 'todos', label: 'Todos' },
      ...beneficios.map((b) => ({ id: b, label: b }))
    ];
    beneficioGroup = createChipGroup(
      'Benefício',
      beneficioOptions,
      () => activeBeneficio,
      (val) => {
        activeBeneficio = val;
      }
    );
    filterChildren.push(beneficioGroup.groupEl);
  }

  if (casos.length > 0) {
    root.appendChild(
      el('section', { className: 'card stack-md', 'aria-label': 'Filtros dos simulados' }, filterChildren)
    );
  }

  root.appendChild(resultsRegion);
  applyFilters();

  return {
    title: 'Simulados — LAPREVS Capacitação',
    element: root
  };
}

function buildConsultationPanel(caso, defaultOpen) {
  const relatoParagraph = el('p', { style: 'margin-bottom: 0;' });
  appendFormattedText(relatoParagraph, caso.relato || 'Sem relato cadastrado.');

  const relatoDetails = el(
    'details',
    { className: 'transcript-details', open: defaultOpen ? true : null },
    [
      el('summary', { className: 'transcript-summary' }, [
        el('span', { textContent: 'Relato' }),
        el('span', { 'aria-hidden': 'true', textContent: '▾' })
      ]),
      el('div', { className: 'consulta-details-body' }, [relatoParagraph])
    ]
  );

  const docs = Array.isArray(caso.documentos) ? caso.documentos : [];
  const docsBody = el('div', { className: 'consulta-details-body stack-md' });
  if (docs.length === 0) {
    docsBody.appendChild(
      el('p', { className: 'muted', style: 'margin-bottom: 0;', textContent: 'Nenhum documento.' })
    );
  } else {
    for (const doc of docs) {
      docsBody.appendChild(createDocumentCard(doc, { interactive: false }).card);
    }
  }

  const docsDetails = el(
    'details',
    { className: 'transcript-details', open: defaultOpen ? true : null },
    [
      el('summary', { className: 'transcript-summary' }, [
        el('span', { textContent: 'Documentos' }),
        el('span', { 'aria-hidden': 'true', textContent: '▾' })
      ]),
      docsBody
    ]
  );

  return el(
    'aside',
    { className: 'simulado-consulta-panel stack-md', 'aria-label': 'Painel de consulta do caso' },
    [relatoDetails, docsDetails]
  );
}

function buildCacaErrosStage(etapa, caso, onConfirmed) {
  const docs = Array.isArray(caso.documentos) ? caso.documentos : [];
  const targetDoc = docs.find((d) => d.id === etapa.documentoId) || docs[0] || null;
  const erros = Array.isArray(etapa.erros) ? etapa.erros : [];
  const errorMap = new Map(erros.map((e) => [e.campoId, e.explicacao || '']));
  const semErrosExpected = Boolean(etapa.semErros);

  const selectedFields = new Set();
  let choseNoErrors = false;
  let confirmed = false;

  const confirmBtn = el('button', {
    type: 'button',
    className: 'btn btn-primary',
    disabled: true,
    textContent: 'Confirmar'
  });

  let noErrorsBtn;
  let docUI = null;

  const syncConfirmAvailability = () => {
    if (confirmed) return;
    confirmBtn.disabled = selectedFields.size === 0 && !choseNoErrors;
  };

  if (targetDoc) {
    docUI = createDocumentCard(targetDoc, {
      interactive: true,
      onFieldToggle(campoId, pressed) {
        if (pressed) {
          selectedFields.add(campoId);
          if (choseNoErrors) {
            choseNoErrors = false;
            noErrorsBtn.setAttribute('aria-pressed', 'false');
            noErrorsBtn.classList.remove('is-selected');
          }
        } else {
          selectedFields.delete(campoId);
        }
        syncConfirmAvailability();
      }
    });
  }

  noErrorsBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary simulado-no-errors-btn',
    'aria-pressed': 'false',
    textContent: 'Não há erros'
  });

  noErrorsBtn.addEventListener('click', () => {
    if (confirmed) return;
    choseNoErrors = !choseNoErrors;
    noErrorsBtn.setAttribute('aria-pressed', choseNoErrors ? 'true' : 'false');
    noErrorsBtn.classList.toggle('is-selected', choseNoErrors);

    if (choseNoErrors && docUI) {
      selectedFields.clear();
      for (const { btn } of docUI.fieldButtons.values()) {
        btn.setAttribute('aria-pressed', 'false');
        btn.classList.remove('is-selected');
      }
    }
    syncConfirmAvailability();
  });

  const instrucaoEl = el('p', { className: 'quiz-question-text' });
  appendFormattedText(
    instrucaoEl,
    etapa.instrucao || 'Toque nos campos com erro ou selecione "Não há erros".'
  );

  const feedbackWrap = el('div', { className: 'stack-md' });

  confirmBtn.addEventListener('click', () => {
    if (confirmed) return;
    confirmed = true;
    confirmBtn.disabled = true;
    noErrorsBtn.disabled = true;

    let acertos = 0;
    let indevidas = 0;
    let total = semErrosExpected ? 1 : erros.length;
    let pontos = 0;

    const feedbackItems = [];

    if (docUI) {
      for (const [campoId, { btn, statusBadge, campo }] of docUI.fieldButtons.entries()) {
        btn.disabled = true;
        const wasSelected = selectedFields.has(campoId);
        const isRealError = !semErrosExpected && errorMap.has(campoId);

        if (isRealError && wasSelected) {
          acertos += 1;
          btn.classList.add('is-correct');
          statusBadge.className = 'badge badge-concluido';
          statusBadge.textContent = '✓ Certo';
          feedbackItems.push({
            kind: 'correct',
            prefix: '✓ Certo',
            title: campo.rotulo || campoId,
            text: errorMap.get(campoId)
          });
        } else if (isRealError && !wasSelected) {
          btn.classList.add('is-missed');
          statusBadge.className = 'badge badge-em-andamento';
          statusBadge.textContent = '✗ Erro omitido';
          feedbackItems.push({
            kind: 'wrong',
            prefix: '✗ Errado (omitido)',
            title: campo.rotulo || campoId,
            text: errorMap.get(campoId)
          });
        } else if (!isRealError && wasSelected) {
          indevidas += 1;
          btn.classList.add('is-wrong');
          statusBadge.className = 'badge badge-a-fazer';
          statusBadge.textContent = '✗ Marcação indevida';
          feedbackItems.push({
            kind: 'wrong',
            prefix: '✗ Errado (marcação indevida)',
            title: campo.rotulo || campoId,
            text: 'Este campo não apresentava divergência.'
          });
        }
      }
    }

    if (semErrosExpected) {
      if (choseNoErrors) {
        acertos = 1;
        pontos = 1;
        noErrorsBtn.classList.add('is-correct');
        feedbackItems.unshift({
          kind: 'correct',
          prefix: '✓ Certo',
          title: 'Não há erros',
          text: 'O documento fictício está consistente.'
        });
      } else {
        acertos = 0;
        pontos = 0;
        noErrorsBtn.classList.add('is-missed');
        feedbackItems.unshift({
          kind: 'wrong',
          prefix: '✗ Errado',
          title: 'Não há erros',
          text: 'Este documento não possui erros; a opção correta era "Não há erros".'
        });
      }
    } else {
      pontos = total > 0 ? Math.max(0, (acertos - indevidas) / total) : 0;
    }

    const listEl = el('ul', { className: 'simulado-feedback-list' });
    for (const item of feedbackItems) {
      const li = el('li', {
        className: `quiz-feedback ${item.kind === 'correct' ? 'is-correct' : 'is-wrong'}`
      });
      li.appendChild(el('strong', { textContent: `${item.prefix} — ${item.title}: ` }));
      appendFormattedText(li, item.text);
      listEl.appendChild(li);
    }

    const summaryText = semErrosExpected
      ? pontos === 1
        ? '✓ Certo! O documento não apresenta erros.'
        : '✗ Errado. O documento não apresentava erros.'
      : `Resultado da etapa: ${acertos} de ${total} erro(s) identificado(s), ${indevidas} marcação(ões) indevida(s).`;

    const summaryBanner = el('div', {
      className: `quiz-feedback ${pontos === 1 ? 'is-correct' : 'is-wrong'}`
    }, [el('strong', { textContent: summaryText })]);

    const refLink = buildReferenciaLink(etapa.referencia);
    feedbackWrap.replaceChildren(
      summaryBanner,
      listEl,
      refLink ? el('div', { className: 'btn-group' }, [refLink]) : null
    );

    onConfirmed(
      {
        tipo: 'cacaErros',
        acertos,
        total,
        indevidas,
        pontos
      },
      summaryText
    );
  });

  const container = el('div', { className: 'stack-md' }, [
    instrucaoEl,
    docUI
      ? docUI.card
      : el('p', { className: 'muted', textContent: 'Documento alvo não encontrado.' }),
    el('div', { className: 'btn-group' }, [noErrorsBtn, confirmBtn]),
    feedbackWrap
  ]);

  return container;
}

function buildMontarPastaStage(etapa, onConfirmed) {
  const itens = Array.isArray(etapa.itens) ? etapa.itens : [];
  const checkboxes = [];
  let confirmed = false;

  const instrucaoEl = el('p', { className: 'quiz-question-text' });
  appendFormattedText(
    instrucaoEl,
    etapa.instrucao || 'Marque os documentos que devem entrar na pasta.'
  );

  const listWrap = el('div', { className: 'choice-list' });

  itens.forEach((item, idx) => {
    const cb = el('input', { type: 'checkbox' });
    const titleSpan = el('span', { className: 'choice-card-title', style: 'font-weight: 500;' });
    appendFormattedText(titleSpan, item.rotulo || item.id || `Item ${idx + 1}`);

    const statusBadge = el('span', { className: 'sr-only' });
    const label = el('label', { className: 'choice-card simulado-choice-card' }, [
      cb,
      el('span', { className: 'choice-card-text', style: 'flex: 1;' }, [titleSpan]),
      statusBadge
    ]);

    checkboxes.push({ cb, item, label, statusBadge });
    listWrap.appendChild(label);
  });

  const confirmBtn = el('button', {
    type: 'button',
    className: 'btn btn-primary',
    textContent: 'Confirmar'
  });

  const feedbackWrap = el('div', { className: 'stack-md' });

  confirmBtn.addEventListener('click', () => {
    if (confirmed) return;
    confirmed = true;
    confirmBtn.disabled = true;

    let acertos = 0;
    let indevidas = 0;
    const totalCorretos = itens.filter((i) => i.correto === true).length;

    const feedbackList = el('ul', { className: 'simulado-feedback-list' });

    for (const { cb, item, label, statusBadge } of checkboxes) {
      cb.disabled = true;
      const checked = cb.checked;
      const shouldInclude = item.correto === true;
      const itemRight = checked === shouldInclude;

      if (shouldInclude && checked) {
        acertos += 1;
      } else if (!shouldInclude && checked) {
        indevidas += 1;
      }

      label.classList.add(itemRight ? 'is-correct' : 'is-wrong');
      statusBadge.className = `badge ${itemRight ? 'badge-concluido' : 'badge-a-fazer'}`;
      statusBadge.textContent = itemRight ? '✓ Certo' : '✗ Errado';

      const li = el('li', {
        className: `quiz-feedback ${itemRight ? 'is-correct' : 'is-wrong'}`
      });
      const expectedText = shouldInclude ? 'Deve entrar na pasta' : 'Não deve entrar na pasta';
      li.appendChild(
        el('strong', {
          textContent: `${itemRight ? '✓ Certo' : '✗ Errado'} — ${item.rotulo || item.id} (${expectedText}): `
        })
      );
      if (item.explicacao) {
        appendFormattedText(li, item.explicacao);
      }
      feedbackList.appendChild(li);
    }

    const pontos =
      totalCorretos > 0
        ? Math.max(0, (acertos - indevidas) / totalCorretos)
        : indevidas === 0
          ? 1
          : 0;

    const summaryText = `Resultado da etapa: ${acertos} de ${totalCorretos} documento(s) correto(s) selecionado(s), ${indevidas} marcação(ões) indevida(s).`;

    const summaryBanner = el('div', {
      className: `quiz-feedback ${pontos === 1 ? 'is-correct' : 'is-wrong'}`
    }, [el('strong', { textContent: summaryText })]);

    const refLink = buildReferenciaLink(etapa.referencia);
    feedbackWrap.replaceChildren(
      summaryBanner,
      feedbackList,
      refLink ? el('div', { className: 'btn-group' }, [refLink]) : null
    );

    onConfirmed(
      {
        tipo: 'montarPasta',
        acertos,
        total: totalCorretos,
        indevidas,
        pontos
      },
      summaryText
    );
  });

  return el('div', { className: 'stack-md' }, [
    instrucaoEl,
    listWrap,
    el('div', { className: 'btn-group' }, [confirmBtn]),
    feedbackWrap
  ]);
}

function buildMultiplaStage(etapa, stageIndex, onConfirmed) {
  const opcoes = Array.isArray(etapa.opcoes) ? etapa.opcoes : [];
  const corretaIndex = Number(etapa.correta);
  const groupName = `simulado-multipla-${stageIndex}`;
  let selectedIndex = -1;
  let confirmed = false;

  const enunciadoEl = el('p', { className: 'quiz-question-text' });
  appendFormattedText(enunciadoEl, etapa.enunciado || '');

  const confirmBtn = el('button', {
    type: 'button',
    className: 'btn btn-primary',
    disabled: true,
    textContent: 'Confirmar'
  });

  const optionsWrap = el('div', {
    className: 'choice-list',
    role: 'radiogroup',
    'aria-label': `Opções da etapa ${stageIndex + 1}`
  });

  const radios = opcoes.map((opcaoText, optIndex) => {
    const letter = String.fromCharCode(65 + optIndex);
    const radio = el('input', {
      type: 'radio',
      name: groupName,
      value: String(optIndex)
    });

    const textSpan = el('span', { className: 'choice-card-title', style: 'font-weight: 500;' });
    textSpan.appendChild(document.createTextNode(`${letter}) `));
    appendFormattedText(textSpan, opcaoText);

    const statusBadge = el('span', { className: 'sr-only' });
    const label = el('label', { className: 'choice-card simulado-choice-card' }, [
      radio,
      el('span', { className: 'choice-card-text', style: 'flex: 1;' }, [textSpan]),
      statusBadge
    ]);

    radio.addEventListener('change', () => {
      if (confirmed) return;
      selectedIndex = optIndex;
      confirmBtn.disabled = false;
    });

    optionsWrap.appendChild(label);
    return { radio, label, statusBadge, optIndex };
  });

  const feedbackWrap = el('div', { className: 'stack-md' });

  confirmBtn.addEventListener('click', () => {
    if (confirmed || selectedIndex < 0) return;
    confirmed = true;
    confirmBtn.disabled = true;

    const isRight = selectedIndex === corretaIndex;
    const pontos = isRight ? 1 : 0;

    for (const { radio, label, statusBadge, optIndex } of radios) {
      radio.disabled = true;
      if (optIndex === corretaIndex) {
        label.classList.add('is-correct');
        statusBadge.className = 'badge badge-concluido';
        statusBadge.textContent = '✓ Certo';
      } else if (optIndex === selectedIndex && !isRight) {
        label.classList.add('is-wrong');
        statusBadge.className = 'badge badge-a-fazer';
        statusBadge.textContent = '✗ Errado';
      }
    }

    const prefix = isRight ? '✓ Certo! ' : '✗ Errado. ';
    const feedbackCard = el('div', {
      className: `quiz-feedback ${isRight ? 'is-correct' : 'is-wrong'}`
    });
    feedbackCard.appendChild(el('strong', { textContent: prefix }));
    if (etapa.explicacao) {
      appendFormattedText(feedbackCard, etapa.explicacao);
    }

    const refLink = buildReferenciaLink(etapa.referencia);
    feedbackWrap.replaceChildren(
      feedbackCard,
      refLink ? el('div', { className: 'btn-group' }, [refLink]) : null
    );

    onConfirmed(
      {
        tipo: 'multipla',
        acertos: pontos,
        total: 1,
        indevidas: isRight ? 0 : 1,
        pontos
      },
      `${prefix}${etapa.explicacao || ''}`
    );
  });

  return el('div', { className: 'stack-md' }, [
    enunciadoEl,
    optionsWrap,
    el('div', { className: 'btn-group' }, [confirmBtn]),
    feedbackWrap
  ]);
}

export async function renderSimuladoExecucao(params) {
  const caso = await getCasoSimuladoById(params.id);
  if (!caso) {
    return {
      title: 'Simulado não encontrado — LAPREVS',
      html: renderErrorState('O caso de simulado solicitado não foi encontrado.')
    };
  }

  const defaultOpenPanel =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(min-width: 960px)').matches;

  const etapas = Array.isArray(caso.etapas) ? caso.etapas : [];
  const root = el('div', { className: 'stack-lg' });

  root.appendChild(
    el('nav', { className: 'breadcrumb', 'aria-label': 'Caminho de navegação' }, [
      el('a', { href: '#/', textContent: 'Início' }),
      el('span', { 'aria-hidden': 'true', textContent: '/' }),
      el('a', { href: '#/simulados', textContent: 'Simulados' }),
      el('span', { 'aria-hidden': 'true', textContent: '/' }),
      el('span', { 'aria-current': 'page', textContent: caso.titulo || caso.id })
    ])
  );

  const headerTopBadges = el('div', { className: 'consulta-badges' }, [
    ...createProjetoBadges(caso.projeto),
    Number.isFinite(Number(caso.nivel))
      ? el('span', { className: 'badge badge-a-fazer', textContent: `Nível ${caso.nivel}` })
      : null,
    el('span', {
      className: 'badge badge-a-fazer',
      textContent: caso.exigePericia ? 'Exige perícia: Sim' : 'Exige perícia: Não'
    }),
    caso.status === 'rascunho'
      ? el('span', { className: 'badge badge-em-andamento', textContent: 'Em revisão' })
      : null
  ]);

  const headerTopRow = el('div', { className: 'card-header-row' }, [headerTopBadges]);
  const bestScoreBadge = el('span', { className: 'badge badge-concluido' });
  const syncBestBadge = (prog) => {
    if (prog && Number.isFinite(prog.melhorNota)) {
      bestScoreBadge.textContent = `Melhor nota: ${prog.melhorNota}%`;
      if (!bestScoreBadge.isConnected) {
        headerTopRow.appendChild(bestScoreBadge);
      }
    } else {
      bestScoreBadge.remove();
    }
  };
  syncBestBadge(getSimuladoProgress(caso.id));

  const metaList = el('div', { className: 'lesson-meta-list' });
  if (typeof caso.beneficio === 'string' && caso.beneficio.trim()) {
    const benSpan = el('span');
    benSpan.appendChild(el('strong', { textContent: 'Benefício: ' }));
    appendFormattedText(benSpan, caso.beneficio.trim());
    metaList.appendChild(benSpan);
  }
  if (typeof caso.fonte === 'string' && caso.fonte.trim()) {
    const fonteSpan = el('span');
    fonteSpan.appendChild(el('strong', { textContent: 'Fonte: ' }));
    appendFormattedText(fonteSpan, caso.fonte.trim());
    metaList.appendChild(fonteSpan);
  }
  if (typeof caso.revisadoEm === 'string' && caso.revisadoEm.trim()) {
    const revSpan = el('span');
    revSpan.appendChild(el('strong', { textContent: 'Revisão: ' }));
    revSpan.appendChild(document.createTextNode(formatIsoDateBR(caso.revisadoEm)));
    metaList.appendChild(revSpan);
  }

  let avisoBox = null;
  if (typeof caso.aviso === 'string' && caso.aviso.trim()) {
    const avisoText = el('p', { style: 'margin-bottom: 0; font-weight: 600;' });
    appendFormattedText(avisoText, caso.aviso.trim());
    avisoBox = el('div', { className: 'pegadinhas-box', role: 'note' }, [avisoText]);
  }

  root.appendChild(
    el('header', { className: 'card stack-md' }, [
      headerTopRow,
      el('h1', { style: 'margin-bottom: 0;', textContent: caso.titulo || caso.id }),
      metaList.childNodes.length > 0 ? metaList : null,
      avisoBox
    ])
  );

  const consultationPanel = buildConsultationPanel(caso, defaultOpenPanel);
  const stageBody = el('div', { className: 'stack-md' });
  const liveRegion = el('div', {
    className: 'sr-only',
    role: 'status',
    'aria-live': 'polite'
  });

  const stageCard = el(
    'section',
    { className: 'card stack-lg', 'aria-label': 'Etapa do simulado' },
    [stageBody, liveRegion]
  );

  root.appendChild(el('div', { className: 'simulado-layout' }, [stageCard, consultationPanel]));

  if (etapas.length === 0) {
    stageBody.appendChild(
      el('div', { className: 'empty-state stack-md' }, [
        el('p', { textContent: 'Este caso não possui etapas cadastradas.' }),
        el('a', { className: 'btn btn-secondary', href: '#/simulados', textContent: 'Voltar aos simulados' })
      ])
    );
    return {
      title: `${caso.titulo || caso.id} — Simulados — LAPREVS`,
      element: root
    };
  }

  let currentIndex = 0;
  let stageResults = [];

  const renderFinalResult = () => {
    const totalStages = etapas.length;
    const sumPoints = stageResults.reduce((acc, r) => acc + (r.pontos || 0), 0);
    const nota = totalStages > 0 ? Math.round((sumPoints / totalStages) * 100) : 0;

    const saved = saveSimuladoAttempt({
      casoId: caso.id,
      data: new Date().toISOString(),
      nota,
      etapas: stageResults
    });
    syncBestBadge(saved);

    const headingText = `Resultado final: ${nota}%`;
    const resultHeading = el('h2', {
      tabindex: '-1',
      style: 'margin-bottom: 0;',
      textContent: headingText
    });

    const summaryList = el('ol', { className: 'simulado-result-list' });
    stageResults.forEach((res, idx) => {
      const etapa = etapas[idx] || {};
      const pct = Math.round((res.pontos || 0) * 100);
      const isPerfect = res.pontos >= 1;
      const isPartial = res.pontos > 0 && res.pontos < 1;
      const statusLabel = isPerfect ? '✓ Certo' : isPartial ? '! Parcial' : '✗ Errado';
      const tipoLabel = ETAPA_LABELS[res.tipo] || res.tipo || 'Etapa';

      const refLink = !isPerfect ? buildReferenciaLink(etapa.referencia) : null;

      const li = el(
        'li',
        { className: `quiz-feedback ${isPerfect ? 'is-correct' : 'is-wrong'} stack-md` },
        [
          el('div', { className: 'card-header-row' }, [
            el('strong', { textContent: `Etapa ${idx + 1} (${tipoLabel}): ${pct}%` }),
            el('span', {
              className: `badge ${isPerfect ? 'badge-concluido' : 'badge-a-fazer'}`,
              textContent: statusLabel
            })
          ]),
          refLink ? el('div', { className: 'btn-group' }, [refLink]) : null
        ]
      );
      summaryList.appendChild(li);
    });

    const retryBtn = el('button', {
      type: 'button',
      className: 'btn btn-primary',
      textContent: 'Refazer',
      onClick: () => {
        currentIndex = 0;
        stageResults = [];
        renderStage(true);
      }
    });

    const backLink = el('a', {
      className: 'btn btn-secondary',
      href: '#/simulados',
      textContent: 'Voltar aos simulados'
    });

    stageBody.replaceChildren(
      resultHeading,
      saved
        ? el('p', {
            className: 'muted',
            style: 'margin-bottom: 0;',
            textContent: `Melhor nota salva neste caso: ${saved.melhorNota}%.`
          })
        : null,
      summaryList,
      el('div', { className: 'btn-group' }, [retryBtn, backLink])
    );

    liveRegion.textContent = `${headingText}. Melhor nota salva: ${saved ? saved.melhorNota : nota}%.`;
    resultHeading.focus({ preventScroll: true });
  };

  const renderStage = (shouldFocus = false) => {
    liveRegion.textContent = '';
    const etapa = etapas[currentIndex];
    const totalStages = etapas.length;
    const tipoLabel = ETAPA_LABELS[etapa.tipo] || etapa.tipo || 'Etapa';

    const counter = el('p', {
      className: 'quiz-progress-text',
      style: 'margin: 0;',
      tabindex: '-1',
      textContent: `Etapa ${currentIndex + 1} de ${totalStages} · ${tipoLabel}`
    });

    const nextWrap = el('div', { className: 'btn-group' });

    const handleConfirmed = (result, announcementText) => {
      stageResults[currentIndex] = {
        etapaIndex: currentIndex,
        ...result
      };
      liveRegion.textContent = announcementText;

      const isLast = currentIndex >= totalStages - 1;
      const nextBtn = el('button', {
        type: 'button',
        className: 'btn btn-primary',
        textContent: isLast ? 'Ver resultado' : 'Próxima etapa',
        onClick: () => {
          if (isLast) {
            renderFinalResult();
          } else {
            currentIndex += 1;
            renderStage(true);
          }
        }
      });
      nextWrap.replaceChildren(nextBtn);
    };

    let stageContent;
    if (etapa.tipo === 'cacaErros') {
      stageContent = buildCacaErrosStage(etapa, caso, handleConfirmed);
    } else if (etapa.tipo === 'montarPasta') {
      stageContent = buildMontarPastaStage(etapa, handleConfirmed);
    } else {
      stageContent = buildMultiplaStage(etapa, currentIndex, handleConfirmed);
    }

    stageBody.replaceChildren(counter, stageContent, nextWrap);
    if (shouldFocus) {
      counter.focus({ preventScroll: true });
    }
  };

  renderStage(false);

  return {
    title: `${caso.titulo || caso.id} — Simulados — LAPREVS`,
    element: root
  };
}
