/**
 * Módulo de persistência de progresso da LAPREVS.
 * Concentra TODA leitura e gravação de estado em localStorage (com try/catch),
 * permitindo futura substituição por API/backend sem alterar as demais camadas.
 */

const STORAGE_KEY = 'laprevs_capacitacao_progresso_v1';
const PROFILE_KEY = 'laprevs_capacitacao_perfil_v1';

const VALID_PROJETOS = new Set(['caminho-do-acordo', 'jefi', 'pop-rua']);
const VALID_EXPERIENCIAS = new Set(['nunca', 'ja-participei', 'veterano']);

// Fallback em memória caso localStorage esteja bloqueado no navegador
let memoryFallback = {
  completedLessons: [],
  quizBestScores: {},
  updatedAt: null
};

let profileMemoryFallback = null;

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
