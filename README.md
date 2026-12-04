# JobConnect Africa

A recruitment platform starter with a responsive React/Vite client, Express REST API, and PostgreSQL database. The current version supports seeker and employer registration without email verification, sign-in and optional email-based password resets; public job search; job applications and CV uploads; employer applicant review; notifications; administrator organization/job moderation; and deployment configuration for Vercel and Render.

> **Before deployment:** the GitHub repository supplied for this project was empty, and the current workspace was not a Git checkout. The project files have been created in this workspace, but have not been pushed to GitHub. Connect this folder to your repository using the commands below when ready.

## Requirements

- Node.js 20 LTS or later and npm
- PostgreSQL 14 or later (local install, Docker, Render, or another PostgreSQL provider)
- SMTP credentials only if you want email-based password resets
- Cloudinary credentials for persistent production file uploads

## Run on Windows in VS Code

1. Open this project folder in VS Code.
2. Open **Terminal → New Terminal**. Confirm that the prompt is in the project folder (the folder containing this README).
3. Install dependencies:

   ```powershell
   npm install
   ```

4. Create a PostgreSQL database named `jobconnect`. For example, in the PostgreSQL SQL Shell (`psql`):

   ```sql
   CREATE DATABASE jobconnect;
   ```

5. In the VS Code terminal, create the backend environment file:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

   Edit `backend\.env`. Set `DATABASE_URL` to your PostgreSQL connection string and replace `JWT_SECRET` with a random value of at least 32 characters. To create a suitable value in PowerShell, run:

   ```powershell
   [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
   ```

6. Initialize tables and seed the job categories and supported countries:

   ```powershell
   npm run db:setup -w backend
   ```

7. (Optional) Create an initial administrator. Use a unique email and a password of at least 14 characters:

   ```powershell
   npm run admin:create -w backend -- admin@example.com "Platform Admin" "replace-with-a-long-password"
   ```

8. Start the frontend and API together:

   ```powershell
   npm run dev
   ```

   Open `http://localhost:5173`. The API listens at `http://localhost:4000`; its health endpoint is `http://localhost:4000/api/health`.

### Email and uploaded files

- Registration does not send email or require email verification. In development, password-reset links are printed in the backend terminal; in production, email-based password resets require SMTP and return an unavailable response if it is not configured.
- Local uploads go into `backend\uploads`; this is for development only. Configure the three Cloudinary environment variables before accepting production uploads. Files are limited to 5 MB and PDF, JPG, or PNG.
- Employer accounts need administrator verification before their approved jobs are visible publicly.

## Main API routes

- `POST /api/auth/register`, `/login`, `/forgot-password`, `/reset-password`
- `GET /api/jobs`, `GET /api/jobs/:id`, `POST /api/jobs` (employer)
- `POST /api/applications/:jobId`, `GET /api/applications/mine` (seeker)
- `GET /api/applications/employer`, `PATCH /api/applications/:id/status` (employer)
- `POST /api/uploads`, `GET /api/uploads/mine`
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`
- `GET /api/admin/stats`, `/jobs`, `/organizations` and corresponding moderation `PATCH` routes

Private routes require `Authorization: Bearer <JWT>`. Administrator accounts cannot be created through public registration.

## Deploy

### GitHub

If you have not connected this folder to GitHub yet, open the VS Code terminal at the project root and run:

```powershell
git init
git add .
git commit -m "Build JobConnect Africa recruitment platform"
git branch -M main
git remote add origin https://github.com/freemanmadison965-sketch/arduson.git
git push -u origin main
```

If Git reports that `origin` already exists, use `git remote set-url origin https://github.com/freemanmadison965-sketch/arduson.git` instead. Do not commit `.env` files.

### Render (API and PostgreSQL)

1. In Render, create a **Blueprint** from the GitHub repository. The root `render.yaml` defines the API service and PostgreSQL database.
2. Set `FRONTEND_URL` to the deployed Vercel frontend URL. Add Cloudinary credentials if production uploads are needed. SMTP is optional and only needed for email-based password resets.
3. Set `DATABASE_URL` using the Render database's internal connection string if not already linked by the Blueprint.
4. The Render API start command applies the idempotent schema and seed data before starting the server. Run the administrator creation command against the production database only when needed. Do not use database credentials on the frontend.

### Vercel (frontend)

1. Import the GitHub repository into Vercel and set **Root Directory** to `frontend`.
2. Vercel uses `frontend/vercel.json`; the build is `npm run build`, with output in `dist`.
3. Add `VITE_API_URL` with the full Render API URL ending in `/api`, for example `https://your-service.onrender.com/api`.
4. Deploy. Add the deployed frontend origin to the Render `FRONTEND_URL` setting, then redeploy the API.

## Important implementation boundaries

This is the initial functional core, not yet every feature listed in the product brief. Advanced seeker profile/education editing, saved-job management, interview scheduling UI, complaints/reports, audit-log browsing, complete user administration, and automated email notifications for every workflow event remain to be built. Review these features before treating the platform as production-complete. The Render API applies the database schema automatically at service startup; secure first-admin creation remains an explicit operator step.

## Production security checklist

- Use strong, unique secrets and keep them only in deployment environment settings.
- Configure SMTP only if email-based password resets are needed. Configure Cloudinary for production uploads; do not rely on local file storage in production.
- Confirm production CORS origins, database SSL requirements, backups, retention, privacy policy, and terms before launch.
- Use TLS everywhere and review access to applicant CVs; the initial CV URLs are stored by the configured storage provider and should be made private before handling sensitive real applicant data.
- Add automated integration tests and operational monitoring before production recruitment use.
