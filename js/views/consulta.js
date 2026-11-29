import { getCartaoConsultaById, getCartoesConsulta } from '../content.js';
import {
  clearConsultaChecklist,
  getConsultaChecklist,
  getConsultaFilters,
  getProfile,
  saveConsultaFilters,
  setConsultaChecklistItem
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

const CATEGORIA_FILTERS = [
  { id: 'todas', label: 'Todas' },
  { id: 'beneficio', label: 'Benefícios' },
  { id: 'documento', label: 'Documentos' },
  { id: 'procedimento', label: 'Procedimentos' }
];

const CATEGORIA_LABELS = {
  beneficio: 'Benefício',
  documento: 'Documento',
  procedimento: 'Procedimento'
};

function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getCategoriaLabel(categoria) {
  if (typeof categoria !== 'string' || !categoria.trim()) return '';
  return CATEGORIA_LABELS[categoria.trim()] || categoria.trim();
}

function getCleanStringList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => String(item ?? '').trim())
    .filter((item) => item !== '');
}

function buildSearchHaystack(cartao) {
  const projetos = Array.isArray(cartao.projeto) ? cartao.projeto : [];
  const projetoLabels = projetos.map((p) => PROJETO_LABELS[p] || p);
  const parts = [
    cartao.titulo,
    cartao.resumo,
    cartao.categoria,
    getCategoriaLabel(cartao.categoria),
    cartao.preencherNoNomeDe,
    cartao.carencia,
    cartao.fonte,
    ...projetos,
    ...projetoLabels,
    ...getCleanStringList(cartao.palavrasChave),
    ...getCleanStringList(cartao.requisitos),
    ...getCleanStringList(cartao.quemTemDireito),
    ...getCleanStringList(cartao.documentosEssenciais),
    ...getCleanStringList(cartao.documentosComplementares),
    ...getCleanStringList(cartao.alertas),
    ...getCleanStringList(cartao.itens)
  ];
  return normalizeSearchText(parts.join(' '));
}

function createCardBadges(cartao) {
  const wrap = el('div', { className: 'consulta-badges' });
  const catLabel = getCategoriaLabel(cartao.categoria);
  if (catLabel) {
    wrap.appendChild(el('span', { className: 'badge badge-a-fazer', textContent: catLabel }));
  }

  const projetos = Array.isArray(cartao.projeto) ? cartao.projeto : [];
  for (const projId of projetos) {
    const label = PROJETO_LABELS[projId];
    if (label) {
      wrap.appendChild(el('span', { className: 'badge badge-trilha', textContent: label }));
    }
  }
  return wrap;
}

function buildCardsListElement(cartoes, onResetFilters) {
  if (!cartoes.length) {
    return el('div', { className: 'card empty-state stack-md' }, [
      el('div', {}, [
        el('h2', { style: 'margin-bottom: 0.35rem;', textContent: 'Nenhum resultado' }),
        el('p', {
          className: 'muted',
          style: 'margin-bottom: 0;',
          textContent: 'Nenhum cartão corresponde à busca ou aos filtros aplicados.'
        })
      ]),
      onResetFilters
        ? el('div', { className: 'btn-group', style: 'justify-content: center;' }, [
            el('button', {
              type: 'button',
              className: 'btn btn-secondary',
              textContent: 'Mostrar todos os cartões',
              onClick: onResetFilters
            })
          ])
        : null
    ]);
  }

  const grid = el('div', { className: 'grid-cards' });
  for (const cartao of cartoes) {
    const badges = createCardBadges(cartao);
    const titleEl = el('h2', {
      className: 'consulta-card-title',
      textContent: cartao.titulo || cartao.id
    });

    let resumoEl = null;
    if (typeof cartao.resumo === 'string' && cartao.resumo.trim()) {
      resumoEl = el('p', { className: 'muted consulta-card-resumo' });
      appendFormattedText(resumoEl, cartao.resumo.trim());
    }

    const actionLink = el('a', {
      className: 'btn btn-secondary consulta-card-link',
      href: `#/consulta/${encodeURIComponent(cartao.id)}`,
      textContent: 'Abrir cartão →'
    });

    const card = el('article', { className: 'card consulta-card' }, [
      el('div', { className: 'stack-md' }, [
        badges.childNodes.length > 0 ? badges : null,
        el('div', {}, [titleEl, resumoEl])
      ]),
      actionLink
    ]);

    grid.appendChild(card);
  }
  return grid;
}

