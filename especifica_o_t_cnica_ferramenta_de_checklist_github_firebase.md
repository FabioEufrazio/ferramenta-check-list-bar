# Especificação de Produto e Arquitetura Técnica — Ferramenta de Checklist

**Versão:** 1.0 (Produção Multi-usuário)  
**Objetivo:** Transformar o protótipo **Ferramenta de Checklist** (rotinas operacionais de Abertura e Fechamento de Bar) em uma aplicação web completa, com autenticação de usuários, persistência em nuvem via **Firebase** e versionamento/deploy contínuo via **GitHub**.

---

## 1. Visão Geral do Produto

A **Ferramenta de Checklist** é um sistema web voltado para consultores de bar, gerentes e equipes de salão/balcão criarem, personalizarem, executarem e imprimirem rotinas operacionais divididas estritamente em **duas folhas independentes**:

1. **Folha 01 — Checklist de Abertura do Bar**
2. **Folha 02 — Checklist de Fechamento do Bar**

O sistema permite que cada usuário tenha sua própria conta, salve múltiplos modelos de bar (para diferentes clientes ou operações), gerencie setores personalizados, reordene procedimentos e exporte/imprima fichas limpas em **2 páginas A4** prontas para prancheta.

---

## 2. Stack Tecnológica e Infraestrutura

* **Frontend:** React 18+ com TypeScript, Vite e Tailwind CSS.
* **Tipografia:** Fontes retas e geométricas — `Inter` (interface e textos das folhas) e `JetBrains Mono` (contadores e badges numéricos).
* **Geração de PDF & Impressão:** `jsPDF` (geração vetorial nativa de 2 páginas A4, sem depender de captura de tela).
* **Drag-and-Drop:** `@dnd-kit/core` e `@dnd-kit/sortable` (suporte fluido tanto para mouse no desktop quanto para toque no celular/tablet).
* **Backend & Banco de Dados (Firebase):**
  * **Firebase Authentication:** Login com E-mail/Senha e Login com Google.
  * **Cloud Firestore:** Banco NoSQL em tempo real com isolamento de dados por usuário (`users/{userId}`).
  * **Firebase Hosting:** Hospedagem rápida com SSL gratuito.
* **Repositório & CI/CD (GitHub):**
  * Código-fonte versionado no GitHub (`main` e `develop`).
  * GitHub Actions configurado para build e deploy automático no Firebase Hosting a cada `push` na branch `main`.

---

## 3. Identidade Visual e Diretrizes de Interface (UI/UX)

* **Paleta de Cores (Estilo Papel Editorial / Prancheta Limpa):**
  * Fundo da aplicação: `#F6F5F2` (`paperbg`)
  * Bordas das folhas e divisórias: `#E2E0D8` (`sheetborder`)
  * Texto principal / tinta: `#141413` (`inkmain`)
  * Texto secundário / explicações: `#5C5B57` (`inkmuted`)
  * Cor de destaque (ações e badges de folha): `#B45309` (hover `#92400E`, fundo suave `#FEF3C7`)
* **Regras de Limpeza Visual (Importante):**
  * **Não incluir** campos de *Estabelecimento*, *Turno* ou coluna de *Horário*.
  * O cabeçalho de cada folha deve conter apenas o identificador (`FOLHA 01` ou `FOLHA 02`), o título (`CHECKLIST DE ABERTURA DO BAR` ou `CHECKLIST DE FECHAMENTO DO BAR`) e dois campos de metadados: **Data** e **Responsável**.

---

## 4. Requisitos Funcionais Detalhados

### 4.1. Autenticação e Conta do Usuário
* Tela de login/cadastro limpa com opções **Continuar com Google** e **E-mail e Senha** (incluindo recuperação de senha).
* **Primeiro Acesso (Onboarding Automático):** Assim que um novo usuário cria conta pela primeira vez, o sistema deve criar automaticamente seu documento no Firestore populado com os **Setores Padrão** e os **2 Modelos Iniciais de Consultoria** (descritos na Seção 6).
* Botão de **Sair (Logout)** e exibição do nome/e-mail do usuário logado no cabeçalho.

