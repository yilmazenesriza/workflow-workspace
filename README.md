# Workflow Workspace

A personal workspace for tracking the work that goes into a stronger CV: skills and courses, tasks, job applications, PDF documents, project files, and free-form notes. Each account keeps its own data in PostgreSQL.

The backend is Java and Spring Boot. The frontend is React. Authentication is JWT, and uploaded files are stored in the database rather than on disk.

## What you can do

- Register, sign in, and reset a forgotten password.
- Record skills with a level, and track lessons as not started, in progress, or completed.
- Keep tasks with status, priority, filters, and search.
- Save job applications together with notes about what the role asks for.
- Upload, rename, replace, download, and delete PDF documents.
- Keep projects and their files. Text files open in an editor; binary files can be downloaded. Folders can be uploaded from the computer.
- Write notes that are not tied to a skill, task, or application.
- Search across the workspace and see open work on the dashboard.

## Run it locally

PostgreSQL is published on port 5433 so it does not collide with a Postgres instance already listening on 5432:

```powershell
docker compose up -d
```

Backend at http://localhost:8080:

```powershell
cd backend
mvn spring-boot:run
```

Frontend at http://localhost:5173:

```powershell
cd frontend
npm install
npm run dev
```
