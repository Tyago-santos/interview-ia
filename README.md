# InterviewAI

InterviewAI é uma plataforma de simulação de entrevistas focada em desenvolvedores, utilizando Inteligência Artificial para análise de currículos e condução de entrevistas técnicas e comportamentais.

## 🚀 Arquitetura

O projeto é composto por três partes principais:

1.  **Frontend:** Aplicação em React + Vite.
2.  **Backend:** API em Node.js (Fastify) que gerencia os dados e orquestra a entrevista.
3.  **AI Service:** Microserviço em Python (FastAPI) que interage com Gemini (LLM) e Pinecone (Vector Database) para RAG e avaliação.

## 🛠️ Tecnologias

- **Linguagens:** TypeScript (Backend/Frontend), Python (AI Service).
- **IA/LLMs:** Google Gemini API.
- **RAG:** Pinecone para busca vetorial.
- **Deploy:** Vercel (Frontend), Render (Backend/AI Service).

## ⚙️ Configuração Local

### Pré-requisitos
- Node.js 18+
- Python 3.12+
- Chaves de API (Gemini e Pinecone)

### Backend & AI Service
1. Entre nas pastas `backend` e `ai-service`.
2. Instale as dependências:
   - Backend: `npm install`
   - AI Service: `pip install -r requirements.txt`
3. Configure os arquivos `.env` baseando-se nos `.env.example` de cada pasta.

### Frontend
1. Entre na pasta `frontend`.
2. `npm install`
3. `npm run dev`

## ☁️ Deployment

O projeto está configurado para deploy automático:
- **Render:** Utilize o arquivo `render.yaml` na raiz para configurar o Backend e o AI Service automaticamente.
- **Vercel:** Conecte o repositório e faça o deploy da pasta `frontend`.

---
*Projeto desenvolvido para otimização de preparação de entrevistas técnicas.*
