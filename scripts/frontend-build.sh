#!/bin/bash

# Frontend build and serve script for Stacks Staking Rewards dApp
# Handles npm installation, build, and local development server

echo "=================================================="
echo "Frontend Setup and Build Script"
echo "=================================================="

# Navigate to frontend directory
cd frontend

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed. Please install Node.js first:"
    echo "Visit: https://nodejs.org/"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "Error: npm is not installed. Please install npm first"
    exit 1
fi

echo "Node.js version: $(node --version)"
echo "npm version: $(npm --version)"

# Step 1: Install dependencies
echo "Step 1: Installing npm dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "Error: Failed to install dependencies"
    exit 1
fi

# Step 2: Check if user wants to build for production or start development server
echo "Step 2: Choose build option:"
echo "1) Start development server (recommended for testing)"
echo "2) Build for production"
read -p "Enter choice (1 or 2): " -n 1 -r
echo

case $REPLY in
    1)
        echo "Starting development server..."
        echo "The app will be available at http://localhost:3000"
        echo "Press Ctrl+C to stop the server"
        npm start
        ;;
    2)
        echo "Building for production..."
        npm run build
        
        if [ $? -eq 0 ]; then
            echo "=================================================="
            echo "Production build completed successfully!"
            echo "=================================================="
            echo "Built files are in the 'build' directory"
            echo ""
            echo "To serve the production build locally:"
            echo "npx serve -s build"
            echo ""
            echo "To deploy to a web server:"
            echo "1. Copy the contents of the 'build' directory to your web server"
            echo "2. Ensure your web server is configured for single-page applications"
        else
            echo "Build failed. Check for errors and try again."
            exit 1
        fi
        ;;
    *)
        echo "Invalid choice. Exiting."
        exit 1
        ;;
esac

echo "=================================================="
echo "Frontend script completed"
echo "=================================================="