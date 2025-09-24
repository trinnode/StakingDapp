# Stacks Token Staking and Rewards dApp

A complete decentralized application for staking STX tokens and earning rewards on the Stacks blockchain. This project includes a Clarity smart contract, React frontend, comprehensive testing, and deployment scripts.

## Features

### Smart Contract Features
- **Stake STX Tokens**: Users can stake their STX tokens to earn rewards
- **Reward Calculation**: Rewards are calculated based on staking duration and configurable reward rate
- **Claim Rewards**: Users can claim rewards without unstaking or unstake everything
- **Admin Controls**: Contract owner can adjust reward rates and contract status
- **Security**: Prevents re-entrancy attacks and double withdrawals
- **Read-Only Functions**: View stake information and pending rewards

### Frontend Features
- **Wallet Integration**: Connect with Stacks wallets using Stacks Connect
- **Real-time Updates**: Live display of stakes, rewards, and contract statistics
- **Transaction Management**: Track transaction status and handle errors
- **Responsive Design**: Mobile-friendly interface with monospace styling
- **Dark Theme**: Clean black, orange, and green color scheme

## Project Structure

```
StarksJourney/
├── contracts/
│   └── staking-rewards.clar      # Main Clarity smart contract
├── tests/
│   └── staking-rewards_test.ts   # Comprehensive test suite
├── frontend/
│   ├── src/
│   │   ├── App.js               # Main React component
│   │   ├── App.css              # Styling for the application
│   │   └── index.js             # React entry point
│   ├── public/
│   │   └── index.html           # HTML template
│   └── package.json             # Frontend dependencies
├── scripts/
│   ├── deploy.sh                # Contract deployment script
│   ├── frontend-build.sh        # Frontend build script
│   └── git-setup.sh             # Git repository setup script
├── Clarinet.toml                # Clarinet configuration
└── README.md                    # This file
```

## Prerequisites

Before getting started, ensure you have the following installed:

1. **Clarinet** - Stacks smart contract development tool
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://run.clarinet.io | sh
   ```

2. **Node.js and npm** - For frontend development
   ```bash
   # Download from https://nodejs.org/ or use your package manager
   node --version  # Should be v16 or higher
   npm --version
   ```

3. **Git** - For version control
   ```bash
   git --version
   ```

## Quick Start

### 1. Clone and Setup

```bash
# Clone the repository
git clone <your-repository-url>
cd StarksJourney

# Make scripts executable
chmod +x scripts/*.sh
```

### 2. Test the Smart Contract

```bash
# Check contract syntax
clarinet check

# Run test suite
clarinet test
```

Expected output: All tests should pass, covering staking, unstaking, rewards, and admin functions.

### 3. Deploy to Testnet

```bash
# Run deployment script
./scripts/deploy.sh
```

This will:
- Check contract syntax
- Run tests
- Generate deployment plan
- Deploy to Stacks testnet (requires testnet STX)

**Get testnet STX**: Visit [Stacks Explorer Faucet](https://explorer.stacks.co/sandbox/faucet)

### 4. Update Frontend Configuration

After deployment, update the contract address in `frontend/src/App.js`:

```javascript
const CONTRACT_ADDRESS = 'ST1ABC123...'; // Replace with your deployed contract address
```

### 5. Build and Run Frontend

```bash
# Build and serve frontend
./scripts/frontend-build.sh
```

Choose option 1 for development server or option 2 for production build.

### 6. Setup Git Repository

```bash
# Initialize and push to GitHub
./scripts/git-setup.sh
```

## Smart Contract Functions

### Public Functions

#### `stake(amount)`
Stake STX tokens to earn rewards.
- **Parameters**: `amount` (uint) - Amount in microSTX
- **Returns**: Staked amount on success
- **Requirements**: Amount > 0, no existing stake, contract active

#### `unstake()`
Unstake all tokens and claim all rewards.
- **Returns**: Success confirmation
- **Requirements**: Active stake exists

#### `claim-rewards()`
Claim pending rewards without unstaking.
- **Returns**: Success confirmation  
- **Requirements**: Active stake with pending rewards

#### `set-reward-rate(new-rate)`
Admin function to set reward rate.
- **Parameters**: `new-rate` (uint) - Rate in basis points (100 = 1%)
- **Requirements**: Only contract owner

#### `set-contract-status(active)`
Admin function to enable/disable contract.
- **Parameters**: `active` (bool) - Contract status
- **Requirements**: Only contract owner

### Read-Only Functions

#### `calculate-rewards(user)`
Calculate pending rewards for a user.
- **Parameters**: `user` (principal) - User address
- **Returns**: Pending reward amount

#### `get-user-stake(user)`
Get user's stake information.
- **Parameters**: `user` (principal) - User address
- **Returns**: Stake details or none

#### `get-contract-stats()`
Get contract statistics.
- **Returns**: Total staked, reward rate, contract status, balance

## Testing

The test suite covers:

1. **Basic Functionality**
   - Successful staking with valid amounts
   - Preventing double staking
   - Input validation for zero/invalid amounts

2. **Reward System**
   - Reward calculation over time
   - Claiming rewards without unstaking
   - Unstaking with reward distribution

3. **Admin Functions**
   - Setting reward rates
   - Contract status management
   - Authorization checks

4. **Edge Cases**
   - Unstaking without stake
   - Multiple users staking
   - Contract state management

Run tests with:
```bash
clarinet test
```

## Deployment Process

### Local Testing
1. Check contract syntax: `clarinet check`
2. Run test suite: `clarinet test`
3. Test in Clarinet console: `clarinet console`

### Testnet Deployment
1. Get testnet STX from the faucet
2. Run deployment script: `./scripts/deploy.sh`
3. Note the deployed contract address
4. Verify deployment in [Stacks Explorer](https://explorer.stacks.co/?chain=testnet)

### Frontend Deployment
1. Update contract address in `App.js`
2. Build frontend: `./scripts/frontend-build.sh`
3. Deploy build files to hosting service (Netlify, Vercel, etc.)

## Configuration

### Reward Rate
The default reward rate is 1% (100 basis points). Admin can modify this:
- Rate is calculated per block
- 1% = 100 basis points
- Example: 200 = 2% reward rate

### Network Configuration
The frontend is configured for Stacks testnet. For mainnet:
1. Change network import in `App.js`
2. Update contract address
3. Use mainnet wallet addresses

## Security Considerations

1. **Re-entrancy Protection**: Contract prevents re-entrancy attacks
2. **Double Withdrawal Prevention**: Users cannot withdraw the same stake twice
3. **Admin Controls**: Only contract owner can modify settings
4. **Input Validation**: All inputs are validated for correctness
5. **Balance Checks**: Contract ensures sufficient balance before transfers

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes and add tests
4. Run the full test suite
5. Submit a pull request

## License

This project is open source and available under the MIT License.

## Support

For questions and support:
1. Check the test files for usage examples
2. Review Stacks documentation: [docs.stacks.co](https://docs.stacks.co)
3. Join the Stacks community: [discord.gg/stacks](https://discord.gg/stacks)

## Troubleshooting

### Common Issues

**Contract deployment fails**
- Ensure you have testnet STX tokens
- Check network connectivity
- Verify Clarinet installation

**Frontend connection issues**
- Ensure wallet is installed and configured
- Check network settings (testnet vs mainnet)
- Verify contract address is correct

**Transaction failures**
- Check STX balance in wallet
- Ensure contract is active
- Verify transaction parameters

### Getting Help

1. Check browser console for detailed error messages
2. Verify contract address matches deployed contract
3. Ensure wallet is connected to correct network
4. Review transaction requirements in contract code