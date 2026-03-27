#!/bin/bash

# ClawdBot Maintenance Script
# Handles updates, backups, and monitoring

set -e

# Color codes
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

COMMAND=${1:-help}
BACKUP_DIR="${2:-./backups}"

show_help() {
    cat << EOF
ClawdBot Maintenance Tool

Usage: ./maintain.sh <command> [options]

Commands:
    status              Show service status and resource usage
    logs <service>      View logs (openclaw, ollama)
    restart <service>   Restart service (all, openclaw, ollama)
    stop                Stop all services
    start               Start all services
    update              Update Docker images and restart
    backup <dir>        Backup OpenClaw data
    restore <dir>       Restore OpenClaw data from backup
    clean               Clean up old Docker images and logs
    models              List and manage Ollama models
    list-models         List downloaded models
    download-model      Download a new model
    optimize            Performance optimization
    help                Show this help message

Examples:
    ./maintain.sh status
    ./maintain.sh logs openclaw
    ./maintain.sh backup ./my-backup
    ./maintain.sh download-model
EOF
}

status() {
    echo -e "${YELLOW}=== Docker Services ===${NC}"
    docker-compose ps

    echo -e "\n${YELLOW}=== Resource Usage ===${NC}"
    docker stats --no-stream

    echo -e "\n${YELLOW}=== Disk Usage ===${NC}"
    du -sh ~/.ollama/ || echo "Ollama data not found"
    df -h / | tail -1
}

view_logs() {
    local service=${1:-openclaw}
    if [ "$service" == "all" ]; then
        docker-compose logs -f --tail=100
    else
        docker-compose logs -f --tail=100 "$service"
    fi
}

restart_service() {
    local service=${1:-all}
    echo "Restarting $service..."
    if [ "$service" == "all" ]; then
        docker-compose restart
    else
        docker-compose restart "$service"
    fi
    echo -e "${GREEN}✓ Restarted${NC}"
}

stop_services() {
    echo "Stopping all services..."
    docker-compose down
    echo -e "${GREEN}✓ Services stopped${NC}"
}

start_services() {
    echo "Starting all services..."
    docker-compose up -d
    sleep 10
    docker-compose ps
    echo -e "${GREEN}✓ Services started${NC}"
}

update_images() {
    echo -e "${YELLOW}Updating Docker images...${NC}"
    docker-compose pull
    docker-compose up -d
    echo "Waiting for services to stabilize..."
    sleep 30
    docker-compose ps
    echo -e "${GREEN}✓ Update complete${NC}"
}

backup_data() {
    local backup_path="$1"
    mkdir -p "$backup_path"

    echo -e "${YELLOW}Backing up OpenClaw data...${NC}"
    docker cp openclaw-app:/app/data "$backup_path/openclaw-data-$(date +%Y%m%d-%H%M%S)"

    echo -e "${GREEN}✓ Backup complete at: $backup_path${NC}"
}

restore_data() {
    local backup_path="$1"

    if [ ! -d "$backup_path" ]; then
        echo -e "${RED}✗ Backup path not found: $backup_path${NC}"
        exit 1
    fi

    echo -e "${YELLOW}Restoring OpenClaw data from: $backup_path${NC}"
    echo "Warning: This will overwrite current data!"
    read -p "Continue? (yes/no) " confirm

    if [ "$confirm" == "yes" ]; then
        docker cp "$backup_path" openclaw-app:/app/
        docker-compose restart openclaw
        echo -e "${GREEN}✓ Restore complete${NC}"
    else
        echo "Restore cancelled"
    fi
}

clean_docker() {
    echo -e "${YELLOW}Cleaning up Docker...${NC}"

    echo "Removing unused images..."
    docker image prune -f -a --filter "until=72h"

    echo "Cleaning up logs..."
    docker system prune -f --volumes

    echo -e "${GREEN}✓ Cleanup complete${NC}"
}

list_models() {
    echo -e "${YELLOW}Available Ollama Models:${NC}"
    docker exec ollama-server ollama list
}

download_model() {
    local model=${1}

    if [ -z "$model" ]; then
        echo -e "${YELLOW}Popular models:${NC}"
        echo "  - llama3.2:3b (2GB, fast)"
        echo "  - llama3.1:8b (5GB, recommended)"
        echo "  - llama3.1:70b (40GB, best quality)"
        echo "  - mistral (5GB)"
        echo "  - neural-chat (4GB)"

        read -p "Enter model name: " model
    fi

    if [ -z "$model" ]; then
        echo "Model name required"
        return 1
    fi

    echo -e "${YELLOW}Downloading $model...${NC}"
    echo "(This may take several minutes)"
    docker exec ollama-server ollama pull "$model"
    echo -e "${GREEN}✓ Downloaded$NC}"
    docker exec ollama-server ollama list
}

optimize() {
    echo -e "${YELLOW}Performance Optimization${NC}"

    # Check available memory
    available_mem=$(free -g | awk '/^Mem:/ {print $7}')
    echo "Available memory: ${available_mem}GB"

    if [ "$available_mem" -lt 8 ]; then
        echo -e "${YELLOW}Low memory detected. Consider:${NC}"
        echo "  - Using llama3.2:3b instead of llama3.1:8b"
        echo "  - Removing unused models: ollama rm MODEL_NAME"
    fi

    # Check disk
    disk_usage=$(df / | awk '/\// {print $(NF-1)}' | sed 's/%//')
    echo "Disk usage: ${disk_usage}%"

    if [ "$disk_usage" -gt 80 ]; then
        echo -e "${RED}High disk usage! Consider cleaning up.${NC}"
        echo "Run: ./maintain.sh clean"
    fi

    # Enable Nginx caching headers
    echo -e "\n${YELLOW}Checking Nginx caching...${NC}"
    if grep -q "Cache-Control" /etc/nginx/sites-available/clawdbot; then
        echo "✓ Caching headers already configured"
    else
        echo "Consider adding caching headers to nginx config"
    fi

    echo -e "${GREEN}✓ Optimization check complete${NC}"
}

# Main
case "$COMMAND" in
    status)
        status
        ;;
    logs)
        view_logs "$2"
        ;;
    restart)
        restart_service "$2"
        ;;
    stop)
        stop_services
        ;;
    start)
        start_services
        ;;
    update)
        update_images
        ;;
    backup)
        backup_data "$BACKUP_DIR"
        ;;
    restore)
        if [ -z "$2" ]; then
            echo "Usage: ./maintain.sh restore <backup-path>"
            exit 1
        fi
        restore_data "$2"
        ;;
    clean)
        clean_docker
        ;;
    list-models)
        list_models
        ;;
    download-model)
        download_model "$2"
        ;;
    models)
        list_models
        ;;
    optimize)
        optimize
        ;;
    help|*)
        show_help
        ;;
esac
