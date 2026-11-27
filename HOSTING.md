# Hosting & Deployment Guide

This guide explains how to host the **PRO KHS AI Video Translator & Movie Story Summarizer** application in production.

Because the application handles **video processing (FFmpeg)**, **audio stem extraction**, and **persistent project storage (SQLite & media uploads)**, your hosting environment must satisfy two main requirements:
1. **FFmpeg installed** on the host/container.
2. **Persistent disk volume** to keep uploaded videos, SQLite database, and exported MP4s between container restarts.

---

## 🏆 Recommended: Docker & Docker Compose (Any Cloud VPS)

This is the most reliable, production-tested method. The included [Dockerfile](file:///e:/New%20folder%20(2)/PRO_KHS_AI_VIDEO_TRANSLATOR/Dockerfile) uses a multi-stage build:
- Builds the React frontend with Node 20.
- Bundles Python 3.11 with FFmpeg and authentic Khmer fonts (`fonts-khmeros`, `fonts-noto-core`).
- Serves the unified app on port `8000`.

### Deploying to a VPS (DigitalOcean, Hetzner, Linode, AWS EC2, or Vultr)

1. **Rent an Ubuntu 22.04 / 24.04 VPS** (recommended specs: 2+ vCPU, 4GB+ RAM, 40GB+ SSD storage).
2. **Install Docker & Docker Compose on your server**:
   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh
   sh get-docker.sh
   ```
3. **Clone or upload your project code**:
   ```bash
   git clone <your-repo-url> pro-khs
   cd pro-khs
   ```
4. **Configure your API keys in `.env`**:
   ```bash
   cp .env.example .env
   nano .env
   ```
5. **Start the container**:
   ```bash
   docker compose up -d --build
   ```
6. Access your app at `http://your-server-ip:8000`.

---

## 🔒 Adding SSL Domain (HTTPS with Nginx & Certbot)

To access via `https://yourdomain.com`:

1. Install Nginx and Certbot:
   ```bash
   sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx
   ```
2. Create an Nginx site configuration (`/etc/nginx/sites-available/prokhs`):
   ```nginx
   server {
       server_name yourdomain.com www.yourdomain.com;

       # Max upload file size for large film video files
       client_max_body_size 500M;

       location / {
           proxy_pass http://127.0.0.1:8000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
3. Enable and generate free SSL certificate:
   ```bash
   sudo ln -s /etc/nginx/sites-available/prokhs /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   sudo certbot --nginx -d yourdomain.com
   ```

---

## ☁️ Platform-as-a-Service (PaaS) Options

### 1. Railway.app
1. Link your GitHub repository to [Railway](https://railway.app/).
2. Railway detects the `Dockerfile` automatically.
3. In the Railway dashboard:
   - Go to **Volumes** -> Click **Add Volume** -> Mount path: `/app/backend/data`.
   - Go to **Variables** -> Add `GEMINI_API_KEY`, `OPENAI_API_KEY`.
4. Deploy!

### 2. Render.com
1. Create a new **Web Service** on [Render](https://render.com/).
2. Select **Docker** environment.
3. Under **Disks**, add a persistent disk mounted to `/app/backend/data` (10GB+ recommended).
4. Add environment variables and deploy.

### 3. Fly.io
1. Install `flyctl` CLI.
2. Initialize app: `fly launch`.
3. Create persistent storage:
   ```bash
   fly volumes create pro_khs_data --size 20
   ```
4. Attach volume in `fly.toml`:
   ```toml
   [mounts]
     source = "pro_khs_data"
     destination = "/app/backend/data"
   ```
5. Deploy: `fly deploy`.

---

## ⚡ Hardware & Sizing Recommendations

| Workload | Recommended Specs | Cloud Cost |
| :--- | :--- | :--- |
| **Testing / Low Traffic** | 1-2 vCPU, 2-4 GB RAM, 20 GB SSD | ~$5 - $7 / mo (Hetzner, DigitalOcean) |
| **Movie Recap Production** (Regular 1080p rendering) | 2-4 vCPU, 4-8 GB RAM, 50 GB+ SSD | ~$10 - $20 / mo (Hetzner Cloud, Linode) |
| **Heavy Video Processing** (4K burn-in & multi-stems) | 4+ vCPU, 8-16 GB RAM, 100 GB NVMe | ~$30 - $40 / mo |
