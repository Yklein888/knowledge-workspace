# ClawdBot Self-Hosting

🤖 Complete guide and automation scripts for self-hosting ClawdBot on Oracle Cloud Always Free Tier.

**Cost: $0/month** ✨

## What's Included

- **docker-compose.yml** - Complete Docker setup with OpenClaw + Ollama
- **setup.sh** - Automated installation of all components (Steps 3-8)
- **SELFHOST_GUIDE.md** - Comprehensive step-by-step guide
- **QUICKSTART.md** - Fast-track setup for experienced users
- **nginx-ssl-setup.sh** - Automated SSL/HTTPS configuration
- **maintain.sh** - Operational maintenance tools
- **.env.example** - Configuration template

## Quick Start

### For Experienced Users (5 minutes)

```bash
# 1. Connect to your Oracle Cloud instance
ssh -i your-key.key ubuntu@YOUR_PUBLIC_IP

# 2. Clone this repository
git clone <repo-url> clawdbot-selfhost
cd clawdbot-selfhost

# 3. Run setup
chmod +x setup.sh
sudo ./setup.sh

# 4. Configure
nano .env

# 5. Access at http://YOUR_PUBLIC_IP:3000
```

### For First-Time Users

Read **SELFHOST_GUIDE.md** - it covers all 8 steps in detail:

1. ✅ Create Oracle Cloud Account
2. ✅ Provision ARM Instance
3. ✅ Secure Your Server
4. ✅ Install Docker & Docker Compose
5. ✅ Deploy OpenClaw with Docker Compose
6. ✅ Set Up Nginx Reverse Proxy & SSL
7. ✅ Download AI Models
8. ✅ Configure & Optimize

## Key Commands

```bash
# Check status
./maintain.sh status

# View logs
./maintain.sh logs openclaw

# Setup SSL for your domain
sudo ./nginx-ssl-setup.sh

# Backup your data
./maintain.sh backup ./backups

# Download AI models
./maintain.sh download-model

# Optimize performance
./maintain.sh optimize
```

## Architecture

```
┌─────────────────────────────────────┐
│         Your Domain (HTTPS)         │
│      https://yourdomain.com         │
└────────────────┬────────────────────┘
                 │
┌────────────────┴────────────────────┐
│         Nginx Reverse Proxy         │
│      (80, 443 - Let's Encrypt SSL) │
└────────────────┬────────────────────┘
                 │
        ┌────────┴────────┐
        │                 │
┌───────▼────────┐  ┌────▼───────────┐
│   OpenClaw     │  │    Ollama API  │
│   Port 3000    │  │   Port 11434   │
└────────────────┘  └────────────────┘
        │                 │
   Web Interface    AI Model Engine
   User Management   (Llama 3, etc.)
```

## System Requirements

### Minimum (Always Free Oracle Cloud)
- 4 ARM OCPUs
- 24 GB RAM
- 200 GB Storage
- Ubuntu 22.04 or 24.04

### Recommended
- 8+ cores for better performance
- 32+ GB RAM for larger models
- Fast SSD storage

## Configuration

All settings are in `.env`:

```bash
# Admin account
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=your-secure-password

# Security
SECRET_KEY=auto-generated-by-setup

# AI Models
PRIMARY_MODEL=llama3.1:8b
FALLBACK_MODEL=llama3.2:3b
```

See `SELFHOST_GUIDE.md` for complete configuration options.

## Available Models

| Model | Size | Speed | Quality | Best For |
|-------|------|-------|---------|----------|
| llama3.2:3b | 2GB | ⚡⚡⚡ | Good | Testing, demos |
| llama3.1:8b | 5GB | ⚡⚡ | Excellent | General use ⭐ |
| llama3.1:70b | 40GB | ⚡ | Best | Production |
| mistral | 5GB | ⚡⚡ | Good | Alternative |

## Costs Breakdown

| Component | Oracle Cloud Always Free | Cost |
|-----------|-------------------------|------|
| Compute (4 OCPUs, 24GB RAM) | ✓ Included | $0 |
| Storage (200GB) | ✓ Included | $0 |
| SSL Certificate | Let's Encrypt | $0 |
| Domain Name | Optional (can use IP) | $0-15/year |
| **Total** | | **$0/month** |

