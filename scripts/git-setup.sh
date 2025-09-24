#!/bin/bash

# Git repository setup and push script for Stacks Staking Rewards dApp
# Initializes git repo, adds files, and pushes to GitHub

echo "=================================================="
echo "Git Repository Setup Script"
echo "=================================================="

# Step 1: Initialize git repository if not already done
if [ ! -d ".git" ]; then
    echo "Step 1: Initializing git repository..."
    git init
    echo "Git repository initialized"
else
    echo "Step 1: Git repository already exists"
fi

# Step 2: Create .gitignore file
echo "Step 2: Creating .gitignore file..."
cat > .gitignore << 'EOF'
# Dependencies
node_modules/
*/node_modules/

# Production builds
build/
dist/

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# IDE and editor files
.vscode/
.idea/
*.swp
*.swo
*~

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# Clarinet cache
.clarinet/

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/
*.lcov

# nyc test coverage
.nyc_output

# Dependency directories
jspm_packages/

# Optional npm cache directory
.npm

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# Next.js build output
.next

# Nuxt.js build / generate output
.nuxt
dist

# Gatsby files
.cache/
public

# Storybook build outputs
.out
.storybook-out
EOF

echo ".gitignore file created"

# Step 3: Add all files to git
echo "Step 3: Adding files to git..."
git add .

# Step 4: Create initial commit
echo "Step 4: Creating initial commit..."
git status
read -p "Review the files to be committed. Continue? (y/n): " -n 1 -r
echo

if [[ $REPLY =~ ^[Yy]$ ]]; then
    git commit -m "Initial commit: Complete Stacks Token Staking and Rewards dApp

Features:
- Clarity smart contract for STX token staking
- Reward calculation based on staking duration
- React frontend with Stacks.js integration
- Comprehensive test suite
- Deployment scripts and documentation
- Admin controls for reward rate management

Contract Functions:
- stake(): Stake STX tokens
- unstake(): Unstake tokens and claim all rewards
- claim-rewards(): Claim rewards without unstaking
- set-reward-rate(): Admin function to adjust rewards
- calculate-rewards(): View pending rewards

Frontend Features:
- Wallet connection with Stacks Connect
- Real-time stake and reward display
- Transaction status tracking
- Responsive design with monospace styling"

    echo "Initial commit created successfully"
else
    echo "Commit cancelled"
    exit 1
fi

# Step 5: Prompt for GitHub repository
echo "Step 5: GitHub repository setup"
echo "Before pushing, you need to create a GitHub repository"
echo ""
echo "Go to https://github.com/new and create a new repository named 'stacking-rewards-dapp'"
echo "Choose 'Public' or 'Private' based on your preference"
echo "Do NOT initialize with README, .gitignore, or license (we already have these)"
echo ""

read -p "Have you created the GitHub repository? Enter repository URL: " REPO_URL

if [ -z "$REPO_URL" ]; then
    echo "No repository URL provided. You can add remote later with:"
    echo "git remote add origin <your-repository-url>"
    echo "git branch -M main"
    echo "git push -u origin main"
    exit 0
fi

# Step 6: Add remote and push
echo "Step 6: Adding remote and pushing to GitHub..."
git remote add origin "$REPO_URL"
git branch -M main

echo "Pushing to GitHub repository..."
git push -u origin main

if [ $? -eq 0 ]; then
    echo "=================================================="
    echo "Repository successfully pushed to GitHub!"
    echo "=================================================="
    echo "Repository URL: $REPO_URL"
    echo ""
    echo "Your project is now available on GitHub with:"
    echo "✓ Complete Clarity smart contract"
    echo "✓ React frontend application"
    echo "✓ Test suite and deployment scripts"
    echo "✓ Documentation and setup instructions"
    echo ""
    echo "Next steps:"
    echo "1. Deploy the contract to Stacks testnet using scripts/deploy.sh"
    echo "2. Update CONTRACT_ADDRESS in frontend/src/App.js"
    echo "3. Build and serve the frontend using scripts/frontend-build.sh"
    echo "4. Test the application with testnet STX tokens"
else
    echo "Failed to push to GitHub. Check your repository URL and permissions."
    echo "You can try pushing manually with:"
    echo "git remote set-url origin $REPO_URL"
    echo "git push -u origin main"
    exit 1
fi

echo "=================================================="
echo "Git setup script completed successfully"
echo "=================================================="