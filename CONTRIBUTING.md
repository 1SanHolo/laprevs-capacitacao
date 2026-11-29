# Guia de Contribuição — LAPREVS Capacitação

Este guia explica passo a passo como adicionar conteúdo à plataforma sem precisar alterar a programação das páginas.

> **Importante:** nunca inclua dados de pessoas reais nos textos, lições, cartões ou casos simulados. Utilize apenas dados fictícios ou genéricos.

---

## Modelo completo da lição (`content/licoes/<id>.json`)

Somente `id` e `titulo` são obrigatórios; todos os demais campos são opcionais:

- `id`: identificador único da lição (deve coincidir com o nome do arquivo `.json` e com o registro em `content/trilhas.json`).
- `titulo`: título exibido na página da lição e nas listas.
- `trilha`: ID da trilha (`"nucleo-comum"`, `"caminho-do-acordo"` ou `"jefi-pop-rua"`).
- `modulo`: ID do módulo (ex.: `"modulo-1"`).
- `status`: `"rascunho"` (exibe o selo **Em revisão**) ou `"revisado"`.
- `revisadoEm`: data da última revisão em formato ISO (`"AAAA-MM-DD"`).
- `fonte`: referência curta exibida no cabeçalho (ex.: `"Guia do Itinerante, seção 1.3.2"`).
- `videoId`: ID do vídeo no YouTube (ex.: `"dQw4w9WgXcQ"`). Deixe `""` enquanto não houver vídeo; será exibido o aviso **"Vídeo em produção"**.
- `resumo`: lista de blocos no formato `{ "tipo": "paragrafo" | "lista", "conteudo": ... }`.
  - Em `"paragrafo"`, `"conteudo"` é uma string.
  - Em `"lista"`, `"conteudo"` é um array de strings.
- `pegadinhas`: lista de textos curtos exibidos na caixa de destaque **Pegadinhas**.
- `transcricao`: texto da transcrição (separe parágrafos com `\n\n`).
- `quiz`: lista de questões no formato `{ "enunciado": "...", "opcoes": ["...", "..."], "correta": 0, "explicacao": "..." }`, onde `correta` é o índice (base 0) da opção correta em `opcoes`.

> **Formatação segura:** qualquer HTML dentro dos JSONs é exibido como texto literal (sem execução). Apenas trechos entre dois asteriscos (`**texto**`) são convertidos em negrito (`<strong>`).

---

## Como adicionar uma nova lição

### Passo 1: Criar o arquivo da lição (exemplo copiável)

Crie um arquivo em `content/licoes/` seguindo o padrão de identificador único (por exemplo, `content/licoes/nc-m1-l4.json`):

```json
{
  "id": "nc-m1-l4",
  "titulo": "Título da lição",
  "trilha": "nucleo-comum",
  "modulo": "modulo-1",
  "status": "rascunho",
  "revisadoEm": "2026-11-28",
  "fonte": "Guia do Itinerante, seção 1.3.2",
  "videoId": "",
  "resumo": [
    {
      "tipo": "paragrafo",
      "conteudo": "Texto introdutório com **palavra destacada**."
    },
    {
      "tipo": "lista",
      "conteudo": [
        "Primeiro ponto do resumo.",
        "Segundo ponto do resumo."
      ]
    }
  ],
  "pegadinhas": [
    "Ponto de atenção 1.",
    "Ponto de atenção 2."
  ],
  "transcricao": "Primeiro parágrafo da transcrição.\n\nSegundo parágrafo da transcrição.",
  "quiz": [
    {
      "enunciado": "Pergunta de exemplo 1?",
      "opcoes": [
        "Opção A",
        "Opção B",
        "Opção C"
      ],
      "correta": 1,
      "explicacao": "Explicação curta sobre a resposta correta."
    }
  ]
}
```

### Passo 2: Registrar a lição no módulo

Abra `content/trilhas.json`, localize a trilha (`nucleo-comum`, `caminho-do-acordo` ou `jefi-pop-rua`) e o módulo desejado, e adicione a lição ao array `licoes`:

```json
{
  "id": "nc-m1-l4",
  "titulo": "Título da lição",
  "duracao": "6 min"
}
```

### Passo 3: Testar localmente

Inicie o servidor local (`python -m http.server 8000`), abra a trilha e o módulo no navegador e verifique se a lição carrega, exibe os blocos corretamente, salva a nota do mini-quiz e registra a conclusão ao clicar em **Marcar como concluída**.

---

## Como adicionar ou editar um evento (Itinerante)

Os eventos exibidos na página inicial ficam em `content/eventos.json`:

```json
{
  "eventos": [
    {
      "id": "jaguapiru-2027",
      "titulo": "Caminho do Acordo",
      "local": "Aldeia Jaguapiru (Dourados/MS)",
      "dataInicio": "2027-02-15",
      "dataFim": "2027-02-18",
      "projeto": "caminho-do-acordo"
    }
  ]
}
```

- Use datas no formato `AAAA-MM-DD`. A contagem regressiva é calculada no navegador com a data local do aparelho.
- Em `"projeto"`, utilize um dos valores válidos: `"caminho-do-acordo"`, `"jefi"` ou `"pop-rua"`.

---

## Como adicionar um caso de simulado

Os casos ficam em `casos/<id>.json` e são listados em `casos/index.json`. Cada arquivo de caso é carregado apenas quando o usuário abre `#/simulado/<id>`.

> **Regras obrigatórias de conteúdo e privacidade:**
> - Utilize **sempre dados fictícios** (ex.: `"Pessoa Exemplo"`, CPF `"000.000.000-00"`). Nunca use dados de pessoas reais.
> - **Nunca utilize documentos de assistidos reais**, nem mesmo digitalizados ou tarjados.
> - **Nunca imite brasões, logotipos, cabeçalhos ou layouts de órgãos oficiais** — os documentos são renderizados automaticamente em cartões genéricos de rótulo/valor a partir do JSON.

### Modelo completo do caso (`casos/<id>.json`)

- `id`: identificador único do caso (coincide com o nome do arquivo e com `casos/index.json`).
- `titulo`: título exibido na biblioteca e na execução.
- `projeto`: array com um ou mais projetos (`"caminho-do-acordo"`, `"jefi"`, `"pop-rua"`).
- `beneficio`: nome curto do benefício (ex.: `"Benefício de exemplo"`).
- `nivel`: número de `1` a `3`.
- `exigePericia`: `true` ou `false`.
- `status`: `"rascunho"` (exibe o selo **Em revisão**) ou `"revisado"`.
- `revisadoEm`: data da última revisão em formato ISO (`"AAAA-MM-DD"`).
- `fonte`: referência curta do caso.
- `aviso`: texto opcional exibido em destaque no topo do simulado.
- `relato`: texto curto com o relato fictício do atendimento.
- `documentos`: lista de documentos fictícios no formato `{ "id", "tipo", "titulo", "campos": [{ "id", "rotulo", "valor" }] }`.
- `etapas`: lista ordenada de etapas com `tipo` igual a:
  - `"cacaErros"`: `{ "tipo": "cacaErros", "documentoId": "...", "instrucao": "...", "semErros": false, "erros": [{ "campoId": "...", "explicacao": "..." }], "referencia": { "tipo": "licao" | "consulta", "id": "..." } }`
  - `"montarPasta"`: `{ "tipo": "montarPasta", "instrucao": "...", "itens": [{ "id": "...", "rotulo": "...", "correto": true, "explicacao": "..." }], "referencia": { ... } }`
  - `"multipla"`: `{ "tipo": "multipla", "enunciado": "...", "opcoes": ["...", "..."], "correta": 0, "explicacao": "...", "referencia": { ... } }`
  - O campo `referencia` é opcional em qualquer etapa e gera o link **Revisar o conteúdo**.

### Passo 1: Criar o arquivo do caso (exemplo copiável)

