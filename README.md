# LAPREVS — Plataforma de Capacitação

Esqueleto de plataforma web estática (HTML, CSS e JavaScript puros com módulos ES) da **LAPREVS** (Liga Acadêmica de Prática Jurídica em Seguridade Social, UFMS) para capacitação de alunos que atuam em Itinerantes da Justiça Federal.

## Características principais

- **Mobile-first** e responsiva (barra inferior com 5 itens no celular e menu superior fixo no computador).
- **Sem build e sem backend**: funciona diretamente com arquivos estáticos e JSONs separados do código.
- **PWA e modo offline**: após a primeira visita com internet, o Service Worker (`service-worker.js`) armazena em cache os arquivos listados em `precache.json` para que o site funcione 100% offline.
- **Compatível com GitHub Pages em subpasta** (`/nome-do-repo/`), usando apenas caminhos relativos e roteamento por hash (`#/rota`).
- **Persistência isolada** em `js/storage.js` (atualmente via `localStorage` com `try/catch`).

## Estrutura do repositório

```text
.
├── index.html
├── manifest.webmanifest
├── precache.json
├── service-worker.js
├── README.md
├── CONTRIBUTING.md
├── assets/
│   ├── css/
│   │   ├── tokens.css       # Variáveis CSS de cores, trilhas e fonte
│   │   ├── base.css         # Estilos base e acessibilidade
│   │   ├── layout.css       # Estrutura responsiva (mobile e desktop)
│   │   └── components.css   # Cartões, barras de progresso, botões e lição
│   └── img/
│       ├── icons/           # Ícones PWA (192x192, 512x512, maskable e apple-touch-icon)
│       └── laprevs-logo.png # Substitua pelo logo oficial da LAPREVS
├── js/
│   ├── main.js              # Registro das rotas e inicialização
│   ├── offline.js           # Registro do Service Worker, faixa offline e versão
│   ├── router.js            # Roteador por hash (#/rota)
│   ├── storage.js           # Leitura e gravação de perfil e progresso (localStorage)
│   ├── content.js           # Leitura dos JSONs em content/, consulta/ e casos/
│   ├── projetos.js          # Projetos de atuação e mapeamento para trilhas
│   ├── progress.js          # Cálculo de progresso por módulo, trilha e geral
│   ├── ui.js                # Helpers de interface e sanitização
│   ├── components/          # Formulários e blocos reutilizáveis
│   └── views/               # Telas da plataforma
├── content/
│   ├── trilhas.json         # Catálogo das trilhas, módulos e índice de lições
│   ├── eventos.json         # Próximos Itinerantes exibidos na página inicial
│   └── licoes/              # Um arquivo JSON por lição
├── casos/
│   └── index.json           # Índice dos casos de simulado
├── consulta/
│   └── cartoes.json         # Cartões de consulta rápida
└── tools/
    ├── gerar_precache.py    # Gera precache.json com versão SHA-1
    └── atualizar-offline.bat
```

## Personalização visual

- **Logo**: substitua o arquivo `assets/img/laprevs-logo.png` mantendo o mesmo nome.
- **Cores e fonte**: edite as variáveis em `assets/css/tokens.css` (incluindo `--fonte-principal`, `--cor-primaria`, `--cor-trilha-nucleo-comum`, `--cor-trilha-caminho-do-acordo` e `--cor-trilha-jefi-pop-rua`).

## Como rodar localmente

Por usar módulos ES (`type="module"`) e `fetch()` para carregar os arquivos JSON, o navegador bloqueia a execução ao abrir `index.html` diretamente via `file://`. Rode um servidor HTTP simples na pasta do projeto:

### Opção 1: Python 3

```bash
python -m http.server 8000
```

Depois, abra `http://localhost:8000/` no navegador.

### Opção 2: Node.js (`npx serve`)

```bash
npx serve .
```

### Testando em subpasta (simulando o GitHub Pages)

Para validar que todos os caminhos relativos funcionam quando hospedado em `/nome-do-repo/`, suba o servidor na pasta **pai** do repositório e acesse:

```text
http://localhost:8000/laprevs-capacitacao/
```

## Como publicar no GitHub Pages

1. **Antes de todo commit**, execute `tools/atualizar-offline.bat` (ou `python tools/gerar_precache.py`) para atualizar `precache.json` com os arquivos novos ou alterados e gerar a nova versão do cache.
2. Crie um repositório no GitHub (por exemplo, `laprevs-capacitacao`) e envie todos os arquivos desta pasta para a branch `main`.
3. No GitHub, abra **Settings** > **Pages**.
4. Em **Build and deployment**, selecione:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` e pasta `/ (root)`
5. Clique em **Save**.
6. Aguarde alguns instantes e acesse a URL publicada (`https://<usuario-ou-org>.github.io/<nome-do-repo>/`).

## Modo offline (PWA)

- **Como funciona:** após o primeiro acesso com internet, o `service-worker.js` baixa e armazena em cache todos os arquivos listados em `precache.json` (usando estratégia **rede primeiro** com limite de 3 segundos e cópia em cache como fallback). Os dados de progresso, perfil, checklists e simulados continuam salvos localmente no aparelho. Vídeos externos (YouTube) não são armazenados offline.
- **Atualização obrigatória antes de todo commit:** rode `tools/atualizar-offline.bat` no Windows (ou `python tools/gerar_precache.py`) sempre que adicionar, remover ou editar lições, cartões, casos ou código.
- **Como testar no navegador:** abra o site em servidor local (`http://localhost:8000/`), acesse **DevTools** → **Application** → **Service Workers**, verifique se o worker está ativo (`activated`) e marque a caixa **Offline** (ou mude o throttling de rede para **Offline**). Recarregue a página e navegue pelas trilhas, consulta e simulados.
- **Como limpar os dados em cache:** em **DevTools** → **Application** → **Storage**, clique em **Clear site data** (ou apague o cache `laprevs-*` em **Cache Storage**).
