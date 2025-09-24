;; Stacks Token Staking and Rewards Contract
;; This contract allows users to stake STX tokens and earn rewards based on staking duration

;; Error codes for contract operations
(define-constant ERR-NOT-AUTHORIZED (err u100))
(define-constant ERR-INVALID-AMOUNT (err u101))
(define-constant ERR-NO-STAKE-FOUND (err u102))
(define-constant ERR-INSUFFICIENT-BALANCE (err u103))
(define-constant ERR-ALREADY-STAKED (err u104))

;; Contract owner for administrative functions
(define-constant CONTRACT-OWNER tx-sender)

;; Contract data variables for global state management
(define-data-var total-staked uint u0)
(define-data-var reward-rate uint u100) ;; Reward rate in basis points (100 = 1%)
(define-data-var contract-active bool true)

;; Map to track individual user stakes with staking details
(define-map user-stakes 
    { user: principal } 
    { 
        amount: uint,
        stake-block: uint,
        last-claim-block: uint
    }
)

;; Map to track total rewards claimed by each user
(define-map user-rewards-claimed 
    { user: principal } 
    { total-claimed: uint }
)

;; Public function to stake STX tokens into the contract
(define-public (stake (amount uint))
    (begin
        ;; Ensure contract is active and amount is valid
        (asserts! (var-get contract-active) ERR-NOT-AUTHORIZED)
        (asserts! (> amount u0) ERR-INVALID-AMOUNT)
        
        ;; Check if user already has an active stake
        (asserts! (is-none (map-get? user-stakes { user: tx-sender })) ERR-ALREADY-STAKED)
        
        ;; Transfer STX from user to contract
        (try! (stx-transfer? amount tx-sender (as-contract tx-sender)))
        
        ;; Record the stake with current block height
        (map-set user-stakes 
            { user: tx-sender }
            { 
                amount: amount,
                stake-block: block-height,
                last-claim-block: block-height
            }
        )
        
        ;; Update total staked amount
        (var-set total-staked (+ (var-get total-staked) amount))
        
        ;; Return success with staked amount
        (ok amount)
    )
)

;; Public function to unstake STX tokens and claim all rewards
(define-public (unstake)
    (let (
        (stake-data (unwrap! (map-get? user-stakes { user: tx-sender }) ERR-NO-STAKE-FOUND))
        (staked-amount (get amount stake-data))
        (pending-rewards (unwrap-panic (calculate-rewards tx-sender)))
        (total-withdrawal (+ staked-amount pending-rewards))
    )
        ;; Ensure contract has sufficient balance for withdrawal
        (asserts! (>= (stx-get-balance (as-contract tx-sender)) total-withdrawal) ERR-INSUFFICIENT-BALANCE)
        
        ;; Remove stake record from map
        (map-delete user-stakes { user: tx-sender })
        
        ;; Update total staked amount
        (var-set total-staked (- (var-get total-staked) staked-amount))
        
        ;; Update claimed rewards tracking
        (match (map-get? user-rewards-claimed { user: tx-sender })
            existing-claims 
            (map-set user-rewards-claimed 
                { user: tx-sender } 
                { total-claimed: (+ (get total-claimed existing-claims) pending-rewards) }
            )
            (map-set user-rewards-claimed 
                { user: tx-sender } 
                { total-claimed: pending-rewards }
            )
        )
        
        ;; Transfer staked amount plus rewards back to user
        (as-contract (stx-transfer? total-withdrawal tx-sender tx-sender))
    )
)

;; Public function to claim rewards without unstaking
(define-public (claim-rewards)
    (let (
        (stake-data (unwrap! (map-get? user-stakes { user: tx-sender }) ERR-NO-STAKE-FOUND))
        (pending-rewards (unwrap-panic (calculate-rewards tx-sender)))
    )
        ;; Ensure there are rewards to claim
        (asserts! (> pending-rewards u0) ERR-INVALID-AMOUNT)
        
        ;; Ensure contract has sufficient balance for reward payment
        (asserts! (>= (stx-get-balance (as-contract tx-sender)) pending-rewards) ERR-INSUFFICIENT-BALANCE)
        
        ;; Update last claim block to current block
        (map-set user-stakes 
            { user: tx-sender }
            (merge stake-data { last-claim-block: block-height })
        )
        
        ;; Update claimed rewards tracking
        (match (map-get? user-rewards-claimed { user: tx-sender })
            existing-claims 
            (map-set user-rewards-claimed 
                { user: tx-sender } 
                { total-claimed: (+ (get total-claimed existing-claims) pending-rewards) }
            )
            (map-set user-rewards-claimed 
                { user: tx-sender } 
                { total-claimed: pending-rewards }
            )
        )
        
        ;; Transfer rewards to user
        (as-contract (stx-transfer? pending-rewards tx-sender tx-sender))
    )
)

;; Admin function to set reward rate (only contract owner)
(define-public (set-reward-rate (new-rate uint))
    (begin
        ;; Only contract owner can modify reward rate
        (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
        
        ;; Set new reward rate
        (var-set reward-rate new-rate)
        
        ;; Return success with new rate
        (ok new-rate)
    )
)

;; Admin function to toggle contract active status (only contract owner)
(define-public (set-contract-status (active bool))
    (begin
        ;; Only contract owner can change contract status
        (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
        
        ;; Set contract active status
        (var-set contract-active active)
        
        ;; Return success with new status
        (ok active)
    )
)

;; Read-only function to calculate pending rewards for a user
(define-read-only (calculate-rewards (user principal))
    (match (map-get? user-stakes { user: user })
        stake-data
        (let (
            (staked-amount (get amount stake-data))
            (blocks-since-claim (- block-height (get last-claim-block stake-data)))
            (reward-per-block (/ (* staked-amount (var-get reward-rate)) u10000))
        )
            ;; Calculate total rewards based on blocks since last claim
            (ok (* reward-per-block blocks-since-claim))
        )
        ;; Return zero if no stake found
        (ok u0)
    )
)

;; Read-only function to get user stake information
(define-read-only (get-user-stake (user principal))
    (map-get? user-stakes { user: user })
)

;; Read-only function to get user's total claimed rewards
(define-read-only (get-user-total-claimed (user principal))
    (default-to { total-claimed: u0 } (map-get? user-rewards-claimed { user: user }))
)

;; Read-only function to get contract statistics
(define-read-only (get-contract-stats)
    {
        total-staked: (var-get total-staked),
        reward-rate: (var-get reward-rate),
        contract-active: (var-get contract-active),
        contract-balance: (stx-get-balance (as-contract tx-sender))
    }
)

;; Read-only function to get current reward rate
(define-read-only (get-reward-rate)
    (var-get reward-rate)
)

;; Read-only function to check if contract is active
(define-read-only (is-contract-active)
    (var-get contract-active)
)