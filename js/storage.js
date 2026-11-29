/**
 * Módulo de persistência de progresso da LAPREVS.
 * Concentra TODA leitura e gravação de estado em localStorage (com try/catch),
 * permitindo futura substituição por API/backend sem alterar as demais camadas.
 */

const STORAGE_KEY = 'laprevs_capacitacao_progresso_v1';
const PROFILE_KEY = 'laprevs_capacitacao_perfil_v1';
const CONSULTA_CHECKLIST_KEY = 'laprevs_capacitacao_consulta_checklist_v1';
const CONSULTA_FILTERS_KEY = 'laprevs_capacitacao_consulta_filtros_v1';
const SIMULADOS_KEY = 'laprevs_capacitacao_simulados_v1';

const VALID_PROJETOS = new Set(['caminho-do-acordo', 'jefi', 'pop-rua']);
const VALID_EXPERIENCIAS = new Set(['nunca', 'ja-participei', 'veterano']);
const VALID_CATEGORIAS_CONSULTA = new Set(['todas', 'beneficio', 'documento', 'procedimento']);

// Fallback em memória caso localStorage esteja bloqueado no navegador
let memoryFallback = {
  completedLessons: [],
  quizBestScores: {},
  updatedAt: null
};

let profileMemoryFallback = null;
let consultaChecklistMemoryFallback = {};
let consultaFiltersMemoryFallback = null;
let simuladosMemoryFallback = {};

function normalizeQuizScores(rawScores) {
  if (!rawScores || typeof rawScores !== 'object' || Array.isArray(rawScores)) {
    return {};
  }
  const normalized = {};
  for (const [lessonId, entry] of Object.entries(rawScores)) {
    if (
      typeof lessonId === 'string' &&
      lessonId.trim() !== '' &&
      entry &&
      typeof entry === 'object' &&
      Number.isFinite(entry.score) &&
      Number.isFinite(entry.total) &&
      entry.total > 0
    ) {
      normalized[lessonId] = {
        score: Math.max(0, Math.min(entry.total, Math.trunc(entry.score))),
        total: Math.trunc(entry.total),
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : null
      };
    }
  }
  return normalized;
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') {
    return { completedLessons: [], quizBestScores: {}, updatedAt: null };
  }
  const lessons = Array.isArray(raw.completedLessons)
    ? Array.from(new Set(raw.completedLessons.filter((id) => typeof id === 'string' && id.trim() !== '')))
    : [];
  const quizBestScores = normalizeQuizScores(raw.quizBestScores);
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;
  return { completedLessons: lessons, quizBestScores, updatedAt };
}

function readRawState() {
  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      return { completedLessons: [], quizBestScores: {}, updatedAt: null };
    }
    return normalizeState(JSON.parse(serialized));
  } catch (error) {
    return normalizeState(memoryFallback);
  }
}

function writeRawState(state) {
  const normalized = normalizeState({
    ...state,
    updatedAt: new Date().toISOString()
  });
  memoryFallback = normalized;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch (error) {
    // Mantém fallback em memória se localStorage falhar (ex.: cota ou modo privado restrito)
  }
  return normalized;
}

export function isStorageAvailable() {
  const testKey = '__laprevs_storage_test__';
  try {
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch (error) {
    return false;
  }
}

export function getProgress() {
  return readRawState();
}

export function isLessonCompleted(lessonId) {
  if (!lessonId) return false;
  const state = readRawState();
  return state.completedLessons.includes(lessonId);
}

export function setLessonCompleted(lessonId, completed) {
  if (!lessonId) return readRawState();
  const state = readRawState();
  const set = new Set(state.completedLessons);
  if (completed) {
    set.add(lessonId);
  } else {
    set.delete(lessonId);
  }
  return writeRawState({
    ...state,
    completedLessons: Array.from(set)
  });
}

export function toggleLessonCompleted(lessonId) {
  const currentlyCompleted = isLessonCompleted(lessonId);
  const nextCompleted = !currentlyCompleted;
  const state = setLessonCompleted(lessonId, nextCompleted);
  return {
    completed: nextCompleted,
    state
  };
}

export function clearProgress() {
  memoryFallback = { completedLessons: [], quizBestScores: {}, updatedAt: null };
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    // Ignora falha de remoção se localStorage estiver indisponível
  }
  return { completedLessons: [], quizBestScores: {}, updatedAt: null };
}

