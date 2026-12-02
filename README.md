# Clinic Management App

The application runs as one Docker container with the Next.js frontend and FastAPI backend together. SQLite is stored on the host under `./data/clinic.db`; the API listens on container-local port 8000 and is not published to the host.

## Deploy to AWS EC2 Ubuntu 26.04

Install Docker Engine and the Compose plugin. Ubuntu 26.04 LTS is listed as supported by [Docker’s official Ubuntu instructions](https://docs.docker.com/engine/install/ubuntu/):

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

sudo tee /etc/apt/sources.list.d/docker.sources > /dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

Then clone the repository and enter its root directory:

```bash
git clone https://github.com/khan1rahman/clinic-app.git
cd clinic-app
```

If the GitHub repository is private, authenticate with your normal Git credentials. Do not put credentials in this repository or in Compose configuration.

Create the host data directory and make it writable by the container’s `node` user (UID/GID 1000):

```bash
mkdir -p data
sudo chown -R 1000:1000 data
```

The first container start copies the committed `database/clinic.db` into `data/clinic.db` only when that destination file is absent. Startup never replaces an existing database. If `data/clinic.db` exists but is empty, startup stops with an error rather than creating a blank database.

Build and start the application:

```bash
sudo docker compose build
sudo docker compose up -d
sudo docker compose ps
```

Open `http://<EC2_PUBLIC_IP>/`. Configure the EC2 security group separately to allow inbound TCP port 80 from the intended clients. Compose publishes only port 80 to the frontend; FastAPI port 8000 remains bound to `127.0.0.1` inside the container and is not published.

View logs and stop the application:

```bash
sudo docker compose logs -f
sudo docker compose stop
```

To remove the stopped container while keeping the database, run:

```bash
sudo docker compose down
```

Start it again with `sudo docker compose up -d`. The host-mounted `./data` directory is not removed by `stop`, `down`, rebuilds, or image updates. Do not delete `data/clinic.db` unless intentionally restoring the demo database.

## Transfer the current local database to EC2

For a new EC2 deployment, the committed `database/clinic.db` seeds the host directory automatically. To transfer a newer copy from a local Windows working copy, run this from the repository root in PowerShell:

```powershell
Get-FileHash .\database\clinic.db -Algorithm SHA256
scp .\database\clinic.db ubuntu@<EC2_PUBLIC_IP>:/tmp/clinic.db.upload
```

On EC2, first stop the app. The following install command refuses to replace a database already in `data/`:

```bash
cd ~/clinic-app
sudo docker compose stop
if [ -e data/clinic.db ]; then
  echo "data/clinic.db already exists; leaving it unchanged"
  exit 1
fi
sudo install -o 1000 -g 1000 -m 0660 /tmp/clinic.db.upload data/clinic.db
sha256sum data/clinic.db
sudo docker compose up -d
```

Compare the printed EC2 checksum with the PowerShell checksum. If `data/clinic.db` already exists, back it up and make a deliberate migration plan; do not copy over it.

## Back up and restore the demo database

To make a simple offline backup, stop the app and copy the host database:

```bash
sudo docker compose stop
cp -p data/clinic.db "data/clinic.db.backup.$(date +%Y%m%d%H%M%S)"
sudo docker compose start
```

To restore the committed demo database, first stop the app and preserve the current database, then explicitly install the demo copy:

```bash
sudo docker compose stop
cp -p data/clinic.db "data/clinic.db.before-demo-restore.$(date +%Y%m%d%H%M%S)"
install -o 1000 -g 1000 -m 0660 database/clinic.db data/clinic.db.restore
mv data/clinic.db.restore data/clinic.db
sudo docker compose start
```

Normal container startup does not perform this restore and never overwrites an existing database.

## Run without Docker

Start FastAPI from `backend` and Next.js from `clinic-management-ui/clinic_frontend` using the existing local setup. FastAPI defaults to `database/clinic.db`; set `CLINIC_DATABASE_PATH` to use another file. The frontend API proxy defaults to `http://127.0.0.1:8000`.