Crie `casos/exemplo-02.json`:

```json
{
  "id": "exemplo-02",
  "titulo": "Caso de exemplo 2",
  "projeto": ["caminho-do-acordo"],
  "beneficio": "Benefício de exemplo",
  "nivel": 1,
  "exigePericia": false,
  "status": "rascunho",
  "revisadoEm": "2026-11-28",
  "fonte": "Material de exemplo, seção 1.1",
  "aviso": "Caso fictício de exemplo para testar a plataforma. Não use como gabarito.",
  "relato": "Pessoa Exemplo informa nome Pessoa Exemplo e data de nascimento 01/01/1980.",
  "documentos": [
    {
      "id": "doc-1",
      "tipo": "Cadastro fictício",
      "titulo": "Ficha fictícia",
      "campos": [
        { "id": "nome", "rotulo": "Nome", "valor": "Pessoa Exemplo" },
        { "id": "cpf", "rotulo": "CPF", "valor": "000.000.000-00" },
        { "id": "nascimento", "rotulo": "Data de nascimento", "valor": "02/02/1990" }
      ]
    }
  ],
  "etapas": [
    {
      "tipo": "cacaErros",
      "documentoId": "doc-1",
      "instrucao": "Toque no campo com divergência em relação ao relato.",
      "semErros": false,
      "erros": [
        {
          "campoId": "nascimento",
          "explicacao": "Data de nascimento diferente da informada no relato (01/01/1980)."
        }
      ],
      "referencia": { "tipo": "licao", "id": "ca-m1-l1" }
    },
    {
      "tipo": "montarPasta",
      "instrucao": "Selecione os itens corretos para a pasta fictícia.",
      "itens": [
        { "id": "i1", "rotulo": "Item correto 1", "correto": true, "explicacao": "Texto de exemplo." },
        { "id": "i2", "rotulo": "Item incorreto 1", "correto": false, "explicacao": "Texto de exemplo." }
      ],
      "referencia": { "tipo": "consulta", "id": "cartao-exemplo-1" }
    },
    {
      "tipo": "multipla",
      "enunciado": "Pergunta fictícia de exemplo?",
      "opcoes": ["Opção A", "Opção B", "Opção C"],
      "correta": 1,
      "explicacao": "Explicação curta de exemplo.",
      "referencia": { "tipo": "licao", "id": "nc-m1-l1" }
    }
  ]
}
```

### Passo 2: Registrar o caso em `casos/index.json`

Adicione os metadados do caso ao array em `casos/index.json`:

```json
[
  {
    "id": "exemplo-02",
    "titulo": "Caso de exemplo 2",
    "projeto": ["caminho-do-acordo"],
    "beneficio": "Benefício de exemplo",
    "nivel": 1,
    "exigePericia": false,
    "status": "rascunho",
    "arquivo": "casos/exemplo-02.json"
  }
]
```

Ao abrir `#/simulados`, a plataforma lerá `casos/index.json` automaticamente e exibirá o caso na biblioteca. Ao clicar nele, abrirá `#/simulado/<id>` carregando apenas o JSON correspondente.

---

## Como adicionar um cartão de consulta rápida

Os cartões ficam em `consulta/cartoes.json`, dentro do array `cartoes`.

### Modelo completo do cartão

Somente `id` e `titulo` são obrigatórios; todos os demais campos são opcionais (seções vazias não aparecem na página de detalhe `#/consulta/:id`):