export async function renderConsulta() {
  const cartoes = await getCartoesConsulta();
  const profilePriority = getProfile()?.projetoPrioritario || null;
  const saved = getConsultaFilters();

  let activeSearch = '';
  let activeProjeto = profilePriority || 'todos';
  let activeCategoria = 'todas';

  if (saved && saved.priorityRef === profilePriority) {
    activeSearch = saved.q || '';
    activeProjeto = saved.projeto || (profilePriority || 'todos');
    activeCategoria = saved.categoria || 'todas';
  } else {
    saveConsultaFilters({
      q: activeSearch,
      projeto: activeProjeto,
      categoria: activeCategoria,
      priorityRef: profilePriority
    });
  }

  const root = el('div', { className: 'stack-lg' });

  root.appendChild(
    el('header', {}, [
      el('h1', { textContent: 'Consulta rápida' }),
      el('p', {
        className: 'muted',
        textContent: 'Cartões práticos para conferência rápida durante os atendimentos.'
      })
    ])
  );

  const searchInput = el('input', {
    id: 'consulta-busca',
    className: 'input-field',
    type: 'search',
    placeholder: 'Buscar por título, palavra-chave ou documento...',
    autocomplete: 'off',
    value: activeSearch
  });

  const projetoButtons = new Map();
  const projetoRow = el('div', {
    className: 'chip-row',
    role: 'group',
    'aria-label': 'Filtrar por projeto'
  });

  const categoriaButtons = new Map();
  const categoriaRow = el('div', {
    className: 'chip-row',
    role: 'group',
    'aria-label': 'Filtrar por categoria'
  });

  const resultsRegion = el('section', {
    id: 'consulta-resultados',
    'aria-live': 'polite'
  });

  const syncChipStates = () => {
    for (const [id, btn] of projetoButtons.entries()) {
      btn.setAttribute('aria-pressed', id === activeProjeto ? 'true' : 'false');
    }
    for (const [id, btn] of categoriaButtons.entries()) {
      btn.setAttribute('aria-pressed', id === activeCategoria ? 'true' : 'false');
    }
  };

  const applyFilters = () => {
    saveConsultaFilters({
      q: activeSearch,
      projeto: activeProjeto,
      categoria: activeCategoria,
      priorityRef: profilePriority
    });

    const normalizedTerm = normalizeSearchText(activeSearch);
    const filtered = cartoes.filter((cartao) => {
      if (activeProjeto !== 'todos') {
        const projetos = Array.isArray(cartao.projeto) ? cartao.projeto : [];
        if (!projetos.includes(activeProjeto)) return false;
      }

      if (activeCategoria !== 'todas') {
        if ((cartao.categoria || '').trim() !== activeCategoria) return false;
      }

      if (!normalizedTerm) return true;
      return buildSearchHaystack(cartao).includes(normalizedTerm);
    });

    const hasFilters =
      activeProjeto !== 'todos' || activeCategoria !== 'todas' || normalizedTerm !== '';

    const resetFilters = hasFilters
      ? () => {
          activeSearch = '';
          activeProjeto = 'todos';
          activeCategoria = 'todas';
          searchInput.value = '';
          syncChipStates();
          applyFilters();
        }
      : null;

    resultsRegion.replaceChildren(buildCardsListElement(filtered, resetFilters));
  };

  for (const item of PROJETO_FILTERS) {
    const btn = el('button', {
      type: 'button',
      className: 'chip-btn',
      'aria-pressed': item.id === activeProjeto ? 'true' : 'false',
      textContent: item.label,
      onClick: () => {
        activeProjeto = item.id;
        syncChipStates();
        applyFilters();
      }
    });
    projetoButtons.set(item.id, btn);
    projetoRow.appendChild(btn);
  }

  for (const item of CATEGORIA_FILTERS) {
    const btn = el('button', {
      type: 'button',
      className: 'chip-btn',
      'aria-pressed': item.id === activeCategoria ? 'true' : 'false',
      textContent: item.label,
      onClick: () => {
        activeCategoria = item.id;
        syncChipStates();
        applyFilters();
      }
    });
    categoriaButtons.set(item.id, btn);
    categoriaRow.appendChild(btn);
  }

  searchInput.addEventListener('input', () => {
    activeSearch = searchInput.value;
    applyFilters();
  });

  const filtersCard = el(
    'section',
    { className: 'card consulta-filters-card stack-md', 'aria-label': 'Filtros da consulta' },
    [
      el('div', {}, [
        el('label', {
          htmlFor: 'consulta-busca',
          className: 'sr-only',
          textContent: 'Buscar cartões de consulta'
        }),
        searchInput
      ]),
      el('div', { className: 'consulta-filter-group' }, [
        el('span', { className: 'consulta-filter-label', textContent: 'Projeto' }),
        projetoRow
      ]),
      el('div', { className: 'consulta-filter-group' }, [
        el('span', { className: 'consulta-filter-label', textContent: 'Categoria' }),
        categoriaRow
      ])
    ]
  );

  root.appendChild(filtersCard);
  root.appendChild(resultsRegion);

  applyFilters();

  return {
    title: 'Consulta rápida — LAPREVS Capacitação',
    element: root
  };
}

