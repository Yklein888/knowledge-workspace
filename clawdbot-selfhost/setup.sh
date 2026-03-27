#!/bin/bash
set -e

# ClawdBot Self-Hosting Setup Script
# This script automates steps 3-8 of the setup process
# Prerequisites: Ubuntu 22.04+ with sudo access

echo "🤖 ClawdBot Self-Hosting Setup"
echo "==============================="

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running as root or with sudo
if [[ $EUID -ne 0 ]]; then
   echo -e "${RED}This script must be run as root or with sudo${NC}"
   exit 1
fi

# Step 3: Secure the Server
echo -e "${YELLOW}Step 3: Securing your server...${NC}"
apt-get update
apt-get install -y ufw fail2ban curl wget git

# Configure UFW Firewall
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp   # SSH
ufw allow 80/tcp   # HTTP
ufw allow 443/tcp  # HTTPS
ufw enable -y

# Configure Fail2Ban
systemctl enable fail2ban
systemctl restart fail2ban

# Enable automatic security updates
apt-get install -y unattended-upgrades
dpkg-reconfigure -plow unattended-upgrades

echo -e "${GREEN}✓ Server secured${NC}"

# Step 4: Install Docker & Docker Compose
echo -e "${YELLOW}Step 4: Installing Docker and Docker Compose...${NC}"

# Remove old Docker versions
apt-get remove -y docker docker-engine docker.io containerd runc || true

# Install Docker using official script
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Add current user to docker group
usermod -aG docker ${SUDO_USER:-$USER}

# Install Docker Compose
curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# Start Docker
systemctl enable docker
systemctl start docker

echo -e "${GREEN}✓ Docker installed${NC}"
docker --version
docker-compose --version

# Step 5: Prepare Environment
echo -e "${YELLOW}Step 5: Setting up environment...${NC}"

# Create app directory
mkdir -p /opt/clawdbot
cd /opt/clawdbot

# Generate secret key if .env doesn't exist
if [ ! -f .env ]; then
    cp /path/to/.env.example .env

    # Generate a secure secret key
    SECRET_KEY=$(openssl rand -hex 32)
    sed -i "s/your-secret-key-here-use-openssl-rand-hex-32/$SECRET_KEY/" .env

    echo -e "${YELLOW}Generated secret key. Update .env with your configuration:${NC}"
    echo "  ADMIN_EMAIL"
    echo "  ADMIN_PASSWORD"
    echo "  DOMAIN"
    echo "  SSL_EMAIL"
    cat .env
fi

echo -e "${GREEN}✓ Environment configured${NC}"

# Step 6: Deploy with Docker Compose
echo -e "${YELLOW}Step 6: Deploying OpenClaw with Docker...${NC}"

docker-compose pull
docker-compose up -d

# Wait for services to be ready
echo "Waiting for services to start..."
sleep 30

# Check if services are running
if docker-compose ps | grep -q "running"; then
    echo -e "${GREEN}✓ Docker services deployed${NC}"
else
    echo -e "${RED}✗ Docker services failed to start${NC}"
    docker-compose logs
    exit 1
fi

# Step 7: Install Nginx & Let's Encrypt
echo -e "${YELLOW}Step 7: Setting up Nginx reverse proxy with SSL...${NC}"

apt-get install -y nginx certbot python3-certbot-nginx

# Create Nginx config for ClawdBot
cat > /etc/nginx/sites-available/clawdbot << 'EOF'
upstream openclaw {
    server localhost:3000;
}

upstream ollama {
    server localhost:11434;
}

server {
    listen 80;
    server_name _;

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
EOF

# Enable Nginx config
ln -sf /etc/nginx/sites-available/clawdbot /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test Nginx config
nginx -t

# Reload Nginx
systemctl enable nginx
systemctl restart nginx

echo -e "${GREEN}✓ Nginx configured${NC}"

# Step 8: Load AI Models
echo -e "${YELLOW}Step 8: Downloading AI models...${NC}"

# Pull Llama 3.2 3B (lighter for testing)
docker exec ollama-server ollama pull llama3.2:3b

# Pull Llama 3.1 8B (general-purpose)
echo "Pulling Llama 3.1 8B (this may take a while)..."
docker exec ollama-server ollama pull llama3.1:8b

echo -e "${GREEN}✓ AI models downloaded${NC}"

# Final Setup
echo -e "${YELLOW}Step 9: Final optimization...${NC}"

# Enable caching headers
cat >> /etc/nginx/sites-available/clawdbot << 'EOF'

# Caching settings for static files
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
    expires 30d;
    add_header Cache-Control "public, immutable";
}
EOF

nginx -t && systemctl reload nginx

echo -e "${GREEN}✓ Optimization complete${NC}"

# Summary
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✓ Setup Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "Your ClawdBot instance is running at:"
echo "  - Local: http://localhost:3000"
echo "  - Ollama API: http://localhost:11434"
echo ""
echo "Next steps:"
echo "1. Point your domain to this server's IP address"
echo "2. Run: certbot certonly --nginx -d your-domain.com"
echo "3. Update your Nginx config with the SSL certificate"
echo "4. Access your instance at https://your-domain.com"
echo ""
echo "Check logs with: docker-compose logs -f"
echo ""
