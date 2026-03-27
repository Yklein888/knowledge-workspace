# ClawdBot Self-Hosting Guide

Complete guide for self-hosting ClawdBot on Oracle Cloud Always Free Tier.

## 📋 Prerequisites

- ✅ Credit/debit card (for Oracle Cloud identity verification - not charged)
- ✅ Domain name (free options: DuckDNS, Freenom, or use Oracle Cloud IP temporarily)
- ✅ SSH client (Terminal on Mac/Linux, PuTTY or WSL on Windows)
- ✅ Basic terminal command familiarity

## 💰 Cost: $0/month

Oracle Cloud Always Free Tier includes:
- 4 ARM OCPUs
- 24 GB RAM
- 200 GB Storage
- Perpetual free usage

---

## Step 1: Create Oracle Cloud Account

1. Go to https://www.oracle.com/cloud/free/
2. Click "Start for free"
3. Complete registration with email verification
4. Add payment method (won't be charged for free tier)
5. Go to Oracle Cloud Console

Your account credentials:
- Cloud Account Name: **yklein89**
- Email: **yklein89@gmail.com**
- Username: **yklein89**

---

## Step 2: Provision ARM Instance

### In Oracle Cloud Console:

1. Navigate to **Compute** → **Instances**
2. Click **Create Instance**
3. Configure the instance:
   - **Image**: Ubuntu 22.04 or 24.04 (Always Free eligible)
   - **Shape**: VM.Standard.A1.Flex
   - **OCPU count**: 4
   - **Memory**: 24 GB
   - **Storage**: 100-200 GB

4. Under **Networking**:
   - Create or select a Virtual Cloud Network
   - Assign public IP address
   - Create security list with these rules:
     - Ingress: TCP 22 (SSH)
     - Ingress: TCP 80 (HTTP)
     - Ingress: TCP 443 (HTTPS)

5. Under **SSH Key**:
   - Select or generate SSH key pair
   - Save private key securely

6. Click **Create Instance** and wait for it to start

### Connect to Your Instance

```bash
# Set permissions on your SSH key
chmod 600 /path/to/your/private-key.key

# Connect via SSH
ssh -i /path/to/your/private-key.key ubuntu@YOUR_PUBLIC_IP
```

Find your public IP in the Oracle Cloud Console under the instance details.

---

## Step 3: Secure Your Server

Run the automated setup script (handles UFW, Fail2Ban, auto-updates):

```bash
sudo bash setup.sh
```

### Manual Configuration (if not using script):

#### Enable UFW Firewall
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

#### Install Fail2Ban
```bash
sudo apt-get install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

#### Disable Password SSH (use key-based only)
```bash
sudo sed -i 's/#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config
sudo systemctl restart ssh
```

#### Enable Auto-Updates
```bash
sudo apt-get install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

---

## Step 4: Install Docker & Docker Compose

```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add your user to docker group
sudo usermod -aG docker $USER
# Log out and log back in for this to take effect

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker --version
docker-compose --version
```

---

## Step 5: Deploy OpenClaw with Docker Compose

### Clone or Copy Files

```bash
# Create directory
mkdir -p ~/clawdbot
cd ~/clawdbot

# Copy the docker-compose.yml and .env.example from this repo
# Or create them manually from the provided templates
```

### Configure Environment

```bash
# Create .env from template
cp .env.example .env

# Generate secure secret key
openssl rand -hex 32

# Edit .env with your settings
nano .env
```

**Required settings in .env:**
- `ADMIN_EMAIL`: Your admin email
- `ADMIN_PASSWORD`: Strong password (minimum 12 characters)
- `SECRET_KEY`: Use the output from `openssl rand -hex 32`
- `DOMAIN`: Your domain name
- `SSL_EMAIL`: Email for Let's Encrypt notifications

### Start Services

```bash
docker-compose pull
docker-compose up -d

# Wait for services to start (30 seconds)
sleep 30

# Check status
docker-compose ps
docker-compose logs -f
```

### Health Check

```bash
# Check Ollama API
curl http://localhost:11434/api/tags

# Check OpenClaw
curl http://localhost:3000/health
```

---

## Step 6: Set Up Nginx Reverse Proxy & SSL

### Install Nginx

```bash
sudo apt-get install -y nginx certbot python3-certbot-nginx
```

### Create Nginx Config

```bash
sudo nano /etc/nginx/sites-available/clawdbot
```

Paste this configuration:

```nginx
upstream openclaw {
    server localhost:3000;
}

upstream ollama {
    server localhost:11434;
}

server {
    listen 80;
    server_name YOUR_DOMAIN.com;

    location / {
        proxy_pass http://openclaw;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
    }

    location /api/ollama/ {
        proxy_pass http://ollama/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### Enable & Test

```bash
sudo ln -sf /etc/nginx/sites-available/clawdbot /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

### Obtain SSL Certificate

**First, point your domain to your server's public IP address**

Then:

```bash
sudo certbot certonly --nginx -d YOUR_DOMAIN.com
```

Follow the prompts. Certbot will auto-renew.

### Update Nginx for HTTPS

Edit `/etc/nginx/sites-available/clawdbot` to add SSL configuration:

```nginx
# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name YOUR_DOMAIN.com;
    return 301 https://$server_name$request_uri;
}

# Main HTTPS server
server {
    listen 443 ssl http2;
    server_name YOUR_DOMAIN.com;

    ssl_certificate /etc/letsencrypt/live/YOUR_DOMAIN.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/YOUR_DOMAIN.com/privkey.pem;

    # ... rest of configuration ...
}
```

Reload: `sudo systemctl reload nginx`

---

## Step 7: Download AI Models

### Using Ollama

```bash
# List available models
docker exec ollama-server ollama list

# Pull Llama 3.2 3B (lightweight, for testing)
docker exec ollama-server ollama pull llama3.2:3b

# Pull Llama 3.1 8B (general-purpose, recommended)
docker exec ollama-server ollama pull llama3.1:8b

# View downloaded models
docker exec ollama-server ollama list
```

**Model Details:**
- `llama3.2:3b` - 2GB, fast responses, for testing
- `llama3.1:8b` - 5GB, better quality, recommended
- `llama3.1:70b` - 40GB, professional quality (requires more resources)

---

## Step 8: Configure & Optimize

### Admin Account Setup

1. Access your instance at `https://YOUR_DOMAIN.com`
2. Complete initial setup with admin credentials from `.env`
3. Disable public signups (already set in `.env`)

### Performance Optimizations

#### Enable Caching Headers

Add to Nginx config:

```nginx
# Cache static files
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
    expires 30d;
    add_header Cache-Control "public, immutable";
}
```

#### Monitor Resources

```bash
# Check container resource usage
docker stats

# View logs
docker-compose logs -f openclaw
docker-compose logs -f ollama

# Check disk usage
du -sh ~/clawdbot/
df -h
```

#### Adjust Model Size

If running low on resources:
- Use `llama3.2:3b` instead of `llama3.1:8b`
- Remove unused models: `docker exec ollama-server ollama rm MODEL_NAME`

---

## 🔒 Security Checklist

- ✅ UFW firewall enabled
- ✅ SSH key-based authentication only
- ✅ Fail2Ban installed and running
- ✅ Automatic security updates enabled
- ✅ HTTPS with Let's Encrypt SSL
- ✅ Strong admin password (12+ characters)
- ✅ Signups disabled
- ✅ Regular backups scheduled

---

## 📊 Monitoring & Maintenance

### Docker Management

```bash
# Restart all services
docker-compose restart

# Update containers
docker-compose pull
docker-compose up -d

# View logs
docker-compose logs -f --tail=100

# Backup data
docker cp openclaw-app:/app/data ./backup/
```

### Certificate Renewal

Let's Encrypt automatically renews 30 days before expiration:

```bash
# Manual renewal (if needed)
sudo certbot renew --force-renewal

# Check renewal status
sudo certbot status
```

### Disk Space Management

```bash
# Check usage
df -h /
du -sh ~/.ollama/

# Remove old Docker images
docker image prune -a

# Clean up unused Docker data
docker system prune -a
```

---

## 🐛 Troubleshooting

### Containers won't start

```bash
# Check logs
docker-compose logs openclaw
docker-compose logs ollama

# Rebuild containers
docker-compose down
docker-compose up -d
```

### Ollama API not responding

```bash
# Check Ollama health
curl http://localhost:11434/api/tags

# Restart Ollama
docker-compose restart ollama
```

### OpenClaw slow or unresponsive

```bash
# Check resource usage
docker stats

# View OpenClaw logs
docker-compose logs -f openclaw

# Consider using smaller model (llama3.2:3b)
```

### SSL Certificate issues

```bash
# Check certificate expiry
sudo certbot certificates

# Renew manually
sudo certbot renew --force-renewal

# Check Nginx SSL config
sudo nginx -t
```

### Can't connect via domain

1. Verify DNS is pointing to your server's public IP
2. Allow time for DNS propagation (up to 48 hours)
3. Check firewall rules in Oracle Cloud Console
4. Test with public IP directly: `https://YOUR_PUBLIC_IP`

---

## 📚 Additional Resources

- [Oracle Cloud Always Free Tier](https://www.oracle.com/cloud/free/)
- [OpenClaw Documentation](https://openclaw.ai/docs)
- [Ollama Models](https://ollama.ai/library)
- [Docker Compose Reference](https://docs.docker.com/compose/compose-file/)
- [Nginx Configuration](https://nginx.org/en/docs/)
- [Let's Encrypt](https://letsencrypt.org/docs/)

---

## 📧 Support

If you encounter issues:
1. Check the logs: `docker-compose logs -f`
2. Review this guide's troubleshooting section
3. Check Oracle Cloud documentation
4. Visit OpenClaw community forums

---

**Last Updated:** 2026-03-27
**Version:** 1.0