export function getQuizBestScore(lessonId) {
  if (!lessonId) return null;
  const state = readRawState();
  return state.quizBestScores[lessonId] || null;
}

export function getAllQuizBestScores() {
  const state = readRawState();
  return { ...state.quizBestScores };
}

export function saveQuizScore(lessonId, score, total) {
  if (!lessonId || !Number.isFinite(score) || !Number.isFinite(total) || total <= 0) {
    return getQuizBestScore(lessonId);
  }
  const cleanTotal = Math.trunc(total);
  const cleanScore = Math.max(0, Math.min(cleanTotal, Math.trunc(score)));
  const state = readRawState();
  const existing = state.quizBestScores[lessonId];

  const isBetter =
    !existing ||
    existing.total !== cleanTotal ||
    cleanScore > existing.score;

  if (isBetter) {
    const nextScores = {
      ...state.quizBestScores,
      [lessonId]: {
        score: cleanScore,
        total: cleanTotal,
        updatedAt: new Date().toISOString()
      }
    };
    const updated = writeRawState({
      ...state,
      quizBestScores: nextScores
    });
    return updated.quizBestScores[lessonId];
  }

  return existing;
}

function normalizeProfile(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const projetos = Array.isArray(raw.projetos)
    ? Array.from(new Set(raw.projetos.filter((id) => VALID_PROJETOS.has(id))))
    : [];

  let projetoPrioritario =
    typeof raw.projetoPrioritario === 'string' && projetos.includes(raw.projetoPrioritario)
      ? raw.projetoPrioritario
      : null;

  if (!projetoPrioritario && projetos.length === 1) {
    projetoPrioritario = projetos[0];
  }

  const experiencia =
    typeof raw.experiencia === 'string' && VALID_EXPERIENCIAS.has(raw.experiencia)
      ? raw.experiencia
      : null;

  const pulado = Boolean(raw.pulado);
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;

  return {
    projetos,
    projetoPrioritario,
    experiencia,
    pulado,
    updatedAt
  };
}

function writeRawProfile(profile) {
  const normalized = normalizeProfile({
    ...profile,
    updatedAt: new Date().toISOString()
  });
  profileMemoryFallback = normalized;
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(normalized));
  } catch (error) {
    // Mantém fallback em memória se localStorage falhar
  }
  return normalized;
}

export function getProfile() {
  try {
    const serialized = window.localStorage.getItem(PROFILE_KEY);
    if (!serialized) {
      return profileMemoryFallback ? normalizeProfile(profileMemoryFallback) : null;
    }
    return normalizeProfile(JSON.parse(serialized));
  } catch (error) {
    return profileMemoryFallback ? normalizeProfile(profileMemoryFallback) : null;
  }
}

export function hasProfile() {
  return getProfile() !== null;
}

export function saveProfile({ projetos = [], projetoPrioritario = null, experiencia = null } = {}) {
  return writeRawProfile({
    projetos,
    projetoPrioritario,
    experiencia,
    pulado: false
  });
}

export function skipWelcome() {
  return writeRawProfile({
    projetos: [],
    projetoPrioritario: null,
    experiencia: null,
    pulado: true
  });
}

export function setProjectFromEvent(projetoId) {
  if (!VALID_PROJETOS.has(projetoId)) {
    return getProfile();
  }
  const current = getProfile() || {
    projetos: [],
    projetoPrioritario: null,
    experiencia: null
  };
  const nextProjetos = Array.from(new Set([...(current.projetos || []), projetoId]));
  return writeRawProfile({
    projetos: nextProjetos,
    projetoPrioritario: projetoId,
    experiencia: current.experiencia || null,
    pulado: false
  });
}