### 4.2. Estrutura em Duas Folhas e Modos de Visualização
Cada modelo salvo possui duas listas independentes de tarefas (`openTasks` e `closeTasks`) e dois campos de observações (`openObservations` e `closeObservations`).
* **Seletor de Visualização:**
  * `Folha 01: Abertura` (exibe apenas a folha de abertura centralizada, com contador `concluídas/total`).
  * `Folha 02: Fechamento` (exibe apenas a folha de fechamento centralizada, com contador `concluídas/total`).
  * `Visão Dupla (2 Folhas)` (exibe Folha 01 e Folha 02 lado a lado em telas largas).

### 4.3. Cabeçalho das Folhas (Data e Responsável)
* **Campo Data:**
  * Seletor de calendário nativo (`<input type="date">`).
  * Botão de atalho **`Hoje`**: preenche automaticamente a data atual.
  * Botão de atalho **`Em branco`**: limpa a data para que, ao imprimir/exportar PDF, apareça `____/____/20____` para preenchimento manual à caneta.
  * Exibição formatada no padrão brasileiro `DD/MM/AAAA`.
* **Campo Responsável:**
  * Campo de texto livre. Se deixado vazio, exibe `______________________________` na folha e no PDF.

### 4.4. Gestão de Tarefas (Procedimento + Explicação Técnica)
Cada tarefa é composta por:
* `sector`: Setor operacional vinculado.
* `text`: Título do procedimento (exibido em negrito).
* `note`: Explicação / Padrão Técnico (exibido logo abaixo do título em fonte menor e cor secundária, tanto na tela quanto no PDF/impressão).
* `completed`: Status booleano (`true`/`false`) para acompanhamento em tela.

**Ações permitidas em cada tarefa:**
1. **Marcar/Desmarcar (`OK`):** Alterna o estado concluído.
2. **Reordenar:** Arrastar e soltar (*drag-and-drop*) OU botões de seta `↑` (subir) e `↓` (descer).
3. **Transferir de Folha (`⇄`):** Move a tarefa instantaneamente da Folha 01 para a Folha 02 (ou vice-versa).
4. **Editar (Modal):** Permite alterar o *Setor*, o *Título do Procedimento* e a *Explicação / Padrão Técnico*.
5. **Apagar:** Remove a tarefa e exibe um **Toast flutuante com botão `Desfazer`** por 5 segundos.

### 4.5. Gerenciamento de Setores (CRUD + Reordenação)
Modal dedicado (**Gerenciar Setores**) acessível pela barra de filtros e pelos formulários de tarefa:
* **Criar novo setor:** Adiciona à lista de setores do usuário.
* **Editar nome do setor:** Ao renomear um setor, o sistema deve atualizar automaticamente o campo `sector` de todas as tarefas vinculadas em todos os modelos do usuário.
* **Reordenar setores (`↑ / ↓`):** Define a ordem de exibição nos menus suspensos.
* **Apagar setor:** Se existirem tarefas vinculadas ao setor excluído, exibe confirmação e migra essas tarefas automaticamente para o próximo setor disponível.
* **Restaurar Setores Padrão:** Restaura a lista original de setores sem apagar tarefas existentes.

### 4.6. Gestão de Modelos Salvos e Confirmações Críticas
* **Seletor de Modelos:** Alterna entre os checklists salvos do usuário (exibindo contagem de itens da Folha 01 e Folha 02).
* **Ações de Modelo:**
  * `+ Novo Modelo`: Cria um modelo em branco com Folha 01 e Folha 02 vazias.
  * `Duplicar`: Clona o modelo atual (útil para adaptar um modelo base para um novo bar cliente).
  * `Renomear`: Altera o título do modelo.
  * `Limpar Marcações`: Desmarca todos os checkboxes (`completed = false`) das duas folhas para iniciar um novo turno.
  * `Restaurar Padrões`: Restaura os modelos e setores originais de consultoria.
  * `Excluir`: Remove o modelo selecionado (impede excluir se restar apenas 1 modelo).
