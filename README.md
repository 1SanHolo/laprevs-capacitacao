# LAPREVS — Plataforma de Capacitação

Esqueleto de plataforma web estática (HTML, CSS e JavaScript puros com módulos ES) da **LAPREVS** (Liga Acadêmica de Prática Jurídica em Seguridade Social, UFMS) para capacitação de alunos que atuam em Itinerantes da Justiça Federal.

## Características principais

- **Mobile-first** e responsiva (barra inferior com 5 itens no celular e menu superior fixo no computador).
- **Sem build e sem backend**: funciona diretamente com arquivos estáticos e JSONs separados do código.
- **Compatível com GitHub Pages em subpasta** (`/nome-do-repo/`), usando apenas caminhos relativos e roteamento por hash (`#/rota`).
- **Persistência isolada** em `js/storage.js` (atualmente via `localStorage` com `try/catch`).

## Estrutura do repositório

```text
.
├── index.html
├── README.md
├── CONTRIBUTING.md
├── assets/
│   ├── css/
│   │   ├── tokens.css       # Variáveis CSS de cores, trilhas e fonte
│   │   ├── base.css         # Estilos base e acessibilidade
│   │   ├── layout.css       # Estrutura responsiva (mobile e desktop)
│   │   └── components.css   # Cartões, barras de progresso, botões e lição
│   └── img/
│       └── laprevs-logo.png # Substitua pelo logo oficial da LAPREVS
├── js/
│   ├── main.js              # Registro das rotas e inicialização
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
│   └── index.json           # Índice dos casos de simulado (vazio inicialmente)
└── consulta/
    └── cartoes.json         # Cartões de consulta rápida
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

1. Crie um repositório no GitHub (por exemplo, `laprevs-capacitacao`) e envie todos os arquivos desta pasta para a branch `main`.
2. No GitHub, abra **Settings** > **Pages**.
3. Em **Build and deployment**, selecione:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` e pasta `/ (root)`
4. Clique em **Save**.
5. Aguarde alguns instantes e acesse a URL publicada (`https://<usuario-ou-org>.github.io/<nome-do-repo>/`).