function buildCollapsibleDetails(title, contentEl, defaultOpen, extraClass = '') {
  const summary = el('summary', { className: 'transcript-summary' }, [
    el('span', { textContent: title }),
    el('span', { 'aria-hidden': 'true', textContent: '▾' })
  ]);

  const body = el('div', { className: 'consulta-details-body' }, [contentEl]);
  const details = el(
    'details',
    {
      className: `transcript-details ${extraClass}`.trim(),
      open: defaultOpen ? true : null
    },
    [summary, body]
  );
  return details;
}

function buildCollapsibleListSection(title, rawItems, defaultOpen, extraClass = '') {
  const items = getCleanStringList(rawItems);
  if (items.length === 0) return null;

  const ul = el('ul', { style: 'margin-bottom: 0;' });
  for (const item of items) {
    const li = el('li');
    appendFormattedText(li, item);
    ul.appendChild(li);
  }
  return buildCollapsibleDetails(title, ul, defaultOpen, extraClass);
}

function buildCollapsibleTextSection(title, rawText, defaultOpen) {
  if (typeof rawText !== 'string' || !rawText.trim()) return null;
  const p = el('p', { style: 'margin-bottom: 0;' });
  appendFormattedText(p, rawText.trim());
  return buildCollapsibleDetails(title, p, defaultOpen);
}

function buildChecklistSection(cartao, defaultOpen) {
  const essenciais = getCleanStringList(cartao.documentosEssenciais);
  const complementares = getCleanStringList(cartao.documentosComplementares);
  if (essenciais.length === 0 && complementares.length === 0) return null;

  const totalCount = essenciais.length + complementares.length;
  let checkedSet = new Set(getConsultaChecklist(cartao.id));
  const checkboxes = [];

  const countLabel = el('span', { className: 'consulta-checklist-count' });
  const liveStatus = el('span', { className: 'sr-only', 'aria-live': 'polite' });

  const syncCount = () => {
    const marked = checkboxes.filter((cb) => cb.checked).length;
    countLabel.textContent = `${marked} de ${totalCount} marcados`;
  };

  const buildChecklistGroup = (title, items, prefix) => {
    if (items.length === 0) return null;
    const listWrap = el('div', { className: 'choice-list' });

    items.forEach((text, index) => {
      const itemKey = `${prefix}:${index}`;
      const isChecked = checkedSet.has(itemKey);

      const checkbox = el('input', {
        type: 'checkbox',
        checked: isChecked
      });

      const labelText = el('span', { className: 'choice-card-title', style: 'font-weight: 500;' });
      appendFormattedText(labelText, text);

      checkbox.addEventListener('change', () => {
        const updated = setConsultaChecklistItem(cartao.id, itemKey, checkbox.checked);
        checkedSet = new Set(updated);
        syncCount();
      });

      checkboxes.push(checkbox);
      listWrap.appendChild(el('label', { className: 'choice-card' }, [checkbox, labelText]));
    });

    return buildCollapsibleDetails(title, listWrap, defaultOpen);
  };

  const clearBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary',
    textContent: 'Limpar marcações',
    onClick: () => {
      clearConsultaChecklist(cartao.id);
      checkedSet = new Set();
      checkboxes.forEach((cb) => {
        cb.checked = false;
      });
      syncCount();
      liveStatus.textContent = 'Marcações do checklist limpas.';
    }
  });

  const essencialSection = buildChecklistGroup('Documentos essenciais', essenciais, 'essencial');
  const complementarSection = buildChecklistGroup(
    'Documentos complementares',
    complementares,
    'complementar'
  );

  syncCount();

  const noticeBox = el('div', { className: 'consulta-checklist-header stack-md' }, [
    el('p', {
      className: 'consulta-checklist-notice',
      role: 'note',
      textContent: 'Lista de apoio. Não registre dados de assistidos aqui.'
    }),
    el('div', { className: 'consulta-checklist-actions' }, [countLabel, clearBtn, liveStatus])
  ]);

  return el('section', { className: 'stack-md', 'aria-label': 'Checklist de documentos' }, [
    noticeBox,
    essencialSection,
    complementarSection
  ]);
}

