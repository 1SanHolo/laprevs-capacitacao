/**
 * Cálculo de progresso e estados por módulo, trilha e geral.
 */

import { getProgress } from './storage.js';

function resolveStatus(completed, total) {
  if (total > 0 && completed >= total) {
    return { status: 'concluido', label: 'Concluído' };
  }
  if (completed > 0) {
    return { status: 'em-andamento', label: 'Em andamento' };
  }
  return { status: 'a-fazer', label: 'A fazer' };
}

export function getModuleProgress(modulo, completedSet = null) {
  const set = completedSet || new Set(getProgress().completedLessons);
  const licoes = modulo.licoes || [];
  const total = licoes.length;
  const completed = licoes.filter((l) => set.has(l.id)).length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return {
    completed,
    total,
    percentage,
    ...resolveStatus(completed, total)
  };
}

export function getTrilhaProgress(trilha, completedSet = null) {
  const set = completedSet || new Set(getProgress().completedLessons);
  const modulos = trilha.modulos || [];
  let completed = 0;
  let total = 0;
  for (const modulo of modulos) {
    const modStats = getModuleProgress(modulo, set);
    completed += modStats.completed;
    total += modStats.total;
  }
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return {
    completed,
    total,
    percentage,
    ...resolveStatus(completed, total)
  };
}

export function getOverallProgress(trilhas) {
  const set = new Set(getProgress().completedLessons);
  let completed = 0;
  let total = 0;
  for (const trilha of trilhas) {
    const stats = getTrilhaProgress(trilha, set);
    completed += stats.completed;
    total += stats.total;
  }
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return {
    completed,
    total,
    percentage,
    ...resolveStatus(completed, total)
  };
}
