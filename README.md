# AI Interviewer (Gemini + FastAPI + Supabase)

## Setup
1. **Supabase**: create a project. SQL Editor: run `schema.sql`. Authentication > Providers: enable Google/GitHub.
   Add your frontend URL under Authentication > URL Configuration.
2. **Gemini**: get a free key at https://aistudio.google.com/apikey
3. `cp .env.example backend/.env` and fill in the values.
4. Backend:
   ```
   cd backend && pip install -r requirements.txt
   python seed.py                      # embeds the question bank (once)
   uvicorn main:app --reload
   ```
5. Frontend: put your Supabase URL and anon key into `frontend/index.html`, then
   `cd frontend && python -m http.server 5500` and open http://localhost:5500

## Deploy free
Frontend: Vercel/Cloudflare Pages. Backend: Render/Cloud Run (set env vars, update `API` and `FRONTEND_ORIGIN`).

## Next steps
Add more questions to `seed.py`, a recruiter dashboard, Pyodide code editor, resume RAG, streaming (SSE).
