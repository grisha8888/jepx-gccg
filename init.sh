#!/bin/bash

# ============================================================================
# JEPX Shadow Trading POC - Development Environment Setup Script
# ============================================================================
#
# This script sets up the development environment for the JEPX Shadow Trading
# POC application. It installs dependencies, sets up the database, and starts
# the development server.
#
# Technology Stack:
# - Frontend: Next.js 15 (App Router) with React 19
# - Styling: Tailwind CSS with shadcn/ui
# - Backend: Next.js API Routes
# - Database: PostgreSQL with Drizzle ORM
# - Auth: Better Auth with Google OAuth
# - AI: OpenRouter via Vercel AI SDK
#
# Prerequisites:
# - Node.js 20+
# - pnpm package manager
# - Docker (for PostgreSQL)
# ============================================================================

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# ============================================================================
# PREREQUISITES CHECK
# ============================================================================

log_info "Checking prerequisites..."

# Check Node.js
if ! command_exists node; then
    log_error "Node.js is not installed. Please install Node.js 20+ from https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
    log_error "Node.js version 20+ is required. Current version: $(node -v)"
    exit 1
fi
log_success "Node.js $(node -v) detected"

# Check pnpm
if ! command_exists pnpm; then
    log_warning "pnpm is not installed. Installing pnpm..."
    npm install -g pnpm
    if ! command_exists pnpm; then
        log_error "Failed to install pnpm. Please install it manually: npm install -g pnpm"
        exit 1
    fi
fi
log_success "pnpm $(pnpm -v) detected"

# Check Docker
if ! command_exists docker; then
    log_error "Docker is not installed. Please install Docker from https://www.docker.com/"
    exit 1
fi

if ! docker info >/dev/null 2>&1; then
    log_error "Docker daemon is not running. Please start Docker and try again."
    exit 1
fi
log_success "Docker is running"

# ============================================================================
# ENVIRONMENT SETUP
# ============================================================================

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    log_info "Creating .env file from template..."

    if [ -f .env.example ]; then
        cp .env.example .env
        log_success ".env file created from .env.example"
    else
        # Create default .env file
        cat > .env << 'EOF'
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/jepx_shadow_trading"

# Better Auth
BETTER_AUTH_SECRET="your-secret-key-change-in-production"
BETTER_AUTH_URL="http://localhost:3000"

# Google OAuth (configure in Google Cloud Console)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# OpenRouter AI
OPENROUTER_API_KEY=""

# Application
NEXT_PUBLIC_APP_URL="http://localhost:3000"
EOF
        log_warning ".env file created with default values. Please configure your API keys."
    fi
else
    log_info ".env file already exists"
fi

# ============================================================================
# DATABASE SETUP
# ============================================================================

log_info "Setting up PostgreSQL database..."

# Check if PostgreSQL container is already running
if docker ps --format '{{.Names}}' | grep -q "jepx-postgres"; then
    log_info "PostgreSQL container 'jepx-postgres' is already running"
else
    # Check if container exists but is stopped
    if docker ps -a --format '{{.Names}}' | grep -q "jepx-postgres"; then
        log_info "Starting existing PostgreSQL container..."
        docker start jepx-postgres
    else
        log_info "Creating new PostgreSQL container..."
        docker run -d \
            --name jepx-postgres \
            -e POSTGRES_USER=postgres \
            -e POSTGRES_PASSWORD=postgres \
            -e POSTGRES_DB=jepx_shadow_trading \
            -p 5432:5432 \
            -v jepx-postgres-data:/var/lib/postgresql/data \
            postgres:16-alpine
    fi

    # Wait for PostgreSQL to be ready
    log_info "Waiting for PostgreSQL to be ready..."
    for i in {1..30}; do
        if docker exec jepx-postgres pg_isready -U postgres >/dev/null 2>&1; then
            log_success "PostgreSQL is ready"
            break
        fi
        if [ $i -eq 30 ]; then
            log_error "PostgreSQL failed to start within 30 seconds"
            exit 1
        fi
        sleep 1
    done
fi

# ============================================================================
# DEPENDENCIES INSTALLATION
# ============================================================================

log_info "Installing dependencies..."

# Install dependencies with pnpm
pnpm install

log_success "Dependencies installed"

# ============================================================================
# DATABASE MIGRATIONS
# ============================================================================

log_info "Running database migrations..."

# Generate and push schema using Drizzle
if [ -f "drizzle.config.ts" ]; then
    pnpm drizzle-kit push
    log_success "Database migrations completed"
else
    log_warning "drizzle.config.ts not found. Skipping migrations."
fi

# ============================================================================
# SHADCN/UI SETUP
# ============================================================================

# shadcn/ui components are typically installed individually as needed
# The base setup should already be done via the starter kit

# ============================================================================
# START DEVELOPMENT SERVER
# ============================================================================

echo ""
echo "============================================================================"
echo -e "${GREEN}Setup Complete!${NC}"
echo "============================================================================"
echo ""
echo "Environment Details:"
echo "  - Database: PostgreSQL (Docker container 'jepx-postgres')"
echo "  - Database URL: postgresql://postgres:postgres@localhost:5432/jepx_shadow_trading"
echo "  - Application URL: http://localhost:3000"
echo ""
echo -e "${YELLOW}IMPORTANT: Before running the app, configure your .env file:${NC}"
echo "  1. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET for authentication"
echo "  2. Set OPENROUTER_API_KEY for AI features"
echo "  3. Change BETTER_AUTH_SECRET to a secure random string"
echo ""
echo "To start the development server:"
echo "  pnpm dev"
echo ""
echo "To access the application:"
echo "  Open http://localhost:3000 in your browser"
echo ""
echo "To stop the database:"
echo "  docker stop jepx-postgres"
echo ""
echo "To view database logs:"
echo "  docker logs jepx-postgres"
echo ""
echo "============================================================================"

# Optionally start the dev server
read -p "Would you like to start the development server now? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    log_info "Starting development server..."
    pnpm dev
fi
