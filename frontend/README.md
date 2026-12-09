# InterviewAI · Frontend

Interface do InterviewAI — plataforma de entrevistas simuladas com IA. Este pacote contém
apenas o frontend (React + TypeScript + Vite + Tailwind CSS), pronto para deploy estático na
**Vercel**, consumindo o backend Node.js e o serviço de IA publicados na **Render**.

O MVP funciona com **dados de demonstração locais** (localStorage), então a interface pode ser
explorada por completo sem backend: login, currículo, entrevista adaptativa simulada, relatório,
histórico e perfil.

## Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- React Router
- Lucide Icons
- Fontes variáveis (Inter + Space Grotesk) instaladas via `@fontsource-variable`

## Como rodar

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # gera dist/
npm run preview    # preview do build
```

Acesse `/login` e use **“Explorar conta de demonstração”** para carregar o perfil completo
(currículo analisado, histórico e relatórios).

## Deploy na Vercel

1. Importe o repositório na Vercel.
2. Configure **Root Directory** = `frontend` (se o repositório tiver backend junto).
3. Framework preset: **Vite** · Build: `npm run build` · Output: `dist`.
4. Adicione as variáveis de ambiente:
   - `VITE_API_URL` → URL pública do backend no Render
   - `VITE_AI_API_URL` → URL do serviço Python (opcional no cliente)
   - `VITE_USE_MOCKS` → `true` enquanto o backend não estiver publicado
5. O arquivo `vercel.json` já configura o fallback de SPA (`/* → /index.html`) para que
   rotas como `/interviews/:id/report` funcionem ao recarregar a página.

> No Render, habilite CORS no backend Node para o domínio da Vercel e mantenha o serviço
> Python sem exposição pública direta (comunicação Node → Python autenticada por segredo).

## Estrutura

```text
src/
├── components/
│   ├── charts/        # gráfico de evolução e sparklines (SVG próprio)
│   ├── layout/        # AppShell, Sidebar, Topbar, AuthLayout
│   └── ui/            # Button, Card, Badge, ScoreRing, Modal, Form...
├── data/mock.ts       # dados de demonstração
├── lib/
│   ├── api.ts         # cliente HTTP para a API real no Render
│   ├── constants.ts   # áreas, níveis, tipos, durações
│   ├── interview-engine.ts # simulação adaptativa do entrevistador
│   ├── questions.ts   # banco de perguntas por área
│   ├── report.ts      # avaliação das respostas + relatório
│   └── utils.ts
├── pages/
│   ├── auth/          # login e cadastro
│   ├── dashboard/
│   ├── resumes/       # lista, upload e análise
│   ├── interviews/    # configuração e sala de entrevista
│   ├── reports/
│   ├── history/
│   ├── profile/
│   └── settings/
├── store/AppContext.tsx # sessão, currículos, entrevistas e toasts
└── types/index.ts
```

## Integração com a API

O contrato consumido é o do backend Fastify descrito na spec:

```text
POST /auth/register        POST /interviews
POST /auth/login           GET  /interviews
POST /auth/refresh         GET  /interviews/:id
POST /auth/logout          POST /interviews/:id/start
GET  /auth/me              POST /interviews/:id/answers
GET  /users/me             POST /interviews/:id/finish
PATCH /users/me            GET  /interviews/:id/report
POST /resumes              GET  /history
GET  /resumes              GET  /dashboard/summary
GET  /resumes/:id
GET  /resumes/:id/analysis
DELETE /resumes/:id
```

`src/lib/api.ts` já centraliza `baseURL`, timeout, tratamento de erro e credenciais. Para migrar
do modo demo para a API real, basta reimplementar as ações do `AppContext` chamando esse cliente
e definir `VITE_USE_MOCKS=false`.

## Observações

- O upload em modo demo valida tipo (PDF) e tamanho (10 MB) e simula as etapas de extração,
  embeddings e indexação.
- Nenhum segredo (Gemini, Pinecone, Supabase) é exposto no frontend.
- As avaliações exibidas são indicativas e não representam garantia de aprovação em processos
  seletivos.