function normalizeConsultaChecklists(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const normalized = {};
  for (const [cardId, items] of Object.entries(raw)) {
    if (typeof cardId === 'string' && cardId.trim() !== '' && Array.isArray(items)) {
      const cleanItems = Array.from(
        new Set(items.filter((k) => typeof k === 'string' && k.trim() !== ''))
      );
      if (cleanItems.length > 0) {
        normalized[cardId] = cleanItems;
      }
    }
  }
  return normalized;
}

function readRawConsultaChecklists() {
  try {
    const serialized = window.localStorage.getItem(CONSULTA_CHECKLIST_KEY);
    if (!serialized) {
      return normalizeConsultaChecklists(consultaChecklistMemoryFallback);
    }
    return normalizeConsultaChecklists(JSON.parse(serialized));
  } catch (error) {
    return normalizeConsultaChecklists(consultaChecklistMemoryFallback);
  }
}

function writeRawConsultaChecklists(map) {
  const normalized = normalizeConsultaChecklists(map);
  consultaChecklistMemoryFallback = normalized;
  try {
    window.localStorage.setItem(CONSULTA_CHECKLIST_KEY, JSON.stringify(normalized));
  } catch (error) {
    // Mantém fallback em memória se localStorage falhar
  }
  return normalized;
}

export function getConsultaChecklist(cardId) {
  if (!cardId) return [];
  const all = readRawConsultaChecklists();
  return all[cardId] || [];
}

export function setConsultaChecklistItem(cardId, itemKey, checked) {
  if (!cardId || !itemKey) return getConsultaChecklist(cardId);
  const all = readRawConsultaChecklists();
  const set = new Set(all[cardId] || []);
  if (checked) {
    set.add(itemKey);
  } else {
    set.delete(itemKey);
  }
  const next = { ...all };
  if (set.size > 0) {
    next[cardId] = Array.from(set);
  } else {
    delete next[cardId];
  }
  const updated = writeRawConsultaChecklists(next);
  return updated[cardId] || [];
}

export function clearConsultaChecklist(cardId) {
  if (!cardId) return [];
  const all = readRawConsultaChecklists();
  if (!(cardId in all)) return [];
  const next = { ...all };
  delete next[cardId];
  writeRawConsultaChecklists(next);
  return [];
}

function normalizeConsultaFilters(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const q = typeof raw.q === 'string' ? raw.q : '';
  const projeto =
    raw.projeto === 'todos' || VALID_PROJETOS.has(raw.projeto) ? raw.projeto : 'todos';
  const categoria = VALID_CATEGORIAS_CONSULTA.has(raw.categoria) ? raw.categoria : 'todas';
  const priorityRef =
    typeof raw.priorityRef === 'string' && VALID_PROJETOS.has(raw.priorityRef)
      ? raw.priorityRef
      : null;
  return { q, projeto, categoria, priorityRef };
}

export function getConsultaFilters() {
  try {
    const serialized = window.sessionStorage.getItem(CONSULTA_FILTERS_KEY);
    if (!serialized) {
      return consultaFiltersMemoryFallback
        ? normalizeConsultaFilters(consultaFiltersMemoryFallback)
        : null;
    }
    return normalizeConsultaFilters(JSON.parse(serialized));
  } catch (error) {
    return consultaFiltersMemoryFallback
      ? normalizeConsultaFilters(consultaFiltersMemoryFallback)
      : null;
  }
}

export function saveConsultaFilters({
  q = '',
  projeto = 'todos',
  categoria = 'todas',
  priorityRef = null
} = {}) {
  const normalized = normalizeConsultaFilters({ q, projeto, categoria, priorityRef });
  consultaFiltersMemoryFallback = normalized;
  try {
    window.sessionStorage.setItem(CONSULTA_FILTERS_KEY, JSON.stringify(normalized));
  } catch (error) {
    // Mantém fallback em memória se sessionStorage estiver indisponível
  }
  return normalized;
}

