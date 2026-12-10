# Ferramenta de Checklist — Rotinas Operacionais de Bar

Aplicação web multi-usuário para consultores de bar, gerentes e equipes de salão/balcão criarem, personalizarem, executarem e imprimirem rotinas operacionais divididas estritamente em **2 folhas independentes A4**:

- **Folha 01 — Checklist de Abertura do Bar**
- **Folha 02 — Checklist de Fechamento do Bar**

## Stack Tecnológica

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS
- **Tipografia:** `Inter` e `JetBrains Mono`
- **Drag-and-Drop:** `@dnd-kit/core` e `@dnd-kit/sortable` (desktop e toque)
- **PDF Vetorial & Impressão:** `jsPDF` (A4 retrato em 2 páginas independentes com paginação automática e fallback de pop-up)
- **Backend & Hospedagem:** Firebase Authentication (Google e E-mail/Senha), Cloud Firestore e Firebase Hosting
- **CI/CD:** GitHub Actions (`.github/workflows/firebase-hosting.yml`)

## Funcionalidades Principais

- **Autenticação & Onboarding Automático:** Login com Google ou E-mail/Senha (com recuperação de senha). Novas contas recebem automaticamente os 6 setores padrão e os 2 modelos iniciais de consultoria.
- **Estrutura em 2 Folhas:** Modos `Folha 01: Abertura`, `Folha 02: Fechamento` e `Visão Dupla (2 Folhas)` com contadores `concluídas/total`.
- **Cabeçalho Limpo:** Apenas badge da folha, título, **Data** (com atalhos `Hoje` e `Em branco` -> `____/____/20____`) e **Responsável** (`______________________________` quando vazio).
- **Procedimentos com Explicação Técnica:** Título em negrito + padrão técnico abaixo (em tela e no PDF), drag-and-drop, setas `↑/↓`, transferência instantânea entre folhas (`⇄`), edição em modal e exclusão com toast `Desfazer` (5s).
- **Gestão Completa de Setores:** Criar, renomear (atualiza todas as tarefas em todos os modelos), reordenar, apagar com migração automática de tarefas e restaurar setores padrão.
- **Modelos Salvos & Confirmações:** Criar em branco, duplicar, renomear, limpar marcações, restaurar padrões e excluir (com modal de confirmação obrigatório em ações críticas).
- **Rodapé de Prancheta:** 5 linhas pautadas para `Observações / Ocorrências do Turno` e duas linhas fixas de assinatura (`Assinatura — Responsável Bar` e `Visto — Gerência / Liderança`).
- **Compartilhamento por Link:** Gera link único `/importar/:shareId` para clientes/gerentes clonarem o modelo completo para a própria conta.
- **Exportação PDF & Impressão:** Gera `Checklist_[Nome_do_Modelo].pdf` vetorial A4 em 2 folhas separadas.

---

## Como Configurar e Rodar Localmente

### 1. Instalar dependências

```bash
npm install
```

### 2. Criar e configurar o projeto no Firebase Console

1. Acesse [Firebase Console](https://console.firebase.google.com/) e clique em **Adicionar projeto**.
2. Em **Criação → Authentication**, clique em **Começar** e habilite:
   - **E-mail/senha**
   - **Google**
3. Em **Criação → Firestore Database**, clique em **Criar banco de dados** (modo de produção) e escolha a região mais próxima (ex.: `southamerica-east1`).
4. Publique as regras de segurança do arquivo [`firestore.rules`](./firestore.rules) na aba **Regras** do Firestore (ou via Firebase CLI: `firebase deploy --only firestore:rules`).
5. Em **Configurações do projeto → Seus apps**, clique em **Web (`</>`)**, registre o app e copie as chaves de configuração.

### 3. Configurar variáveis de ambiente

Copie o arquivo `.env.example` para `.env`:

```bash
cp .env.example .env
```

Preencha os valores no `.env`:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

### 4. Iniciar o servidor de desenvolvimento

```bash
npm run dev
```

Para gerar o build de produção:

```bash
npm run build
```

---

## Deploy Automático (GitHub + Firebase Hosting)

1. Crie um repositório no GitHub e conecte seu repositório local:
   ```bash
   git remote add origin https://github.com/SEU_USUARIO/ferramenta-checklist-bar.git
   git push -u origin main
   git push -u origin dev
   ```
2. Gere uma conta de serviço do Firebase para o GitHub Actions (ou rode `firebase init hosting:github`):
   - No Firebase Console → **Configurações do projeto → Contas de serviço** → clique em **Gerar nova chave privada** (JSON).
3. No GitHub, acesse **Settings → Secrets and variables → Actions** e adicione os segredos:
   - `FIREBASE_SERVICE_ACCOUNT` (conteúdo completo do JSON da conta de serviço)
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
4. Em **Authentication → Settings → Authorized domains** no Firebase Console, verifique se o domínio do Firebase Hosting (`seu-projeto.web.app` e `seu-projeto.firebaseapp.com`) está listado.
5. A cada `push` na branch `main`, o workflow `.github/workflows/firebase-hosting.yml` fará o build e o deploy automaticamente no Firebase Hosting.

## Fluxo de Branches

- `main`: branch de produção (dispara deploy automático no Firebase Hosting).
- `dev`: branch de desenvolvimento para novas features e ajustes antes de abrir Pull Request para `main`.
