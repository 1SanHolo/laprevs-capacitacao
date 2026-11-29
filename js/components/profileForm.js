import { EXPERIENCIAS, PROJETOS, getProjetoById } from '../projetos.js';
import { escapeHtml } from '../ui.js';

function renderPriorityRadios(selectedProjetos, projetoPrioritario, idPrefix) {
  return selectedProjetos
    .map((projetoId, index) => {
      const projeto = getProjetoById(projetoId);
      if (!projeto) return '';
      const isChecked = projetoPrioritario
        ? projetoPrioritario === projeto.id
        : index === 0;
      return `
        <label class="choice-card">
          <input
            type="radio"
            name="${escapeHtml(idPrefix)}-prioritario"
            value="${escapeHtml(projeto.id)}"
            ${isChecked ? 'checked' : ''}
          />
          <span class="choice-card-text">
            <span class="choice-card-title">${escapeHtml(projeto.nome)}</span>
          </span>
        </label>
      `;
    })
    .join('');
}

export function renderProfileFields({
  selectedProjetos = [],
  projetoPrioritario = null,
  experiencia = null,
  idPrefix = 'perfil'
} = {}) {
  const projetosSet = new Set(selectedProjetos);
  const showPriority = selectedProjetos.length > 1;

  const projetosHtml = PROJETOS.map((projeto) => {
    const checked = projetosSet.has(projeto.id);
    return `
      <label class="choice-card">
        <input
          type="checkbox"
          name="${escapeHtml(idPrefix)}-projetos"
          value="${escapeHtml(projeto.id)}"
          ${checked ? 'checked' : ''}
        />
        <span class="choice-card-text">
          <span class="choice-card-title">${escapeHtml(projeto.nome)}</span>
          <span class="choice-card-desc">${escapeHtml(projeto.descricao)}</span>
        </span>
      </label>
    `;
  }).join('');

  const experienciaHtml = EXPERIENCIAS.map((item) => {
    const checked = experiencia === item.id;
    return `
      <label class="choice-card">
        <input
          type="radio"
          name="${escapeHtml(idPrefix)}-experiencia"
          value="${escapeHtml(item.id)}"
          ${checked ? 'checked' : ''}
        />
        <span class="choice-card-text">
          <span class="choice-card-title">${escapeHtml(item.label)}</span>
        </span>
      </label>
    `;
  }).join('');

  return `
    <fieldset class="form-fieldset">
      <legend class="form-legend">Em quais projetos você vai atuar?</legend>
      <div class="choice-list">
        ${projetosHtml}
      </div>
    </fieldset>

    <fieldset
      class="form-fieldset"
      id="${escapeHtml(idPrefix)}-prioritario-group"
      ${showPriority ? '' : 'hidden'}
    >
      <legend class="form-legend">Qual projeto vem primeiro?</legend>
      <div class="choice-list" id="${escapeHtml(idPrefix)}-prioritario-list">
        ${showPriority ? renderPriorityRadios(selectedProjetos, projetoPrioritario, idPrefix) : ''}
      </div>
    </fieldset>

    <fieldset class="form-fieldset">
      <legend class="form-legend">Você já participou de algum Itinerante?</legend>
      <div class="choice-list">
        ${experienciaHtml}
      </div>
    </fieldset>
  `;
}

export function bindProfileForm(
  formEl,
  { idPrefix = 'perfil', initialPrioritario = null, requireFields = false, onSubmit }
) {
  if (!formEl) return;

  const priorityGroup = formEl.querySelector(`#${idPrefix}-prioritario-group`);
  const priorityList = formEl.querySelector(`#${idPrefix}-prioritario-list`);
  const feedbackEl = formEl.querySelector(`#${idPrefix}-feedback`);
  let currentPrioritario = initialPrioritario;

  const getCheckedProjetos = () =>
    Array.from(formEl.querySelectorAll(`input[name="${idPrefix}-projetos"]:checked`)).map(
      (input) => input.value
    );

  const getSelectedPrioritario = () => {
    const checked = formEl.querySelector(`input[name="${idPrefix}-prioritario"]:checked`);
    return checked ? checked.value : null;
  };

  const getSelectedExperiencia = () => {
    const checked = formEl.querySelector(`input[name="${idPrefix}-experiencia"]:checked`);
    return checked ? checked.value : null;
  };

  const syncPriorityVisibility = () => {
    const checked = getCheckedProjetos();
    const existingChoice = getSelectedPrioritario();
    if (existingChoice && checked.includes(existingChoice)) {
      currentPrioritario = existingChoice;
    } else if (!checked.includes(currentPrioritario)) {
      currentPrioritario = checked[0] || null;
    }

    if (checked.length > 1) {
      if (priorityList) {
        priorityList.innerHTML = renderPriorityRadios(checked, currentPrioritario, idPrefix);
      }
      if (priorityGroup) {
        priorityGroup.hidden = false;
      }
    } else {
      if (priorityGroup) {
        priorityGroup.hidden = true;
      }
      if (priorityList) {
        priorityList.innerHTML = '';
      }
    }
  };

  formEl.addEventListener('change', (event) => {
    const target = event.target;
    if (target?.name === `${idPrefix}-projetos`) {
      syncPriorityVisibility();
    } else if (target?.name === `${idPrefix}-prioritario`) {
      currentPrioritario = target.value;
    }
    if (feedbackEl) {
      feedbackEl.textContent = '';
      feedbackEl.className = 'muted';
    }
  });

  formEl.addEventListener('submit', (event) => {
    event.preventDefault();
    const projetos = getCheckedProjetos();
    const experiencia = getSelectedExperiencia();
    const projetoPrioritario =
      projetos.length === 1
        ? projetos[0]
        : projetos.length > 1
          ? getSelectedPrioritario() || projetos[0]
          : null;

    if (requireFields && (projetos.length === 0 || !experiencia)) {
      if (feedbackEl) {
        feedbackEl.className = 'form-error';
        feedbackEl.textContent =
          'Selecione pelo menos um projeto e informe sua experiência, ou clique em Pular por enquanto.';
      }
      return;
    }

    if (typeof onSubmit === 'function') {
      onSubmit(
        { projetos, projetoPrioritario, experiencia },
        feedbackEl
      );
    }
  });
}
