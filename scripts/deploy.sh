#!/bin/bash

# Stacks Token Staking and Rewards dApp Deployment Script
# This script handles contract compilation, testing, and deployment to Stacks testnet

echo "=================================================="
echo "Stacks Staking Rewards dApp Deployment Script"
echo "=================================================="

# Check if Clarinet is installed
if ! command -v clarinet &> /dev/null; then
    echo "Error: Clarinet is not installed. Please install Clarinet first:"
    echo "curl --proto '=https' --tlsv1.2 -sSf https://run.clarinet.io | sh"
    exit 1
fi

# Step 1: Check Clarinet project setup
echo "Step 1: Checking Clarinet project setup..."
if [ ! -f "Clarinet.toml" ]; then
    echo "Error: Clarinet.toml not found. This script should be run from the project root."
    exit 1
else
    echo "Clarinet project already exists"
fi

# Step 2: Check contract syntax and run tests
echo "Step 2: Running contract syntax check..."
clarinet check

if [ $? -ne 0 ]; then
    echo "Error: Contract syntax check failed"
    exit 1
fi

echo "Step 3: Running contract tests..."
clarinet test

if [ $? -ne 0 ]; then
    echo "Warning: Some tests failed. Review test results before deploying."
    read -p "Do you want to continue with deployment? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Step 4: Generate deployment plan
echo "Step 4: Generating deployment plan..."
clarinet deployments generate --testnet

# Step 5: Deploy to testnet
echo "Step 5: Deploying to Stacks testnet..."
echo "Note: You will need testnet STX tokens for deployment"
echo "Get testnet tokens from: https://explorer.stacks.co/sandbox/faucet"

read -p "Do you have testnet STX and want to deploy? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    clarinet deployments apply --testnet
    
    if [ $? -eq 0 ]; then
        echo "=================================================="
        echo "Deployment completed successfully!"
        echo "=================================================="
        echo "Contract deployed to Stacks testnet"
        echo "Check deployment status at: https://explorer.stacks.co/?chain=testnet"
        echo ""
        echo "Next steps:"
        echo "1. Note down the contract address from the deployment output"
        echo "2. Update CONTRACT_ADDRESS in frontend/src/App.js"
        echo "3. Build and deploy the frontend"
    else
        echo "Deployment failed. Check your testnet STX balance and try again."
        exit 1
    fi
else
    echo "Deployment skipped. You can deploy later using:"
    echo "clarinet deployments apply --testnet"
fi

echo "=================================================="
echo "Deployment script completed"
echo "=================================================="