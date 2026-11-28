# Deploying OLIVINE

OLIVINE deploys as three services: MySQL 8, the FastAPI backend, and the Next.js frontend. The frontend exposes a same-origin `/api` proxy, so browser clients never receive the backend address, database credentials, or any AI key.

## Required configuration

Use [`.env.example`](.env.example) as the starting point for local configuration. In a hosted environment, set these values in the provider's secret manager instead of uploading an `.env` file:

- `SECRET_KEY`: a long, random application secret.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the initial administrator account.
- `DATABASE_URL`: the MySQL connection URL supplied by the database service.
- `OPENAI_API_KEY`: optional unless a hosted model integration is enabled.
- `CORS_ORIGINS`: comma-separated public frontend origins, such as `https://app.example.com`.
- `OLIVINE_BACKEND_URL`: private backend address visible only to the frontend service, such as `http://backend:8000/api`.

## Railway

1. Create a Railway project and add a MySQL 8 service with persistent storage.
2. Add a backend service from this repository. Use `backend.Dockerfile`, set its port to `8000`, and configure `DATABASE_URL` from the MySQL service reference.
3. Add a frontend service from the same repository. Its Dockerfile is `frontend-app/Dockerfile`; set its source directory to `frontend-app` if your provider supports it, otherwise use the root repository with that Dockerfile path.
4. Set `OLIVINE_BACKEND_URL` on the frontend to the backend's private service URL plus `/api`.
5. Add the public frontend URL to the backend's `CORS_ORIGINS`, generate the frontend domain, and verify `/api/health` from the browser.

## Release checklist

- Use a managed MySQL 8 database and enable backups.
- Keep database and backend services private; expose only the frontend domain.
- Set a production `SECRET_KEY`; the backend refuses its development secret outside development.
- Never set `OPENAI_API_KEY`, MySQL credentials, or administrator credentials as `NEXT_PUBLIC_*` variables.
- Confirm login, `/api/health`, the assistant plan preview, approval flow, and a database write in a staging environment before release.
