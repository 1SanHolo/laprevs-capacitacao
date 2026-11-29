/**
 * Definições de projetos de atuação, experiências e mapeamento para trilhas.
 */

export const PROJETOS = [
  {
    id: 'caminho-do-acordo',
    nome: 'Caminho do Acordo',
    descricao: 'benefícios sem perícia (rural/indígena)',
    trilhaId: 'caminho-do-acordo'
  },
  {
    id: 'jefi',
    nome: 'JEFI',
    descricao: 'Juizado Especial Federal Itinerante',
    trilhaId: 'jefi-pop-rua'
  },
  {
    id: 'pop-rua',
    nome: 'Pop Rua Jud',
    descricao: 'atendimento à população em situação de rua',
    trilhaId: 'jefi-pop-rua'
  }
];

export const EXPERIENCIAS = [
  { id: 'nunca', label: 'Nunca' },
  { id: 'ja-participei', label: 'Já participei de 1 ou 2' },
  { id: 'veterano', label: 'Sou veterano' }
];

export const PROJETO_TRILHA_MAP = {
  'caminho-do-acordo': 'caminho-do-acordo',
  jefi: 'jefi-pop-rua',
  'pop-rua': 'jefi-pop-rua'
};

export function getTrilhaIdForProjeto(projetoId) {
  return PROJETO_TRILHA_MAP[projetoId] || 'nucleo-comum';
}

export function getProjetoById(projetoId) {
  return PROJETOS.find((p) => p.id === projetoId) || null;
}

export function getHighlightedTrilhaIds(profile) {
  const ids = new Set(['nucleo-comum']);
  const projetos = Array.isArray(profile?.projetos) ? profile.projetos : [];
  for (const projetoId of projetos) {
    const trilhaId = PROJETO_TRILHA_MAP[projetoId];
    if (trilhaId) {
      ids.add(trilhaId);
    }
  }
  return ids;
}
