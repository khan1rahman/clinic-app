FROM node:20-bookworm-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    CLINIC_DATABASE_PATH=/app/database/clinic.db \
    PATH=/opt/venv/bin:$PATH

RUN apt-get update \
    && apt-get install -y --no-install-recommends bash python3 python3-venv tini \
    && rm -rf /var/lib/apt/lists/* \
    && python3 -m venv /opt/venv

COPY backend/requirements.txt /tmp/backend-requirements.txt
RUN pip install --no-cache-dir -r /tmp/backend-requirements.txt

WORKDIR /app/backend
COPY backend/ ./

WORKDIR /app/clinic-management-ui/clinic_frontend
COPY clinic-management-ui/clinic_frontend/package.json ./package.json
COPY clinic-management-ui/clinic_frontend/package-lock.json ./package-lock.json
RUN npm ci
COPY clinic-management-ui/clinic_frontend/ ./

ARG API_INTERNAL_URL=http://127.0.0.1:8000
ENV API_INTERNAL_URL=${API_INTERNAL_URL} \
    NODE_ENV=production
RUN npm run build
RUN chown -R node:node /app/clinic-management-ui/clinic_frontend/.next

WORKDIR /app
COPY database/clinic.db /app/database-seed/clinic.db
COPY start-clinic.sh /usr/local/bin/start-clinic.sh

EXPOSE 3000
USER node
ENTRYPOINT ["tini", "-g", "--", "/bin/bash", "/usr/local/bin/start-clinic.sh"]
