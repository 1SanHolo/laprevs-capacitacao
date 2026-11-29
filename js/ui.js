/**
 * Utilitários compartilhados de interface e sanitização HTML.
 */

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getTrilhaStyleVars(trilha) {
  const corVar = trilha?.corVar || '--cor-primaria';
  return `--trilha-cor: var(${corVar}); --trilha-cor-suave: var(${corVar}-suave, var(--cor-primaria-suave));`;
}

export function renderStatusBadge(status, label) {
  return `<span class="badge badge-${escapeHtml(status)}">${escapeHtml(label)}</span>`;
}

export function renderProgressBar({ completed, total, percentage }, ariaLabel = 'Progresso') {
  return `
    <div class="progress-wrapper">
      <div class="progress-meta">
        <span>${completed} de ${total} lições</span>
        <span>${percentage}%</span>
      </div>
      <div
        class="progress-track"
        role="progressbar"
        aria-label="${escapeHtml(ariaLabel)}"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow="${percentage}"
      >
        <div class="progress-fill" style="width: ${percentage}%"></div>
      </div>
    </div>
  `;
}

export function renderErrorState(message) {
  return `
    <section class="card empty-state" role="alert">
      <h1>Não foi possível carregar esta página</h1>
      <p>${escapeHtml(message || 'Ocorreu um erro inesperado ao carregar os dados.')}</p>
      <div class="btn-group" style="justify-content: center;">
        <a class="btn btn-primary" href="#/">Voltar ao início</a>
      </div>
    </section>
  `;
}

/**
 * Cria um elemento DOM de forma segura (sem innerHTML).
 */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  if (attrs && typeof attrs === 'object') {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'className') {
        node.className = value;
      } else if (key === 'textContent') {
        node.textContent = value;
      } else if (key === 'style' && typeof value === 'string') {
        node.setAttribute('style', value);
      } else if (key === 'dataset' && typeof value === 'object') {
        for (const [dataKey, dataVal] of Object.entries(value)) {
          node.dataset[dataKey] = dataVal;
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (value === true) {
        node.setAttribute(key, '');
      } else {
        node.setAttribute(key, String(value));
      }
    }
  }

  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === undefined || child === null || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      node.appendChild(document.createTextNode(String(child)));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

/**
 * Insere texto com suporte mínimo e seguro apenas a **negrito**, usando textContent/createTextNode.
 */
export function appendFormattedText(parent, text) {
  const str = String(text ?? '');
  const boldRegex = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match;

  while ((match = boldRegex.exec(str)) !== null) {
    if (match.index > lastIndex) {
      parent.appendChild(document.createTextNode(str.slice(lastIndex, match.index)));
    }
    const strong = document.createElement('strong');
    strong.textContent = match[1];
    parent.appendChild(strong);
    lastIndex = boldRegex.lastIndex;
  }

  if (lastIndex < str.length) {
    parent.appendChild(document.createTextNode(str.slice(lastIndex)));
  }

  return parent;
}

export function createStatusBadge(status, label) {
  return el('span', {
    className: `badge badge-${status}`,
    textContent: label
  });
}

export function formatIsoDateBR(isoDate) {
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

export function createProgressBarElement({ completed, total, percentage }, ariaLabel = 'Progresso') {
  return el('div', { className: 'progress-wrapper' }, [
    el('div', { className: 'progress-meta' }, [
      el('span', { textContent: `${completed} de ${total} lições` }),
      el('span', { textContent: `${percentage}%` })
    ]),
    el(
      'div',
      {
        className: 'progress-track',
        role: 'progressbar',
        'aria-label': ariaLabel,
        'aria-valuemin': '0',
        'aria-valuemax': '100',
        'aria-valuenow': String(percentage)
      },
      [
        el('div', {
          className: 'progress-fill',
          style: `width: ${percentage}%`
        })
      ]
    )
  ]);
}