## Features

✅ **Always Free** - No charges for compute, storage, bandwidth
✅ **Secure** - UFW firewall, Fail2Ban, automatic security updates
✅ **HTTPS** - Free SSL certificates with Let's Encrypt
✅ **Flexible** - Choose from multiple AI models
✅ **Scalable** - Easy model swapping and configuration
✅ **Monitored** - Resource usage monitoring tools
✅ **Maintained** - Automated updates and backups

## Security

This setup includes:
- UFW firewall with restricted ports
- Fail2Ban for intrusion prevention
- Automatic security updates
- SSH key authentication only (no passwords)
- HTTPS/SSL encryption
- Admin-only signups
- Secret key encryption

See `SELFHOST_GUIDE.md` for security checklist.

## Troubleshooting

### Services won't start
```bash
docker-compose logs
docker-compose up -d  # try again
```

### Slow responses
```bash
docker stats  # check CPU/memory
# Consider using smaller model (llama3.2:3b)
```

### Can't access via domain
```bash
# Verify DNS is pointing to your IP
nslookup yourdomain.com
# Allow time for DNS propagation (up to 48 hours)
```

### Out of disk space
```bash
docker exec ollama-server ollama rm MODEL_NAME
./maintain.sh clean
```

See `SELFHOST_GUIDE.md` troubleshooting section for more.

## Maintenance

Regular maintenance tasks:

```bash
# Weekly - Check status
./maintain.sh status

# Monthly - Update images
./maintain.sh update

# Monthly - Backup data
./maintain.sh backup ./backups

# Quarterly - Cleanup
./maintain.sh clean

# As needed - Add new models
./maintain.sh download-model
```

## Backup & Recovery

### Backup
```bash
./maintain.sh backup ./my-backups
```

### Restore
```bash
./maintain.sh restore ./my-backups/openclaw-data-20260327-120000
```

## Performance Tips

1. **Use smaller models on low-spec hardware**
   - llama3.2:3b instead of llama3.1:8b

2. **Enable Nginx caching** (already configured)
   - Reduces server load for static assets

3. **Monitor resource usage**
   - `./maintain.sh status`

4. **Regular cleanup**
   - `./maintain.sh clean`

## Next Steps After Setup

1. ✅ Complete initial setup from this guide
2. ✅ Set up domain and SSL certificate
3. ✅ Configure admin account
4. ✅ Test with small model (llama3.2:3b)
5. ✅ Pull desired production model (llama3.1:8b)
6. ✅ Configure email notifications
7. ✅ Set up automated backups
8. ✅ Monitor performance and logs

## Advanced Topics

- **Custom models** - Use with Ollama's library
- **Docker registry** - Push your own images
- **Load balancing** - Multiple instances
- **Database backup** - Automated snapshots
- **Monitoring** - Prometheus, Grafana integration
- **CI/CD** - Automatic updates and rollback

See `SELFHOST_GUIDE.md` for additional resources.

## Support & Community

- **Documentation**: `SELFHOST_GUIDE.md`
- **Quick Start**: `QUICKSTART.md`
- **Maintenance**: `./maintain.sh help`
- **Logs**: `docker-compose logs -f`

## License

This setup guide is provided as-is for educational and personal use.

## FAQ

**Q: Do I need to pay for Oracle Cloud?**
A: No, the Always Free tier is perpetual. No charges unless you exceed free limits.

**Q: Can I use a different cloud provider?**
A: Yes, any Linux server with Docker will work. Adjust firewall rules accordingly.

**Q: What if I run out of storage?**
A: Delete unused models or increase storage (may incur charges).

**Q: How do I update OpenClaw?**
A: Run `./maintain.sh update` - it pulls latest images and restarts.

**Q: Can I run multiple models simultaneously?**
A: Yes, Ollama supports model loading on-demand.

---

**Last Updated**: 2026-03-27
**Version**: 1.0
**Status**: Production Ready ✅