- `id`: identificador único do cartão (usado na rota `#/consulta/<id>`).
- `titulo`: título exibido na lista e no topo do cartão.
- `resumo`: frase curta de uma linha exibida na lista.
- `projeto`: array com um ou mais projetos (`"caminho-do-acordo"`, `"jefi"`, `"pop-rua"`).
- `categoria`: `"beneficio"`, `"documento"` ou `"procedimento"`.
- `preencherNoNomeDe`: texto curto exibido em destaque no topo do detalhe (ex.: `"da mãe"`).
- `requisitos`: array de textos exibidos na seção recolhível **Requisitos**.
- `quemTemDireito`: array de textos exibidos na seção recolhível **Quem tem direito**.
- `carencia`: texto exibido na seção recolhível **Carência**.
- `documentosEssenciais`: array de textos exibidos como checklist interativo em **Documentos essenciais**.
- `documentosComplementares`: array de textos exibidos como checklist interativo em **Documentos complementares**.
- `alertas`: array de textos exibidos na seção recolhível **Alertas**.
- `palavrasChave`: array de termos extras considerados na busca da lista `#/consulta`.
- `fonte`: referência curta exibida no cabeçalho do detalhe.
- `status`: `"rascunho"` (exibe o selo **Em revisão**) ou `"revisado"`.
- `revisadoEm`: data da última revisão em formato ISO (`"AAAA-MM-DD"`).

> **Formatação segura:** os textos seguem a mesma regra das lições (sem HTML executado; apenas `**texto**` vira negrito). Nunca inclua dados de pessoas reais.

### Exemplo copiável (`consulta/cartoes.json`)

```json
{
  "id": "cartao-exemplo-4",
  "titulo": "Título do cartão de exemplo",
  "resumo": "Texto curto de uma linha para a lista de consulta.",
  "projeto": ["caminho-do-acordo", "jefi"],
  "categoria": "beneficio",
  "preencherNoNomeDe": "Texto curto em destaque",
  "requisitos": [
    "Requisito de exemplo 1.",
    "Requisito de exemplo 2 com **destaque**."
  ],
  "quemTemDireito": [
    "Grupo de exemplo 1.",
    "Grupo de exemplo 2."
  ],
  "carencia": "Texto curto sobre a carência.",
  "documentosEssenciais": [
    "Documento essencial de exemplo 1.",
    "Documento essencial de exemplo 2."
  ],
  "documentosComplementares": [
    "Documento complementar de exemplo 1."
  ],
  "alertas": [
    "Ponto de atenção de exemplo 1."
  ],
  "palavrasChave": ["palavra", "chave", "exemplo"],
  "fonte": "Material de exemplo, seção 1.2",
  "status": "rascunho",
  "revisadoEm": "2026-11-28"
}
```

---

## Modo offline (PWA) e atualização do `precache.json`

A plataforma funciona como um aplicativo instalável (PWA) que opera 100% offline após a primeira visita com internet. O `service-worker.js` consulta `precache.json` na instalação para armazenar em cache as páginas, scripts, estilos e JSONs de conteúdo (estratégia **rede primeiro** com tempo limite de 3 segundos e fallback para o cache). Os dados do aluno ficam salvos no navegador e não dependem de servidor.

### Passo obrigatório antes de todo commit

Sempre que você criar, editar ou remover qualquer arquivo de conteúdo (`content/`, `consulta/`, `casos/`) ou de interface (`index.html`, `assets/`, `js/`, `manifest.webmanifest`), **execute `tools/atualizar-offline.bat` antes de fazer o commit** (ou rode `python tools/gerar_precache.py` no terminal).

O script recalcula automaticamente o campo `"versao"` (hash SHA-1 curto) e a lista `"arquivos"` em `precache.json`, garantindo que o navegador dos alunos baixe as novidades assim que houver conexão.

### Como testar o modo offline no navegador

1. Suba o servidor local (`python -m http.server 8000`) e abra `http://localhost:8000/`.
2. Abra o **DevTools** (`F12`) → aba **Application** → **Service Workers** e confirme que `service-worker.js` está ativo (`activated and is running`).
3. Marque a caixa **Offline** no painel de **Service Workers** (ou na aba **Network**).
4. Recarregue a página e navegue entre trilhas, lições, consulta rápida e simulados; a faixa discreta de aviso offline aparecerá no topo.

### Como limpar o cache e dados locais

Para testar a instalação inicial do zero ou limpar o cache antigo durante o desenvolvimento, abra **DevTools** → **Application** → **Storage** e clique em **Clear site data**.
