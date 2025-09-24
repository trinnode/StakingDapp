;; Comprehensive test suite for the staking rewards contract
;; Tests cover all major functionality including edge cases

import { Clarinet, Tx, Chain, Account, types } from 'https://deno.land/x/clarinet@v1.0.0/index.ts';
import { assertEquals } from 'https://deno.land/std@0.90.0/testing/asserts.ts';

;; Test basic staking functionality with valid amounts
Clarinet.test({
    name: "Test successful staking with valid amount",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        ;; Test staking 1000 microSTX
        let block = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'stake', [types.uint(1000)], user1.address)
        ]);
        
        ;; Verify staking transaction succeeded
        block.receipts[0].result.expectOk().expectUint(1000);
        
        ;; Verify user stake was recorded correctly
        let getUserStake = chain.callReadOnlyFn(
            'staking-rewards',
            'get-user-stake',
            [types.principal(user1.address)],
            user1.address
        );
        
        ;; Check that stake data contains expected values
        const stakeData = getUserStake.result.expectSome().expectTuple();
        assertEquals(stakeData['amount'], types.uint(1000));
    },
});

;; Test preventing double staking by the same user
Clarinet.test({
    name: "Test prevention of double staking",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const user1 = accounts.get('wallet_1')!;
        
        ;; First stake should succeed
        let block1 = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'stake', [types.uint(1000)], user1.address)
        ]);
        block1.receipts[0].result.expectOk();
        
        ;; Second stake by same user should fail
        let block2 = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'stake', [types.uint(500)], user1.address)
        ]);
        block2.receipts[0].result.expectErr().expectUint(104); // ERR-ALREADY-STAKED
    },
});

;; Test staking validation for zero and invalid amounts
Clarinet.test({
    name: "Test staking with zero amount fails",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const user1 = accounts.get('wallet_1')!;
        
        ;; Attempt to stake zero amount should fail
        let block = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'stake', [types.uint(0)], user1.address)
        ]);
        
        ;; Should return invalid amount error
        block.receipts[0].result.expectErr().expectUint(101); // ERR-INVALID-AMOUNT
    },
});

;; Test reward calculation over multiple blocks
Clarinet.test({
    name: "Test reward calculation over time periods",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const user1 = accounts.get('wallet_1')!;
        
        ;; User stakes 10000 microSTX
        let stakeBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'stake', [types.uint(10000)], user1.address)
        ]);
        stakeBlock.receipts[0].result.expectOk();
        
        ;; Mine 10 additional blocks to simulate time passage
        chain.mineEmptyBlock(10);
        
        ;; Calculate expected rewards: 10000 * 100 / 10000 * 10 blocks = 100
        let rewards = chain.callReadOnlyFn(
            'staking-rewards',
            'calculate-rewards',
            [types.principal(user1.address)],
            user1.address
        );
        
        ;; Verify calculated rewards match expected amount
        rewards.result.expectOk().expectUint(100);
    },
});

;; Test successful unstaking with reward distribution
Clarinet.test({
    name: "Test successful unstaking with rewards",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const user1 = accounts.get('wallet_1')!;
        
        ;; Stake initial amount
        let stakeBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'stake', [types.uint(5000)], user1.address)
        ]);
        stakeBlock.receipts[0].result.expectOk();
        
        ;; Mine blocks to generate rewards
        chain.mineEmptyBlock(5);
        
        ;; Unstake and claim rewards
        let unstakeBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'unstake', [], user1.address)
        ]);
        unstakeBlock.receipts[0].result.expectOk();
        
        ;; Verify user no longer has active stake
        let getUserStake = chain.callReadOnlyFn(
            'staking-rewards',
            'get-user-stake',
            [types.principal(user1.address)],
            user1.address
        );
        getUserStake.result.expectNone();
    },
});

;; Test claiming rewards without unstaking principal
Clarinet.test({
    name: "Test claiming rewards while keeping stake active",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const user1 = accounts.get('wallet_1')!;
        
        ;; Stake tokens
        let stakeBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'stake', [types.uint(8000)], user1.address)
        ]);
        stakeBlock.receipts[0].result.expectOk();
        
        ;; Mine blocks to generate rewards
        chain.mineEmptyBlock(8);
        
        ;; Claim rewards without unstaking
        let claimBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'claim-rewards', [], user1.address)
        ]);
        claimBlock.receipts[0].result.expectOk();
        
        ;; Verify stake is still active after claiming
        let getUserStake = chain.callReadOnlyFn(
            'staking-rewards',
            'get-user-stake',
            [types.principal(user1.address)],
            user1.address
        );
        const stakeData = getUserStake.result.expectSome().expectTuple();
        assertEquals(stakeData['amount'], types.uint(8000));
    },
});

;; Test admin reward rate modification functionality
Clarinet.test({
    name: "Test admin reward rate setting",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        ;; Deployer sets new reward rate to 200 basis points (2%)
        let setRateBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'set-reward-rate', [types.uint(200)], deployer.address)
        ]);
        setRateBlock.receipts[0].result.expectOk().expectUint(200);
        
        ;; Non-admin user attempts to set reward rate should fail
        let unauthorizedBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'set-reward-rate', [types.uint(300)], user1.address)
        ]);
        unauthorizedBlock.receipts[0].result.expectErr().expectUint(100); // ERR-NOT-AUTHORIZED
    },
});

;; Test contract status toggle by admin
Clarinet.test({
    name: "Test contract status management",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        ;; Deployer disables contract
        let disableBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'set-contract-status', [types.bool(false)], deployer.address)
        ]);
        disableBlock.receipts[0].result.expectOk().expectBool(false);
        
        ;; User attempts to stake while contract is disabled should fail
        let stakeBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'stake', [types.uint(1000)], user1.address)
        ]);
        stakeBlock.receipts[0].result.expectErr().expectUint(100); // ERR-NOT-AUTHORIZED
    },
});

;; Test attempting to unstake without having an active stake
Clarinet.test({
    name: "Test unstaking without active stake",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const user1 = accounts.get('wallet_1')!;
        
        ;; Attempt to unstake without having staked anything
        let unstakeBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'unstake', [], user1.address)
        ]);
        
        ;; Should return no stake found error
        unstakeBlock.receipts[0].result.expectErr().expectUint(102); // ERR-NO-STAKE-FOUND
    },
});

;; Test multiple users staking simultaneously
Clarinet.test({
    name: "Test multiple users staking independently",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const user1 = accounts.get('wallet_1')!;
        const user2 = accounts.get('wallet_2')!;
        
        ;; Both users stake different amounts
        let stakeBlock = chain.mineBlock([
            Tx.contractCall('staking-rewards', 'stake', [types.uint(1000)], user1.address),
            Tx.contractCall('staking-rewards', 'stake', [types.uint(2000)], user2.address)
        ]);
        
        ;; Both stakes should succeed
        stakeBlock.receipts[0].result.expectOk().expectUint(1000);
        stakeBlock.receipts[1].result.expectOk().expectUint(2000);
        
        ;; Verify total staked amount reflects both users
        let contractStats = chain.callReadOnlyFn(
            'staking-rewards',
            'get-contract-stats',
            [],
            user1.address
        );
        const stats = contractStats.result.expectTuple();
        assertEquals(stats['total-staked'], types.uint(3000));
    },
});