export async function renderConsultaDetalhe(params) {
  const cartao = await getCartaoConsultaById(params.id);
  if (!cartao) {
    return {
      title: 'Cartão não encontrado — LAPREVS',
      html: renderErrorState('O cartão de consulta solicitado não foi encontrado.')
    };
  }

  const defaultOpen =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(min-width: 768px)').matches;

  const root = el('div', { className: 'stack-lg' });

  root.appendChild(
    el('nav', { className: 'breadcrumb', 'aria-label': 'Caminho de navegação' }, [
      el('a', { href: '#/', textContent: 'Início' }),
      el('span', { 'aria-hidden': 'true', textContent: '/' }),
      el('a', { href: '#/consulta', textContent: 'Consulta' }),
      el('span', { 'aria-hidden': 'true', textContent: '/' }),
      el('span', { 'aria-current': 'page', textContent: cartao.titulo || cartao.id })
    ])
  );

  root.appendChild(
    el('div', { className: 'btn-group' }, [
      el('a', {
        className: 'btn btn-secondary',
        href: '#/consulta',
        textContent: '← Voltar à consulta'
      })
    ])
  );

  const badges = createCardBadges(cartao);
  if (cartao.status === 'rascunho') {
    badges.appendChild(
      el('span', { className: 'badge badge-em-andamento', textContent: 'Em revisão' })
    );
  }

  const metaList = el('div', { className: 'lesson-meta-list' });
  if (typeof cartao.fonte === 'string' && cartao.fonte.trim()) {
    const fonteSpan = el('span');
    fonteSpan.appendChild(el('strong', { textContent: 'Fonte: ' }));
    appendFormattedText(fonteSpan, cartao.fonte.trim());
    metaList.appendChild(fonteSpan);
  }
  if (typeof cartao.revisadoEm === 'string' && cartao.revisadoEm.trim()) {
    const revSpan = el('span');
    revSpan.appendChild(el('strong', { textContent: 'Revisão: ' }));
    revSpan.appendChild(document.createTextNode(formatIsoDateBR(cartao.revisadoEm)));
    metaList.appendChild(revSpan);
  }

  let resumoEl = null;
  if (typeof cartao.resumo === 'string' && cartao.resumo.trim()) {
    resumoEl = el('p', { className: 'muted', style: 'margin-bottom: 0;' });
    appendFormattedText(resumoEl, cartao.resumo.trim());
  }

  const article = el('article', { className: 'card stack-lg' });

  article.appendChild(
    el('header', { className: 'stack-md' }, [
      badges.childNodes.length > 0 ? badges : null,
      el('h1', { style: 'margin-bottom: 0;', textContent: cartao.titulo || cartao.id }),
      resumoEl,
      metaList.childNodes.length > 0 ? metaList : null
    ])
  );

  if (typeof cartao.preencherNoNomeDe === 'string' && cartao.preencherNoNomeDe.trim()) {
    const nomeValue = el('p', { className: 'consulta-highlight-value' });
    appendFormattedText(nomeValue, cartao.preencherNoNomeDe.trim());

    article.appendChild(
      el(
        'section',
        { className: 'consulta-highlight-box', 'aria-label': 'Preencher no nome de' },
        [
          el('span', { className: 'consulta-highlight-label', textContent: 'Preencher no nome de' }),
          nomeValue
        ]
      )
    );
  }

  const requisitosSection = buildCollapsibleListSection(
    'Requisitos',
    cartao.requisitos,
    defaultOpen
  );
  if (requisitosSection) article.appendChild(requisitosSection);

  const quemTemDireitoSection = buildCollapsibleListSection(
    'Quem tem direito',
    cartao.quemTemDireito,
    defaultOpen
  );
  if (quemTemDireitoSection) article.appendChild(quemTemDireitoSection);

  const carenciaSection = buildCollapsibleTextSection(
    'Carência',
    cartao.carencia,
    defaultOpen
  );
  if (carenciaSection) article.appendChild(carenciaSection);

  const checklistSection = buildChecklistSection(cartao, defaultOpen);
  if (checklistSection) article.appendChild(checklistSection);

  const alertasSection = buildCollapsibleListSection(
    'Alertas',
    cartao.alertas,
    defaultOpen,
    'consulta-details-alerta'
  );
  if (alertasSection) article.appendChild(alertasSection);

  const legacyItensSection = buildCollapsibleListSection(
    'Itens de conferência',
    cartao.itens,
    defaultOpen
  );
  if (legacyItensSection) article.appendChild(legacyItensSection);

  article.appendChild(
    el('div', { className: 'lesson-nav-footer' }, [
      el('a', {
        className: 'btn btn-secondary',
        href: '#/consulta',
        textContent: '← Voltar à consulta'
      })
    ])
  );

  root.appendChild(article);

  return {
    title: `${cartao.titulo || cartao.id} — Consulta rápida — LAPREVS`,
    element: root
  };
}
