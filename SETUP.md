# CommunityMind AI — MySQL Setup Guide (Windows)

## Requirements

- Node.js 22 LTS recommended
- pnpm
- MySQL Server 8.0+
- MySQL Workbench
- Visual Studio Code
- Gemini API Key (for AI features)

## 1. Create the MySQL Database

Open MySQL Workbench, connect to your local MySQL server and execute:

```sql
CREATE DATABASE community_mind
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

## 2. Configure Environment Variables

Open PowerShell from the project root.

Copy the example environment file:

```powershell
Copy-Item artifacts\api-server\.env.example artifacts\api-server\.env
```

Open the file:

```powershell
notepad artifacts\api-server\.env
```

Configure the following variables:

```env
DATABASE_URL=mysql://root:YOUR_PASSWORD@localhost:3306/community_mind
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
SESSION_SECRET=replace_with_a_random_secret_at_least_32_chars
PORT=8080
NODE_ENV=development
```

Replace:
- `YOUR_PASSWORD` with your MySQL password.
- `YOUR_GEMINI_API_KEY` with your Gemini API key.

If your MySQL username is different from `root`, update it accordingly.

**Important:** URL-encode reserved characters in your MySQL password when using it in the connection URL.

## 3. Install Dependencies

From the project root:

```powershell
pnpm install
```

The database uses:
- MySQL
- mysql2
- Drizzle ORM
- Drizzle Kit

PostgreSQL is not required for this MySQL configuration.

## 4. Create Database Tables

Run:

```powershell
pnpm --filter @workspace/db run push
```

Review and confirm the proposed schema changes.

Verify the tables in MySQL Workbench:

```sql
USE community_mind;
SHOW TABLES;
```

Expected tables:

1. complaints
2. predictions
3. alerts
4. activity
5. conversations
6. messages

## 5. Start the Backend API Server

Open Terminal 1 in the project root:

```powershell
pnpm --filter @workspace/api-server run dev
```

The backend should start at:

`http://localhost:8080`

Keep this terminal running.

**Important:** The backend entry file `artifacts/api-server/src/index.ts` must load dotenv before dynamically importing the application and database modules.

## 6. Start the Frontend

Open Terminal 2 in the project root:

```powershell
pnpm --filter @workspace/community-mind run dev
```

The frontend should start at:

`http://localhost:5173`

Open the URL in your browser.

If Vite displays a different port, use the URL shown in the terminal.

## 7. Test Database Connectivity

Open CommunityMind AI and navigate to the New Incident Report form.

Submit a sample complaint.

Then open MySQL Workbench and execute:

```sql
USE community_mind;

SELECT * FROM complaints;
```

If the submitted complaint appears, the complaint creation flow is successfully connected to MySQL.

## 8. Troubleshooting

### A. DATABASE_URL must be set

Check:
- `.env` exists inside `artifacts/api-server`.
- `DATABASE_URL` is correctly configured.
- dotenv loads before database-dependent imports.

### B. Port 8080 already in use

Check the process:

```powershell
netstat -ano | findstr :8080
```

Identify the PID before stopping the process:

```powershell
tasklist /FI "PID eq YOUR_PID"
```

Stop an old backend process if appropriate:

```powershell
taskkill /PID YOUR_PID /F
```

Restart the backend.

### C. MySQL connection error

Check that:
- MySQL80 service is running.
- MySQL Server is listening on port 3306.
- Database credentials are correct.
- `community_mind` database exists.

### D. Gemini API error

Verify that `GEMINI_API_KEY` is valid and that the API is enabled for your key.

### E. Frontend cannot communicate with backend

Check:
- Backend is running on port 8080.
- Frontend is running on port 5173.
- Frontend API configuration points to the correct backend address.

---

## Project Startup Summary

| Component | Command |
|---|---|
| Database setup | `pnpm --filter @workspace/db run push` |
| Backend | `pnpm --filter @workspace/api-server run dev` |
| Frontend | `pnpm --filter @workspace/community-mind run dev` |

**Application URLs**

- Frontend: http://localhost:5173
- Backend: http://localhost:8080

**Database:** `community_mind`

**ORM:** Drizzle ORM

**Database:** MySQL 8.0+