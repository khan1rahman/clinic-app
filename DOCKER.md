# Run Clinic App with Docker

Docker Compose runs the complete application in one container: the Next.js frontend, FastAPI backend, and the existing SQLite database. Only the frontend port is published; the frontend proxies API calls to FastAPI over localhost inside the container.

## Start

From the project root, run:

```sh
docker compose up --build -d
```

Open <http://localhost:3000>.

To view logs:

```sh
docker compose logs -f
```

To stop the containers:

```sh
docker compose down
```

The database is included in the image and stored in the `clinic_data` Docker volume mounted at `/app/database`. The volume keeps clinic data when the container is replaced or the image is rebuilt. `docker compose down` preserves it; `docker compose down --volumes` deletes it. Back up the database volume before moving or replacing a deployment.

When deploying the image outside Compose, provide persistent storage mounted at `/app/database` so data survives container replacement. The image includes the current `database/clinic.db` as its initial database.

## Run without Docker

Stop the container with `docker compose down`, then start FastAPI from `backend` and Next.js from `clinic-management-ui/clinic_frontend` using the existing local setup. The backend uses `database/clinic.db` by default, and the frontend proxy defaults to `http://127.0.0.1:8000`.

For a different SQLite location, set `CLINIC_DATABASE_PATH` before starting FastAPI. For a different backend URL used by the Next.js proxy, set `API_INTERNAL_URL` when building the frontend.

To use different host ports, set `FRONTEND_PORT` or `BACKEND_PORT`, for example:

```sh
APP_PORT=3001 docker compose up --build -d
```