* **Regra Obrigatória de Confirmação:** Toda ação destrutiva ou de reset (`Excluir Modelo`, `Restaurar Padrões`, `Apagar Setor`, `Restaurar Setores Padrão`) **deve** abrir um modal de confirmação antes de ser executada.

### 4.7. Rodapé das Folhas (Observações Ampliadas e Assinaturas)
* **Observações / Ocorrências do Turno:** Campo de texto amplo com **5 linhas pautadas** espaçadas (para anotações digitais ou preenchimento à caneta na prancheta).
* **Assinaturas:** Duas linhas fixas no rodapé de cada folha:
  * Esquerda: `Assinatura — Responsável Bar`
  * Direita: `Visto — Gerência / Liderança`

### 4.8. Exportação em PDF e Impressão (2 Páginas A4)
* **Exportar PDF:** Gera e baixa diretamente o arquivo `Checklist_[Nome_do_Modelo].pdf` em formato **A4 Retrato** contendo obrigatoriamente **2 páginas separadas** (Página 1 = Folha 01 Abertura; Página 2 = Folha 02 Fechamento).
  * Colunas da tabela no PDF: `OK` (quadrado `☐` para marcação à caneta), `SETOR`, `PROCEDIMENTO & EXPLICAÇÃO` (título em negrito + explicação abaixo) e `VISTO`.
  * Paginação automática caso uma folha possua muitas tarefas.
* **Imprimir:** Gera o PDF com `doc.autoPrint()` e abre em nova aba para impressão direta (incluindo modal de fallback com link direto caso o navegador bloqueie pop-ups).

### 4.9. Compartilhamento entre Usuários (Recurso de Consultoria)
* Botão **`Compartilhar Modelo`** no modelo ativo: gera um link único (`/importar/:shareId`) salvo na coleção `sharedTemplates`.
* Quando o dono ou gerente de um bar acessar esse link e fizer login na ferramenta, ele poderá clicar em **"Salvar na minha conta"** para clonar o checklist completo (Folha 01 + Folha 02 + setores) para o seu próprio perfil.

---

## 5. Modelagem do Banco de Dados (Cloud Firestore)

### 5.1. Estrutura das Coleções

```text
users/{userId}
  ├── name: string
  ├── email: string
  ├── activeModelId: string
  ├── viewMode: "open" | "close" | "split"
  ├── sectors: string[]
  ├── createdAt: timestamp
  └── models/{modelId}                 <-- Subcoleção dos modelos do usuário
        ├── modelName: string
        ├── date: string               <-- ISO "YYYY-MM-DD" ou ""
        ├── responsible: string
        ├── openObservations: string
        ├── closeObservations: string
        ├── openTasks: Array<{
        │     id: string,
        │     sector: string,
        │     text: string,
        │     note: string,
        │     completed: boolean
        │   }>
        ├── closeTasks: Array<{
        │     id: string,
        │     sector: string,
        │     text: string,
        │     note: string,
        │     completed: boolean
        │   }>
        └── updatedAt: timestamp

sharedTemplates/{shareId}              <-- Coleção pública para importação de modelos
  ├── authorId: string
  ├── authorName: string
  ├── modelName: string
  ├── sectors: string[]
  ├── openTasks: Array<Task>
  ├── closeTasks: Array<Task>
  └── createdAt: timestamp
```

