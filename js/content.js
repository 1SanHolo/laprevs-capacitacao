/**
 * Camada de carregamento dos arquivos JSON de conteúdo (caminhos sempre relativos).
 */

let trilhasCache = null;
const licoesCache = new Map();
let cartoesCache = null;
let casosCache = null;
const casosDetailCache = new Map();
let eventosCache = null;

async function fetchJson(relativePath) {
  const response = await fetch(relativePath, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`Erro ao carregar ${relativePath} (HTTP ${response.status})`);
  }
  return response.json();
}

export async function getTrilhas() {
  if (trilhasCache) return trilhasCache;
  const data = await fetchJson('content/trilhas.json');
  trilhasCache = Array.isArray(data.trilhas) ? data.trilhas : [];
  return trilhasCache;
}

export async function getTrilhaById(trilhaId) {
  const trilhas = await getTrilhas();
  return trilhas.find((t) => t.id === trilhaId) || null;
}

export async function getModulo(trilhaId, moduloId) {
  const trilha = await getTrilhaById(trilhaId);
  if (!trilha) return null;
  const modulo = (trilha.modulos || []).find((m) => m.id === moduloId) || null;
  if (!modulo) return null;
  return { trilha, modulo };
}

export async function findLessonContext(lessonId) {
  const trilhas = await getTrilhas();
  for (const trilha of trilhas) {
    const modulos = trilha.modulos || [];
    for (const modulo of modulos) {
      const licoes = modulo.licoes || [];
      const index = licoes.findIndex((l) => l.id === lessonId);
      if (index !== -1) {
        return {
          trilha,
          modulo,
          licaoMeta: licoes[index],
          index,
          prevLicao: index > 0 ? licoes[index - 1] : null,
          nextLicao: index < licoes.length - 1 ? licoes[index + 1] : null
        };
      }
    }
  }
  return null;
}

export async function getLicaoById(lessonId) {
  if (licoesCache.has(lessonId)) {
    return licoesCache.get(lessonId);
  }
  const safeId = encodeURIComponent(lessonId);
  const data = await fetchJson(`content/licoes/${safeId}.json`);
  licoesCache.set(lessonId, data);
  return data;
}

export async function getCartoesConsulta() {
  if (cartoesCache) return cartoesCache;
  const data = await fetchJson('consulta/cartoes.json');
  cartoesCache = Array.isArray(data.cartoes) ? data.cartoes : [];
  return cartoesCache;
}

export async function getCartaoConsultaById(cartaoId) {
  const cartoes = await getCartoesConsulta();
  return cartoes.find((c) => c.id === cartaoId) || null;
}

export async function getCasosSimulado() {
  if (casosCache) return casosCache;
  const data = await fetchJson('casos/index.json');
  casosCache = Array.isArray(data) ? data : (Array.isArray(data.casos) ? data.casos : []);
  return casosCache;
}

export async function getCasoSimuladoById(casoId) {
  if (!casoId) return null;
  if (casosDetailCache.has(casoId)) {
    return casosDetailCache.get(casoId);
  }
  const index = await getCasosSimulado();
  const meta = index.find((item) => item.id === casoId) || null;
  if (!meta) return null;

  const rawPath = typeof meta.arquivo === 'string' ? meta.arquivo.trim() : '';
  const safePath =
    rawPath && !rawPath.startsWith('/') && !rawPath.includes('..')
      ? rawPath
      : `casos/${encodeURIComponent(casoId)}.json`;

  const data = await fetchJson(safePath);
  casosDetailCache.set(casoId, data);
  return data;
}

export async function getEventos() {
  if (eventosCache) return eventosCache;
  const data = await fetchJson('content/eventos.json');
  eventosCache = Array.isArray(data.eventos) ? data.eventos : [];
  return eventosCache;
}
