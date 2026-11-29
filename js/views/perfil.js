import { bindProfileForm, renderProfileFields } from '../components/profileForm.js';
import { getTrilhas } from '../content.js';
import {
  formatOfflineStatusText,
  getOfflineState,
  subscribeOfflineState
} from '../offline.js';
import { getOverallProgress } from '../progress.js';
import {
  clearProgress,
  getProfile,
  getProgress,
  isStorageAvailable,
  saveProfile
} from '../storage.js';
import { escapeHtml, renderProgressBar } from '../ui.js';

function formatDate(isoString) {
  if (!isoString) return 'Nenhuma atividade registrada ainda';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(new Date(isoString));
  } catch (error) {
    return isoString;
  }
}

export async function renderPerfil() {
  const trilhas = await getTrilhas();
  const state = getProgress();
  const profile = getProfile();
  const overall = getOverallProgress(trilhas);
  const storageOk = isStorageAvailable();

  return {
    title: 'Perfil — LAPREVS Capacitação',
    html: `
      <div class="stack-lg">
        <header>
          <h1>Perfil e dados locais</h1>
          <p class="muted">
            Configure seus projetos de atuação e experiência. Nenhum dado pessoal é coletado;
            tudo fica salvo apenas neste navegador.
          </p>
        </header>

        <section class="card stack-md" aria-labelledby="perfil-atuacao-titulo">
          <h2 id="perfil-atuacao-titulo">Projetos e experiência</h2>
          <form id="perfil-form" class="stack-lg" novalidate>
            ${renderProfileFields({
              selectedProjetos: profile?.projetos || [],
              projetoPrioritario: profile?.projetoPrioritario || null,
              experiencia: profile?.experiencia || null,
              idPrefix: 'perfil'
            })}
            <p id="perfil-feedback" class="muted" aria-live="polite" style="margin: 0;"></p>
            <div class="btn-group">
              <button type="submit" class="btn btn-primary">Salvar perfil</button>
            </div>
          </form>
        </section>

        <section class="card stack-md" aria-labelledby="perfil-resumo-titulo">
          <h2 id="perfil-resumo-titulo">Resumo da conta local</h2>
          <p>
            <strong>Armazenamento local (localStorage):</strong>
            ${storageOk ? 'Ativo e funcionando' : 'Indisponível (usando memória temporária)'}
          </p>
          <p>
            <strong>Última atualização do progresso:</strong>
            <span id="perfil-updated-at">${escapeHtml(formatDate(state.updatedAt))}</span>
          </p>
          <div id="perfil-progress-container">
            ${renderProgressBar(overall, 'Progresso total salvo localmente')}
          </div>
        </section>

        <section class="card stack-md" aria-labelledby="perfil-offline-titulo">
          <h2 id="perfil-offline-titulo">Uso offline</h2>
          <p style="margin-bottom: 0;">
            <strong>Estado:</strong>
            <span id="perfil-offline-status" aria-live="polite">${escapeHtml(
              formatOfflineStatusText(getOfflineState())
            )}</span>
          </p>
          <ul style="margin-bottom: 0;">
            <li>
              <strong>Android (Chrome):</strong> menu ⋮ → Instalar aplicativo ou Adicionar à tela inicial.
            </li>
            <li>
              <strong>iPhone (Safari):</strong> Compartilhar → Adicionar à Tela de Início.
            </li>
          </ul>
          <div class="pegadinhas-box" role="note">
            <p style="margin-bottom: 0;">
              No iPhone, instale na tela inicial: o navegador pode apagar os dados do site depois de cerca de 7 dias sem uso.
            </p>
          </div>
        </section>

        <section class="card stack-md" aria-labelledby="perfil-acoes-titulo">
          <h2 id="perfil-acoes-titulo">Gerenciar progresso</h2>
          <p class="muted">
            Use a opção abaixo caso queira reiniciar a contagem de lições concluídas neste dispositivo.
          </p>
          <div class="btn-group">
            <button type="button" id="reset-progress-btn" class="btn btn-danger-outline">
              Limpar progresso local
            </button>
          </div>
          <p id="reset-feedback" class="muted" aria-live="polite" style="margin-bottom: 0;"></p>
        </section>
      </div>
    `,
    onMount(root) {
      const perfilForm = root.querySelector('#perfil-form');
      bindProfileForm(perfilForm, {
        idPrefix: 'perfil',
        initialPrioritario: profile?.projetoPrioritario || null,
        requireFields: false,
        onSubmit(data, feedbackEl) {
          saveProfile(data);
          if (feedbackEl) {
            feedbackEl.className = 'form-success';
            feedbackEl.textContent = 'Perfil salvo com sucesso.';
          }
        }
      });

      const offlineStatusEl = root.querySelector('#perfil-offline-status');
      if (offlineStatusEl) {
        const unsubscribe = subscribeOfflineState((nextState) => {
          if (!offlineStatusEl.isConnected) {
            unsubscribe();
            return;
          }
          offlineStatusEl.textContent = formatOfflineStatusText(nextState);
        });
      }

      const resetBtn = root.querySelector('#reset-progress-btn');
      const feedbackEl = root.querySelector('#reset-feedback');
      const updatedEl = root.querySelector('#perfil-updated-at');
      const progressEl = root.querySelector('#perfil-progress-container');
      let awaitingConfirm = false;

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (!awaitingConfirm) {
            awaitingConfirm = true;
            resetBtn.textContent = 'Confirmar limpeza do progresso';
            if (feedbackEl) {
              feedbackEl.textContent =
                'Clique novamente para confirmar a exclusão do progresso local.';
            }
            return;
          }

          clearProgress();
          awaitingConfirm = false;
          resetBtn.textContent = 'Limpar progresso local';

          const nextOverall = getOverallProgress(trilhas);
          if (progressEl) {
            progressEl.innerHTML = renderProgressBar(
              nextOverall,
              'Progresso total salvo localmente'
            );
          }
          if (updatedEl) {
            updatedEl.textContent = formatDate(null);
          }
          if (feedbackEl) {
            feedbackEl.textContent = 'Progresso local limpo com sucesso.';
          }
        });
      }
    }
  };
}
