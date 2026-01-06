#!/bin/bash

# Bike Manager - Development Environment Setup Script
# This script sets up and starts the development environment

set -e

echo "========================================="
echo "   Bike Manager - Development Setup"
echo "========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Node.js version
echo "Checking Node.js version..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed. Please install Node.js 18+${NC}"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}Error: Node.js version 18+ is required. Current version: $(node -v)${NC}"
    exit 1
fi
echo -e "${GREEN}Node.js version: $(node -v) ✓${NC}"

# Check npm
echo "Checking npm..."
if ! command -v npm &> /dev/null; then
    echo -e "${RED}Error: npm is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}npm version: $(npm -v) ✓${NC}"

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo ""
    echo -e "${YELLOW}Creating .env file...${NC}"
    cat > .env << 'EOF'
# Bike Manager Environment Configuration

# Server Configuration
PORT=3001
NODE_ENV=development

# External API Keys (optional - app works with free tiers or mock data for testing)
# Get your free API key from: https://openrouteservice.org/dev/#/signup
OPENROUTESERVICE_API_KEY=

# Get your free API key from: https://openweathermap.org/api
OPENWEATHERMAP_API_KEY=

# Database
DATABASE_PATH=./data/bike_manager.db

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173
EOF
    echo -e "${GREEN}.env file created. Please add your API keys for full functionality.${NC}"
fi

# Install backend dependencies
echo ""
echo "Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo ""
echo "Installing frontend dependencies..."
cd frontend
npm install
cd ..

# Initialize database
echo ""
echo "Initializing database..."
cd backend
npm run db:init 2>/dev/null || echo "Database initialization will occur on first run"
cd ..

# Create data directory if it doesn't exist
mkdir -p backend/data

echo ""
echo "========================================="
echo -e "${GREEN}   Setup Complete!${NC}"
echo "========================================="
echo ""
echo "To start the development servers:"
echo ""
echo "  Option 1 - Run both servers (recommended):"
echo "    ./start.sh"
echo ""
echo "  Option 2 - Run servers separately:"
echo "    Terminal 1 (Backend):  cd backend && npm run dev"
echo "    Terminal 2 (Frontend): cd frontend && npm run dev"
echo ""
echo "Application URLs:"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:3001"
echo "  API Docs: http://localhost:3001/api-docs (if available)"
echo ""
echo -e "${YELLOW}Note: For full functionality, add API keys to .env file${NC}"
echo ""