### 5.2. Regras de Segurança (`firestore.rules`)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Cada usuário acessa apenas seus próprios dados e modelos
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /models/{modelId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }

    // Modelos compartilhados: leitura pública para importação, escrita apenas pelo autor
    match /sharedTemplates/{shareId} {
      allow read: if true;
      allow create: if request.auth != null && request.resource.data.authorId == request.auth.uid;
      allow update, delete: if request.auth != null && resource.data.authorId == request.auth.uid;
    }
  }
}
```

---

## 6. Dados Iniciais (Seed para Novos Usuários)

Ao criar a conta de um novo usuário no Firestore, popular automaticamente:

### Setores Padrão (`sectors`)
1. `Equipamentos & Balcão`
2. `Gelo & Copos`
3. `Mise en Place & Insumos`
4. `Chopeira & Biqueiras`
5. `Validade / PVPS`
6. `Higienização & Encerramento`

### Modelo 1: `Bar & Coquetelaria — Padrão Completo`
* **Folha 01 (Abertura):**
  1. `[Equipamentos & Balcão]` **Ligar equipamentos e conferir temperaturas** — *Verificar geladeiras de insumos (2°C a 5°C), freezer de copos (-18°C) e iluminação do balcão.*
  2. `[Chopeira & Biqueiras]` **Purgar linhas de chope e conferir pressão de CO2** — *Descartar o primeiro copo de cada torneira e validar manômetro conforme padrão da casa.*
  3. `[Gelo & Copos]` **Preparar estação de gelo e ice bins** — *Higienizar cubas, abastecer com gelo cubo filtrado e separar gelo britado/esferas; descartar sobras.*
  4. `[Gelo & Copos]` **Revisar e polir cristais e copos de serviço** — *Checar ausência de marcas d’água, trincas ou lascas; abastecer prateleiras de acesso rápido.*
  5. `[Mise en Place & Insumos]` **Produzir sucos frescos, xaropes e guarnições do turno** — *Espremer cítricos do dia, fatiar desidratados/frutas frescas e organizar potes com pinças.*
  6. `[Validade / PVPS]` **Conferir etiquetas de validade e aplicar PVPS** — *Garantir que todos os insumos abertos ou manipulados possuam etiqueta com data e validade.*
  7. `[Equipamentos & Balcão]` **Montar praça de utensílios e biqueiras dosadoras** — *Posicionar coqueteleiras, mixing glasses, dosadores, bailarina, coadores e tapetes de bar.*
* **Folha 02 (Fechamento):**
  1. `[Validade / PVPS]` **Vedar, etiquetar e refrigerar insumos perecíveis** — *Tampar sucos, xaropes, purês e guarnições; descartar itens vencidos ou fora do padrão.*
  2. `[Equipamentos & Balcão]` **Lavar e sanitizar todos os utensílios de coquetelaria** — *Higienizar coqueteleiras, dosadores, coadores, tábuas de corte e biqueiras dosadoras.*
  3. `[Chopeira & Biqueiras]` **Higienizar biqueiras das torneiras e pingadeira** — *Escovar bicos com solução sanitizante, enxaguar e colocar tampas protetoras de silicone.*
  4. `[Gelo & Copos]` **Esvaziar, lavar e secar as cubas de gelo (ice bins)** — *Nunca deixar gelo derretido de um dia para o outro; higienizar drenos e tampas.*
  5. `[Higienização & Encerramento]` **Limpar bancadas, pias, ralos e piso interno do bar** — *Remover resíduos orgânicos, aplicar detergente neutro/sanitizante e secar superfícies.*
  6. `[Higienização & Encerramento]` **Retirar lixo orgânico e reciclável do bar** — *Descartar sacos na área externa e higienizar lixeiras internas antes de repor sacos limpos.*
  7. `[Equipamentos & Balcão]` **Conferir fechamento de portas térmicas e desligar luzes** — *Garantir vedação das geladeiras, fechar cilindro de CO2 (se aplicável) e desligar iluminação.*

### Modelo 2: `Operação Enxuta — Bar Rápido`
* **Folha 01 (Abertura):**
  1. `[Equipamentos & Balcão]` **Conferir temperatura das geladeiras e abastecer cervejas/refrigerantes** — *Repor bebidas seguindo PVPS (quem vence antes fica na frente).*
  2. `[Gelo & Copos]` **Abastecer cuba de gelo e organizar copos limpos** — *Conferir estoque mínimo de gelo para o pico do movimento.*
  3. `[Mise en Place & Insumos]` **Separar frutas, xaropes, guardanapos e canudos no balcão** — *Deixar a estação pronta 15 minutos antes da abertura da casa.*
* **Folha 02 (Fechamento):**
  1. `[Validade / PVPS]` **Guardar insumos na geladeira e conferir etiquetas** — *Descartar frutas cortadas que não suportam o próximo turno.*
  2. `[Higienização & Encerramento]` **Lavar utensílios, higienizar bancada/pia e retirar o lixo** — *Deixar a pia livre de louça suja e o balcão seco.*
  3. `[Equipamentos & Balcão]` **Conferir portas das geladeiras fechadas e apagar luzes do bar** — *Checar travas e equipamentos antes de encerrar o expediente.*

---

## 7. Estrutura do Repositório GitHub

```text
ferramenta-checklist-bar/
├── .github/
│   └── workflows/
│       └── firebase-hosting.yml      # Deploy automático no Firebase ao dar push na main
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── AuthScreen.tsx            # Login / Cadastro (Google + E-mail/Senha)
│   │   ├── Header.tsx                # Barra superior (Identidade, Imprimir, Exportar PDF, Usuário)
│   │   ├── ModelToolbar.tsx          # Seletor de modelos, Novo, Duplicar, Renomear, Compartilhar, Data e Responsável
│   │   ├── AddTaskForm.tsx           # Formulário de criação de procedimento + explicação
│   │   ├── SheetCard.tsx             # Renderização da Folha 01 ou Folha 02 + Observações (5 linhas) + Assinaturas
│   │   ├── TaskRow.tsx               # Linha da tarefa com drag-and-drop, setas, troca de folha, edição e exclusão
│   │   ├── EditTaskModal.tsx         # Modal de edição de setor, título e explicação
│   │   ├── SectorsModal.tsx          # Modal CRUD + reordenação de setores
│   │   ├── ConfirmModal.tsx          # Modal de confirmação para ações críticas
│   │   └── ImportSharedModal.tsx     # Tela/Modal para importar checklist compartilhado via link
│   ├── data/
│   │   └── defaultSeed.ts            # Setores e modelos iniciais de consultoria
│   ├── services/
│   │   ├── firebase.ts               # Inicialização do Firebase App, Auth e Firestore
│   │   └── checklistService.ts       # Operações CRUD no Firestore + sincronização em tempo real
│   ├── types/
│   │   └── checklist.ts              # Interfaces TypeScript (Task, ChecklistModel, UserProfile)
│   ├── utils/
│   │   ├── dateUtils.ts              # Formatação DD/MM/AAAA, Hoje e Em branco
│   │   └── pdfGenerator.ts           # Geração vetorial de PDF A4 (2 folhas) via jsPDF
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css                     # Configuração Tailwind, fontes Inter/JetBrains Mono e .lined-paper
├── .env.example                      # Variáveis VITE_FIREBASE_*
├── .gitignore
├── firebase.json                     # Configuração do Firebase Hosting (SPA rewrite) e Firestore Rules
├── firestore.rules                   # Regras de segurança do banco
├── package.json
└── README.md                         # Guia de configuração do Firebase, GitHub e deploy
```

---

## 8. Prompt Pronto para Enviar ao Antgravit

Copie e envie o comando abaixo junto com este arquivo de documentação para o **Antgravit**:

> **"Crie a aplicação web completa descrita neste arquivo `documentacao_antgravit.md` chamada 'Ferramenta de Checklist'. Utilize React + TypeScript + Vite + Tailwind CSS + jsPDF + Firebase (Authentication com Google e E-mail/Senha, Cloud Firestore e Firebase Hosting). Estruture o projeto pronto para versionamento no GitHub (incluindo `.env.example`, `firestore.rules`, `firebase.json`, workflow de deploy do GitHub Actions e um `README.md` com o passo a passo para conectar minhas chaves do Firebase e subir o repositório). Garanta que todas as regras visuais (fontes retas Inter/JetBrains Mono, estrutura em 2 folhas separadas para Abertura e Fechamento, explicação técnica dentro das tarefas, gestão de setores, confirmações de exclusão/restauração, campo de data com botões Hoje/Em branco, observações com 5 linhas pautadas, compartilhamento via link e exportação/impressão em PDF A4 de 2 páginas) sejam implementadas fielmente."**