function normalizeSimuladoAttempt(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const casoId = typeof raw.casoId === 'string' && raw.casoId.trim() ? raw.casoId.trim() : null;
  if (!casoId) return null;
  const nota = Number.isFinite(raw.nota)
    ? Math.max(0, Math.min(100, Math.round(raw.nota)))
    : 0;
  const data = typeof raw.data === 'string' && raw.data.trim() ? raw.data : new Date().toISOString();
  const etapas = Array.isArray(raw.etapas)
    ? raw.etapas.map((etapa, idx) => ({
        etapaIndex: Number.isFinite(etapa?.etapaIndex) ? Math.trunc(etapa.etapaIndex) : idx,
        tipo: typeof etapa?.tipo === 'string' ? etapa.tipo : '',
        acertos: Number.isFinite(etapa?.acertos) ? Math.max(0, Math.trunc(etapa.acertos)) : 0,
        total: Number.isFinite(etapa?.total) ? Math.max(0, Math.trunc(etapa.total)) : 0,
        indevidas: Number.isFinite(etapa?.indevidas) ? Math.max(0, Math.trunc(etapa.indevidas)) : 0,
        pontos: Number.isFinite(etapa?.pontos)
          ? Math.max(0, Math.min(1, Number(etapa.pontos)))
          : 0
      }))
    : [];
  return { casoId, data, nota, etapas };
}

function normalizeSimuladosMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const normalized = {};
  for (const [casoId, entry] of Object.entries(raw)) {
    if (typeof casoId !== 'string' || !casoId.trim() || !entry || typeof entry !== 'object') {
      continue;
    }
    const ultimaTentativa = normalizeSimuladoAttempt(entry.ultimaTentativa);
    const melhorNota = Number.isFinite(entry.melhorNota)
      ? Math.max(0, Math.min(100, Math.round(entry.melhorNota)))
      : ultimaTentativa
        ? ultimaTentativa.nota
        : 0;
    normalized[casoId] = {
      melhorNota: ultimaTentativa ? Math.max(melhorNota, ultimaTentativa.nota) : melhorNota,
      ultimaTentativa
    };
  }
  return normalized;
}

function readRawSimulados() {
  try {
    const serialized = window.localStorage.getItem(SIMULADOS_KEY);
    if (!serialized) {
      return normalizeSimuladosMap(simuladosMemoryFallback);
    }
    return normalizeSimuladosMap(JSON.parse(serialized));
  } catch (error) {
    return normalizeSimuladosMap(simuladosMemoryFallback);
  }
}

function writeRawSimulados(map) {
  const normalized = normalizeSimuladosMap(map);
  simuladosMemoryFallback = normalized;
  try {
    window.localStorage.setItem(SIMULADOS_KEY, JSON.stringify(normalized));
  } catch (error) {
    // Mantém fallback em memória se localStorage falhar
  }
  return normalized;
}

export function getSimuladoProgress(casoId) {
  if (!casoId) return null;
  const all = readRawSimulados();
  return all[casoId] || null;
}

export function getAllSimuladoProgress() {
  return readRawSimulados();
}

export function saveSimuladoAttempt(attempt) {
  const cleanAttempt = normalizeSimuladoAttempt(attempt);
  if (!cleanAttempt) return null;
  const all = readRawSimulados();
  const prev = all[cleanAttempt.casoId];
  const melhorNota = prev
    ? Math.max(prev.melhorNota, cleanAttempt.nota)
    : cleanAttempt.nota;
  const updated = writeRawSimulados({
    ...all,
    [cleanAttempt.casoId]: {
      melhorNota,
      ultimaTentativa: cleanAttempt
    }
  });
  return updated[cleanAttempt.casoId];
}
